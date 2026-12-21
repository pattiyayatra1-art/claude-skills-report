/**
 * LINE Bot Hub: LINE receiver (container-bound to the Sheet "LINE Bot Hub", personal Gmail).
 * Data contract: line-bot-agents/SCHEMA.md
 *
 * Entry points: setup(), doPost(e), sendOutbox(), cleanup().
 * Secrets live only in Script Properties. The only one typed by hand is LINE_CHANNEL_ACCESS_TOKEN.
 */

var TZ_OFFSET_HOURS = 7; // Asia/Bangkok, no DST
var LINE_API = 'https://api.line.me';
var LINE_DATA_API = 'https://api-data.line.me';
var CLAUDE_ROUNDS = 'Claude จะตอบละเอียดในรอบถัดไป (07/17 น.)';
var CACHE_TTL = 21600; // 6 hours, CacheService max

var HEADERS = {
  events: ['event_id', 'received_at', 'source_type', 'group_id', 'group_name', 'user_id', 'sender_name',
    'msg_type', 'text', 'drive_file_id', 'is_owner_dm', 'status', 'processed_at', 'note'],
  classroom: ['item_key', 'kind', 'course_name', 'title', 'description', 'due_at', 'link',
    'submission_state', 'updated_at', 'fetched_at', 'status'],
  outbox: ['out_id', 'created_at', 'kind', 'payload', 'status', 'sent_at', 'error'],
  decisions: ['decision_id', 'task_key', 'action', 'at', 'status'],
  config: ['key', 'value'],
  log: ['at', 'level', 'component', 'message']
};

// Columns stored as plain text so Sheets never turns ids/timestamps into numbers or dates (1-based).
var TEXT_COLUMNS = {
  events: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14],
  classroom: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  outbox: [1, 2, 3, 4, 5, 6, 7],
  decisions: [1, 2, 3, 4, 5],
  config: [1, 2],
  log: [1, 2, 3, 4]
};

var CONFIG_DEFAULTS = [
  ['owner_user_id', ''],
  ['retention_days', '0'],
  ['teams_session', 'none'],
  ['last_claude_run', ''],
  ['teams_state_file_id', ''],
  ['public_image_days', '7']
];

var ACTION_LABELS = { approve: 'อนุญาตให้ทำ', decline: 'ไม่ทำ', later: 'ไว้ทีหลัง' };

// Thai/English filler words removed before keyword search (kept short to avoid cutting real words).
var SEARCH_STOPWORDS = ['เมื่อไหร่', 'เมื่อไร', 'หรือเปล่า', 'หรือยัง', 'อย่างไร', 'ยังไง', 'อะไร', 'ที่ไหน',
  'วันไหน', 'กี่โมง', 'ครับ', 'ค่ะ', 'หน่อย', 'มั้ย', 'ไหม', 'บ้าง'];

/* ----------------------------------------------------------------- utils */

function props_() {
  return PropertiesService.getScriptProperties();
}

function prop_(name) {
  return props_().getProperty(name);
}

function toBkkIso_(date) {
  var d = date instanceof Date ? date : new Date(date);
  var shifted = new Date(d.getTime() + TZ_OFFSET_HOURS * 3600000);
  return shifted.toISOString().slice(0, 19) + '+07:00';
}

function nowIso_() {
  return toBkkIso_(new Date());
}

/** Returns a cell value as a string; Date cells become Bangkok ISO strings. */
function cellStr_(v) {
  if (v instanceof Date) return toBkkIso_(v);
  if (v === null || v === undefined) return '';
  return String(v);
}

function parseTime_(v) {
  if (v instanceof Date) return v.getTime();
  var t = Date.parse(String(v || ''));
  return isNaN(t) ? NaN : t;
}

function isTrue_(v) {
  return v === true || String(v).toUpperCase() === 'TRUE';
}

function redact_(s) {
  var text = String(s === undefined || s === null ? '' : s);
  var token = prop_('LINE_CHANNEL_ACCESS_TOKEN');
  if (token && token.length > 8) text = text.split(token).join('***');
  return text.replace(/Bearer\s+[A-Za-z0-9+\/=._-]+/g, 'Bearer ***');
}

function truncate_(s, n) {
  s = String(s === undefined || s === null ? '' : s);
  return s.length > n ? s.slice(0, n) : s;
}

function ok_() {
  return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
}

function errMsg_(err) {
  return err && err.message ? String(err.message) : String(err);
}

/* ---------------------------------------------------------------- sheets */

var SS_CACHE_ = null;

function ss_() {
  if (SS_CACHE_) return SS_CACHE_;
  var id = prop_('SHEET_ID');
  SS_CACHE_ = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  if (!SS_CACHE_) throw new Error('Spreadsheet not found: open this script from the Sheet (Extensions > Apps Script) or set SHEET_ID');
  return SS_CACHE_;
}

function sheet_(name) {
  var sh = ss_().getSheetByName(name);
  if (!sh) throw new Error('Missing tab "' + name + '": run setup()');
  return sh;
}

/** Makes sure the sheet has at least `rowsNeeded` rows (getRange past the last row throws). */
function ensureRows_(sh, rowsNeeded) {
  var max = sh.getMaxRows();
  if (rowsNeeded > max) sh.insertRowsAfter(max, Math.max(rowsNeeded - max, 100));
}

function appendRows_(name, rows) {
  if (!rows || !rows.length) return;
  var sh = sheet_(name);
  var start = sh.getLastRow() + 1;
  ensureRows_(sh, start + rows.length - 1);
  sh.getRange(start, 1, rows.length, rows[0].length).setValues(rows);
}

/** Reads data rows (without header). Returns {rows, firstRow} where firstRow is the sheet row of rows[0]. */
function readRows_(name, maxRows) {
  var sh = sheet_(name);
  var last = sh.getLastRow();
  var width = HEADERS[name].length;
  if (last < 2) return { rows: [], firstRow: 2, sheet: sh };
  var first = 2;
  if (maxRows && last - 1 > maxRows) first = last - maxRows + 1;
  var rows = sh.getRange(first, 1, last - first + 1, width).getValues();
  return { rows: rows, firstRow: first, sheet: sh };
}

function withLock_(ms, fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(ms)) throw new Error('Could not get lock in ' + ms + ' ms');
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

/** Deletes the given 1-based sheet rows, grouping contiguous runs, bottom first. */
function deleteSheetRows_(sh, rowNumbers) {
  var sorted = rowNumbers.slice().sort(function (a, b) { return b - a; });
  var i = 0;
  while (i < sorted.length) {
    var end = sorted[i];
    var start = end;
    while (i + 1 < sorted.length && sorted[i + 1] === start - 1) {
      i++;
      start = sorted[i];
    }
    sh.deleteRows(start, end - start + 1);
    i++;
  }
}

/* ---------------------------------------------------------------- config */

function getConfig_(key) {
  var data = readRows_('config').rows;
  for (var i = 0; i < data.length; i++) {
    if (String(data[i][0]) === key) return cellStr_(data[i][1]);
  }
  return '';
}

function setConfig_(key, value) {
  var r = readRows_('config');
  for (var i = 0; i < r.rows.length; i++) {
    if (String(r.rows[i][0]) === key) {
      r.sheet.getRange(r.firstRow + i, 2, 1, 1).setValues([[String(value)]]);
      return;
    }
  }
  appendRows_('config', [[key, String(value)]]);
}

function retentionDays_() {
  var n = parseInt(getConfig_('retention_days'), 10);
  return isNaN(n) || n < 0 ? 0 : n; // 0 = keep forever (default)
}

/* ------------------------------------------------------------------- log */

function logRow(level, component, message) {
  var msg = truncate_(redact_(message), 1000);
  try {
    Logger.log('[' + level + '] ' + component + ': ' + msg);
  } catch (ignore) { /* no-op */ }
  try {
    var sh = ss_().getSheetByName('log');
    if (sh) {
      var at = sh.getLastRow() + 1;
      ensureRows_(sh, at);
      sh.getRange(at, 1, 1, 4).setValues([[nowIso_(), level, component, msg]]);
    }
  } catch (ignore2) { /* logging must never throw */ }
}

/* ----------------------------------------------------------------- setup */

function setup() {
  try {
    var ss = ss_();
    var p = props_();
    Object.keys(HEADERS).forEach(function (name) {
      var sh = ss.getSheetByName(name);
      if (!sh) sh = ss.insertSheet(name);
      if (sh.getLastRow() === 0) {
        sh.getRange(1, 1, 1, HEADERS[name].length).setValues([HEADERS[name]]);
        sh.setFrozenRows(1);
      } else {
        var head = sh.getRange(1, 1, 1, HEADERS[name].length).getValues()[0];
        if (head.join('|') !== HEADERS[name].join('|')) {
          logRow('WARN', 'setup', 'Header of tab "' + name + '" differs from SCHEMA.md: ' + head.join(','));
        }
      }
      (TEXT_COLUMNS[name] || []).forEach(function (col) {
        sh.getRange(1, col, sh.getMaxRows(), 1).setNumberFormat('@');
      });
    });

    // config defaults (only missing keys)
    var existing = {};
    readRows_('config').rows.forEach(function (r) { existing[String(r[0])] = true; });
    var add = CONFIG_DEFAULTS.filter(function (kv) { return !existing[kv[0]]; });
    if (add.length) appendRows_('config', add);

    // Drive folders: LINE Bot Hub/{images,docs,secure}, found by name, created if missing
    var top = null;
    var topId = p.getProperty('DRIVE_FOLDER_ID');
    if (topId) {
      try { top = DriveApp.getFolderById(topId); } catch (e1) { top = null; }
    }
    if (!top) {
      var it = DriveApp.getFoldersByName('LINE Bot Hub');
      top = it.hasNext() ? it.next() : DriveApp.createFolder('LINE Bot Hub');
      p.setProperty('DRIVE_FOLDER_ID', top.getId());
    }
    [['images', 'IMAGES_FOLDER_ID'], ['docs', 'DOCS_FOLDER_ID'], ['secure', 'SECURE_FOLDER_ID']].forEach(function (pair) {
      var sub = top.getFoldersByName(pair[0]);
      var folder = sub.hasNext() ? sub.next() : top.createFolder(pair[0]);
      p.setProperty(pair[1], folder.getId());
    });

    if (!p.getProperty('WEBHOOK_KEY')) {
      p.setProperty('WEBHOOK_KEY', Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8));
    }
    if (!getConfig_('owner_user_id') && !p.getProperty('OWNER_SETUP_CODE')) {
      p.setProperty('OWNER_SETUP_CODE', Utilities.getUuid().replace(/-/g, '').slice(0, 8));
    }
    if (!p.getProperty('SHEET_ID')) p.setProperty('SHEET_ID', ss.getId());

    // triggers (idempotent)
    var have = {};
    ScriptApp.getProjectTriggers().forEach(function (t) { have[t.getHandlerFunction()] = true; });
    if (!have.sendOutbox) ScriptApp.newTrigger('sendOutbox').timeBased().everyMinutes(1).create();
    if (!have.cleanup) {
      ScriptApp.newTrigger('cleanup').timeBased().atHour(3).everyDays(1).inTimezone('Asia/Bangkok').create();
    }

    var url = '';
    try { url = ScriptApp.getService().getUrl() || ''; } catch (e2) { url = ''; }
    var hookHint = (url || '<Web app URL from Deploy > New deployment>') + '?key=' + p.getProperty('WEBHOOK_KEY');
    var steps = [
      'Setup done.',
      '1) Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone). Copy the Web app URL.',
      '2) LINE Developers > Messaging API > Webhook URL = ' + hookHint + ' ; turn on "Use webhook".',
      '3) Script Properties must contain LINE_CHANNEL_ACCESS_TOKEN (' + (p.getProperty('LINE_CHANNEL_ACCESS_TOKEN') ? 'present' : 'MISSING') + ').',
      getConfig_('owner_user_id')
        ? '4) Owner already set.'
        : '4) Send this to the bot in a 1:1 chat: /owner ' + p.getProperty('OWNER_SETUP_CODE')
    ];
    // The full hint (webhook key, owner code) goes only to the editor's Execution log, never to the Sheet.
    steps.forEach(function (s) { Logger.log(s); });
    logRow('INFO', 'setup', 'Setup done. Webhook URL and /owner code are in the Apps Script Execution log ' +
      '(run showSetupInfo to see them again). LINE token ' +
      (p.getProperty('LINE_CHANNEL_ACCESS_TOKEN') ? 'present' : 'MISSING') + '.');
  } catch (err) {
    logRow('ERROR', 'setup', errMsg_(err));
    throw err;
  }
}

/**
 * Run by hand after Deploy: prints the full LINE webhook URL and the /owner command to the
 * Execution log only (nothing is written to the Sheet).
 */
function showSetupInfo() {
  var p = props_();
  var url = '';
  try { url = ScriptApp.getService().getUrl() || ''; } catch (e) { url = ''; }
  Logger.log('Webhook URL: ' + (url ? url + '?key=' + p.getProperty('WEBHOOK_KEY')
    : '(not deployed yet: Deploy > New deployment > Web app, then run this again)'));
  Logger.log(getConfig_('owner_user_id') ? 'Owner already set.'
    : 'Send to the bot in a 1:1 chat: /owner ' + p.getProperty('OWNER_SETUP_CODE'));
}

/* -------------------------------------------------------------- LINE API */

function token_() {
  return prop_('LINE_CHANNEL_ACCESS_TOKEN') || '';
}

function lineFetch_(method, url, payload, extraHeaders) {
  var token = token_();
  if (!token) throw new Error('LINE_CHANNEL_ACCESS_TOKEN is not set');
  var headers = { Authorization: 'Bearer ' + token };
  if (extraHeaders) Object.keys(extraHeaders).forEach(function (k) { headers[k] = extraHeaders[k]; });
  var params = { method: method, headers: headers, muteHttpExceptions: true };
  if (payload !== undefined && payload !== null) {
    params.contentType = 'application/json';
    params.payload = JSON.stringify(payload);
  }
  return UrlFetchApp.fetch(url, params);
}

function lineGetJson_(path) {
  var res = lineFetch_('get', LINE_API + path);
  if (res.getResponseCode() !== 200) throw new Error('HTTP ' + res.getResponseCode());
  return JSON.parse(res.getContentText());
}

function reply_(replyToken, text) {
  if (!replyToken) return;
  var res = lineFetch_('post', LINE_API + '/v2/bot/message/reply', {
    replyToken: replyToken,
    messages: [{ type: 'text', text: truncate_(text, 4900) }]
  });
  if (res.getResponseCode() !== 200) {
    logRow('WARN', 'reply', 'HTTP ' + res.getResponseCode() + ' ' + truncate_(res.getContentText(), 300));
  }
}

function startLoading_(userId) {
  try {
    lineFetch_('post', LINE_API + '/v2/bot/chat/loading/start', { chatId: userId, loadingSeconds: 5 });
  } catch (ignore) { /* optional */ }
}

function groupName_(source) {
  if (source.type !== 'group' || !source.groupId) return '';
  var id = source.groupId;
  var cache = CacheService.getScriptCache();
  var cached = cache.get('gn:' + id);
  if (cached !== null && cached !== undefined) return cached;
  try {
    var name = lineGetJson_('/v2/bot/group/' + encodeURIComponent(id) + '/summary').groupName || '';
    cache.put('gn:' + id, name, CACHE_TTL);
    props_().setProperty('GN_' + id, name);
    return name;
  } catch (e) {
    return prop_('GN_' + id) || ''; // last known name
  }
}

function senderName_(source) {
  if (!source.userId) return '';
  var key = 'sn:' + (source.groupId || source.roomId || '') + ':' + source.userId;
  var cache = CacheService.getScriptCache();
  var cached = cache.get(key);
  if (cached !== null && cached !== undefined) return cached;
  var path;
  if (source.type === 'group') path = '/v2/bot/group/' + encodeURIComponent(source.groupId) + '/member/' + encodeURIComponent(source.userId);
  else if (source.type === 'room') path = '/v2/bot/room/' + encodeURIComponent(source.roomId) + '/member/' + encodeURIComponent(source.userId);
  else path = '/v2/bot/profile/' + encodeURIComponent(source.userId);
  try {
    var name = lineGetJson_(path).displayName || '';
    cache.put(key, name, CACHE_TTL);
    return name;
  } catch (e) {
    return ''; // best effort
  }
}

var EXT_BY_TYPE = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp', 'application/pdf': 'pdf' };

/** Downloads message content into the private images folder. Returns the Drive file id. */
function saveContent_(message, receivedIso) {
  var res = lineFetch_('get', LINE_DATA_API + '/v2/bot/message/' + encodeURIComponent(message.id) + '/content');
  if (res.getResponseCode() !== 200) throw new Error('content HTTP ' + res.getResponseCode());
  var blob = res.getBlob();
  var stamp = receivedIso.slice(0, 19).replace(/[-:]/g, '').replace('T', '-');
  var name;
  if (message.type === 'file' && message.fileName) {
    name = stamp + '_' + message.id + '_' + String(message.fileName).replace(/[\/\\]/g, '_');
  } else {
    var ext = EXT_BY_TYPE[String(blob.getContentType() || '').toLowerCase()] || 'jpg';
    name = stamp + '_' + message.id + '.' + ext;
  }
  blob.setName(name);
  var folderId = prop_('IMAGES_FOLDER_ID');
  if (!folderId) throw new Error('IMAGES_FOLDER_ID not set: run setup()');
  // Private by default: the file inherits the folder's (owner-only) access. Only Qa.gs shares an image,
  // when the owner asks for it in chat, and makes it private again after public_image_days.
  var file = DriveApp.getFolderById(folderId).createFile(blob);
  return file.getId();
}

/* ---------------------------------------------------------------- doPost */

function eventId_(ev) {
  return ev.webhookEventId ? String(ev.webhookEventId) : 'noid-' + Utilities.getUuid();
}

/** Returns events not seen before, and marks them as seen. Uses a short script lock. */
function dedupe_(events) {
  var cache = CacheService.getScriptCache();
  return withLock_(10000, function () {
    var seen = {};
    var r = readRows_('events', 500);
    r.rows.forEach(function (row) { seen[String(row[0])] = true; });
    var fresh = [];
    var mark = {};
    events.forEach(function (ev) {
      var id = eventId_(ev);
      ev.__id = id;
      var c = cache.get('ev:' + id);
      if (seen[id] || mark['ev:' + id] || (c !== null && c !== undefined)) return;
      mark['ev:' + id] = '1';
      fresh.push(ev);
    });
    if (Object.keys(mark).length) cache.putAll(mark, CACHE_TTL);
    return fresh;
  });
}

function baseRow_(ev, ctx) {
  var src = ev.source || {};
  return {
    event_id: ev.__id,
    received_at: ev.timestamp ? toBkkIso_(Number(ev.timestamp)) : ctx.now,
    source_type: src.type || '',
    group_id: src.groupId || src.roomId || '',
    group_name: '',
    user_id: src.userId || '',
    sender_name: '',
    msg_type: 'other',
    text: '',
    drive_file_id: '',
    is_owner_dm: false,
    status: 'new',
    processed_at: '',
    note: ''
  };
}

function rowArray_(o) {
  return HEADERS.events.map(function (h) { return o[h] === undefined ? '' : o[h]; });
}

function parsePostback_(data) {
  var act = '';
  var task = '';
  var s = String(data || '');
  var m = s.match(/(?:^|&)act=([^&]*)/);
  if (m) act = m[1];
  var t = s.indexOf('task=');
  if (t >= 0 && (t === 0 || s.charAt(t - 1) === '&')) task = s.slice(t + 5);
  try { task = decodeURIComponent(task); } catch (ignore) { /* keep raw */ }
  return { act: act, task: task };
}

function handleEvent_(ev, ctx, out) {
  var src = ev.source || {};
  var isUser = src.type === 'user';
  var isOwner = isUser && !!ctx.owner && src.userId === ctx.owner;

  if (ev.type === 'postback') {
    if (!isOwner) return; // postbacks from others are ignored
    var pb = parsePostback_(ev.postback && ev.postback.data);
    if (!ACTION_LABELS[pb.act] || !pb.task) {
      logRow('WARN', 'doPost', 'Bad postback data: ' + truncate_(ev.postback && ev.postback.data, 200));
      return;
    }
    var prow = baseRow_(ev, ctx);
    prow.msg_type = 'postback';
    prow.text = truncate_(ev.postback.data, 1000);
    prow.is_owner_dm = true;
    prow.status = 'done';
    prow.processed_at = ctx.now;
    prow.note = 'recorded in decisions';
    out.rows.push(rowArray_(prow));
    out.decisions.push([ev.__id, pb.task, pb.act, ctx.now, 'new']);
    out.actions.push(function () { reply_(ev.replyToken, 'รับทราบ: ' + ACTION_LABELS[pb.act]); });
    return;
  }

  if (ev.type !== 'message' || !ev.message) return; // follow/join/leave/unsend etc. are not stored

  var msg = ev.message;
  var row = baseRow_(ev, ctx);
  row.is_owner_dm = isOwner;
  if (src.type === 'group') row.group_name = groupName_(src);
  row.sender_name = senderName_(src);

  if (msg.type === 'text') {
    row.msg_type = 'text';
    row.text = msg.text || '';
  } else if (msg.type === 'image' || msg.type === 'file') {
    row.msg_type = msg.type;
    row.text = msg.type === 'file' ? (msg.fileName || '[file]') : '[image]';
    var external = msg.contentProvider && msg.contentProvider.type === 'external';
    if (external) {
      row.note = 'external content: ' + truncate_(msg.contentProvider.originalContentUrl, 300);
    } else {
      try {
        row.drive_file_id = saveContent_(msg, ctx.now);
      } catch (e) {
        row.status = 'error';
        row.note = 'download failed: ' + truncate_(redact_(errMsg_(e)), 300);
      }
    }
  } else {
    row.msg_type = 'other';
    row.text = '[' + (msg.type || 'unknown') + ']';
  }

  if (isUser && msg.type === 'text') {
    var text = String(msg.text || '').trim();
    var setupMatch = text.match(/^\/owner\s+(\S+)\s*$/i);
    if (setupMatch) {
      row.text = '/owner ****'; // never store the setup code
      row.is_owner_dm = isOwner;
      row.status = 'ignored';
      row.processed_at = ctx.now;
      var code = prop_('OWNER_SETUP_CODE');
      if (!ctx.owner && code && setupMatch[1] === code) {
        row.note = 'owner setup';
        ctx.owner = src.userId;
        out.actions.push(function () {
          setConfig_('owner_user_id', src.userId);
          props_().deleteProperty('OWNER_SETUP_CODE');
          logRow('INFO', 'doPost', 'Owner set by /owner command');
          reply_(ev.replyToken, 'ตั้งค่าเจ้าของเรียบร้อย');
        });
      } else {
        row.note = 'owner setup rejected';
        logRow('WARN', 'doPost', 'Rejected /owner attempt');
      }
    } else if (isOwner) {
      out.actions.push(function () {
        startLoading_(src.userId);
        var qa = text.length >= 2 ? qaMaybeFire_() : 'off'; // Qa.gs
        reply_(ev.replyToken, instantAnswer_(text, qa));
      });
    }
  }

  out.rows.push(rowArray_(row));
}

function doPost(e) {
  if (e && e.parameter && e.parameter.vault !== undefined) return vaultPost_(e); // Vault.gs
  try {
    var expected = prop_('WEBHOOK_KEY');
    var key = e && e.parameter ? e.parameter.key : undefined;
    if (!expected || key !== expected) return ok_();

    var body = JSON.parse((e.postData && e.postData.contents) || '{}');
    var events = body.events || [];
    if (!events.length) return ok_(); // LINE "Verify" sends an empty list

    var fresh = dedupe_(events);
    if (!fresh.length) return ok_();

    var ctx = { owner: getConfig_('owner_user_id'), now: nowIso_() };
    var out = { rows: [], decisions: [], actions: [] };
    fresh.forEach(function (ev) {
      try {
        handleEvent_(ev, ctx, out);
      } catch (err) {
        logRow('ERROR', 'doPost', 'event ' + ev.__id + ': ' + errMsg_(err));
        var r = baseRow_(ev, ctx);
        r.status = 'error';
        r.note = truncate_(redact_(errMsg_(err)), 300);
        out.rows.push(rowArray_(r));
      }
    });

    withLock_(10000, function () {
      appendRows_('events', out.rows);
      appendRows_('decisions', out.decisions);
    });

    out.actions.forEach(function (fn) {
      try { fn(); } catch (err2) { logRow('ERROR', 'doPost', 'action: ' + errMsg_(err2)); }
    });
  } catch (err) {
    logRow('ERROR', 'doPost', errMsg_(err));
  }
  return ok_();
}

/* -------------------------------------------------------- instant answer */

function keywords_(text) {
  var t = String(text || '').toLowerCase();
  SEARCH_STOPWORDS.forEach(function (w) { t = t.split(w).join(' '); });
  var toks = t.split(/[\s.,!?;:'"()\[\]{}<>\/\\|@#$%^&*+=~`_\-?!。、]+/);
  var seen = {};
  var out = [];
  toks.forEach(function (tok) {
    if (tok.length >= 2 && !seen[tok]) { seen[tok] = true; out.push(tok); }
  });
  if (!out.length) {
    var whole = String(text || '').trim().slice(0, 20).toLowerCase();
    if (whole) out.push(whole);
  }
  return out.slice(0, 8);
}

function snippet_(text, kw) {
  var s = String(text || '').replace(/\s+/g, ' ').trim();
  var idx = kw ? s.toLowerCase().indexOf(kw) : -1;
  var start = idx > 40 ? idx - 40 : 0;
  var snip = s.slice(start, start + 120);
  return (start > 0 ? '…' : '') + snip + (start + 120 < s.length ? '…' : '');
}

function scoreOf_(hay, kws) {
  var h = String(hay || '').toLowerCase();
  var score = 0;
  var first = '';
  kws.forEach(function (k) {
    if (h.indexOf(k) >= 0) { score++; if (!first) first = k; }
  });
  return { score: score, kw: first };
}

/** Searches stored group messages and Classroom items. Returns up to 3 matches. */
function search_(kws) {
  var LIMIT = 3;
  var SCAN = 2000;
  var days = retentionDays_();
  var cutoff = days > 0 ? Date.now() - days * 86400000 : 0;
  var found = [];

  var ev = readRows_('events', SCAN).rows;
  var evMatches = 0;
  for (var i = ev.length - 1; i >= 0 && evMatches < LIMIT; i--) {
    var r = ev[i];
    if (isTrue_(r[10])) continue; // owner DMs
    var type = String(r[7]);
    if (type === 'postback') continue;
    if (cutoff) {
      var t = parseTime_(r[1]);
      if (!isNaN(t) && t < cutoff) continue;
    }
    var sc = scoreOf_(r[8], kws);
    if (sc.score > 0) {
      evMatches++;
      found.push({
        score: sc.score,
        date: cellStr_(r[1]).slice(0, 10),
        where: cellStr_(r[4]) || (r[2] === 'user' ? 'แชท 1:1' : 'กลุ่ม'),
        snip: snippet_(r[8], sc.kw)
      });
    }
  }

  var cl = readRows_('classroom', SCAN).rows;
  var clMatches = 0;
  for (var j = cl.length - 1; j >= 0 && clMatches < LIMIT; j--) {
    var c = cl[j];
    var hay = cellStr_(c[2]) + ' ' + cellStr_(c[3]) + ' ' + cellStr_(c[4]);
    var s2 = scoreOf_(hay, kws);
    if (s2.score > 0) {
      clMatches++;
      var due = cellStr_(c[5]);
      found.push({
        score: s2.score,
        date: (due || cellStr_(c[8])).slice(0, 10),
        where: 'Classroom: ' + cellStr_(c[2]) + (due ? ' (ส่ง ' + due.slice(0, 16).replace('T', ' ') + ')' : ''),
        snip: snippet_(cellStr_(c[3]) + ' — ' + cellStr_(c[4]), s2.kw)
      });
    }
  }

  found.sort(function (a, b) {
    if (b.score !== a.score) return b.score - a.score;
    return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
  });
  return found.slice(0, LIMIT);
}

function instantAnswer_(question, qaState) {
  var footer = qaFooter_(qaState); // Qa.gs
  var kws = keywords_(question);
  var matches = kws.length ? search_(kws) : [];
  if (!matches.length) {
    return 'ไม่พบข้อความที่ตรงกับ "' + truncate_(kws.join(' '), 60) + '" ในข้อมูลที่เก็บไว้\n\n' + footer;
  }
  var lines = ['ผลค้นหาเบื้องต้น (' + truncate_(kws.join(' '), 60) + '):'];
  matches.forEach(function (m, i) {
    lines.push('');
    lines.push((i + 1) + ') ' + m.date + ' · ' + m.where);
    lines.push(m.snip);
  });
  lines.push('');
  lines.push(footer);
  return lines.join('\n');
}

/* ------------------------------------------------------------ sendOutbox */

/** Deterministic UUID (version 4 layout) derived from out_id, for X-Line-Retry-Key. */
function retryKey_(outId) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(outId), Utilities.Charset.UTF_8);
  var hex = bytes.map(function (b) { var v = (b + 256) % 256; return (v < 16 ? '0' : '') + v.toString(16); }).join('');
  var variant = ((parseInt(hex.charAt(16), 16) & 3) | 8).toString(16);
  hex = hex.slice(0, 12) + '4' + hex.slice(13, 16) + variant + hex.slice(17, 32);
  return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20, 32);
}

function textMessages_(payload) {
  var s = String(payload || '');
  if (!s) s = '(ข้อความว่าง)';
  var msgs = [];
  for (var i = 0; i < s.length && msgs.length < 5; i += 4500) {
    msgs.push({ type: 'text', text: s.slice(i, i + 4500) });
  }
  return msgs;
}

function postbackButton_(label, act, taskKey, style) {
  var data = 'act=' + act + '&task=' + taskKey;
  if (data.length > 300) throw new Error('postback data too long for task_key');
  return {
    type: 'button',
    style: style,
    height: 'sm',
    action: { type: 'postback', label: label, data: data, displayText: label }
  };
}

function approvalMessage_(payload) {
  var p = JSON.parse(payload);
  if (!p.task_key) throw new Error('approval payload has no task_key');
  var title = truncate_(p.title || p.task_key, 200) || '-';
  var summary = truncate_(p.summary || '-', 1500) || '-';
  var due = p.due_at ? String(p.due_at).slice(0, 16).replace('T', ' ') : 'ไม่ระบุ';
  return {
    type: 'flex',
    altText: truncate_('ขออนุมัติงาน: ' + title, 400),
    contents: {
      type: 'bubble',
      body: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          { type: 'text', text: title, weight: 'bold', size: 'md', wrap: true },
          { type: 'text', text: summary, size: 'sm', wrap: true, color: '#555555' },
          { type: 'text', text: 'กำหนดส่ง: ' + due, size: 'xs', wrap: true, color: '#B00020' }
        ]
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          postbackButton_(ACTION_LABELS.approve, 'approve', p.task_key, 'primary'),
          postbackButton_(ACTION_LABELS.decline, 'decline', p.task_key, 'secondary'),
          postbackButton_(ACTION_LABELS.later, 'later', p.task_key, 'secondary')
        ]
      }
    }
  };
}

function sendOutbox() {
  try {
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(5000)) return;
    try {
      var r = readRows_('outbox');
      var pending = [];
      for (var i = 0; i < r.rows.length && pending.length < 20; i++) {
        if (String(r.rows[i][4]) === 'pending') pending.push(i);
      }
      if (!pending.length) return;

      var owner = getConfig_('owner_user_id');
      if (!owner) {
        var cache = CacheService.getScriptCache();
        if (!cache.get('warn:no-owner')) {
          logRow('WARN', 'sendOutbox', pending.length + ' pending message(s) but owner_user_id is empty; send /owner <code> to the bot');
          cache.put('warn:no-owner', '1', 3600);
        }
        return;
      }

      var sent = 0;
      var failed = 0;
      pending.forEach(function (idx) {
        var row = r.rows[idx];
        var outId = cellStr_(row[0]);
        var kind = String(row[2]);
        var result;
        try {
          var batches;
          var note = '';
          if (kind === 'text') batches = [textMessages_(row[3])];
          else if (kind === 'approval') batches = [[approvalMessage_(cellStr_(row[3]))]];
          else if (kind === 'images') {
            var ib = imageBatches_(cellStr_(row[3])); // Qa.gs
            batches = ib.batches;
            if (ib.skipped) note = ib.skipped + ' file(s) skipped (unknown id or not JPEG/PNG)';
            if (!batches.length) throw new Error('no sendable image (' + note + ')');
          } else throw new Error('unknown kind: ' + kind);
          var errs = [];
          var dup = false;
          batches.forEach(function (messages, k) {
            var res = lineFetch_('post', LINE_API + '/v2/bot/message/push', { to: owner, messages: messages },
              { 'X-Line-Retry-Key': retryKey_(k ? outId + '#' + k : outId) });
            var code = res.getResponseCode();
            if (code === 409) dup = true;
            else if (code !== 200) errs.push('HTTP ' + code + ' ' + res.getContentText());
          });
          if (!errs.length) result = ['sent', nowIso_(), dup ? 'already accepted (retry key)' : note];
          else result = ['error', nowIso_(), truncate_(redact_(errs.join(' | ')), 500)];
        } catch (err) {
          result = ['error', nowIso_(), truncate_(redact_(errMsg_(err)), 500)];
        }
        r.sheet.getRange(r.firstRow + idx, 5, 1, 3).setValues([result]);
        if (result[0] === 'sent') sent++; else failed++;
      });
      logRow(failed ? 'WARN' : 'INFO', 'sendOutbox', 'sent=' + sent + ' error=' + failed);
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    logRow('ERROR', 'sendOutbox', errMsg_(err));
  }
}

/* --------------------------------------------------------------- cleanup */

function cleanup() {
  try {
    withLock_(30000, function () {
      var days = retentionDays_();
      var deleted = 0;
      var trashed = 0;
      if (days > 0) {
        var cutoff = Date.now() - days * 86400000;
        var ev = readRows_('events');
        var drop = [];
        ev.rows.forEach(function (row, i) {
          var t = parseTime_(row[1]);
          if (isNaN(t) || t >= cutoff) return;
          drop.push(ev.firstRow + i);
          var fid = cellStr_(row[9]);
          if (fid) {
            try { DriveApp.getFileById(fid).setTrashed(true); trashed++; } catch (e) { /* already gone */ }
          }
        });
        if (drop.length) deleteSheetRows_(ev.sheet, drop);
        deleted = drop.length;
      }
      var logCut = Date.now() - 30 * 86400000;
      var lg = readRows_('log');
      var oldLogs = [];
      lg.rows.forEach(function (row, i) {
        var t = parseTime_(row[0]);
        if (!isNaN(t) && t < logCut) oldLogs.push(lg.firstRow + i);
      });
      if (oldLogs.length) deleteSheetRows_(lg.sheet, oldLogs);
      var unshared = revokeExpiredShares_(); // Qa.gs
      logRow('INFO', 'cleanup', 'retention_days=' + days + (days > 0 ? '' : ' (keep forever)') +
        ' events_deleted=' + deleted + ' files_trashed=' + trashed + ' log_deleted=' + oldLogs.length +
        ' images_made_private=' + unshared);
    });
  } catch (err) {
    logRow('ERROR', 'cleanup', errMsg_(err));
  }
}
