/**
 * Vault for the Teams session file (login cookies).
 *
 * The scheduled Claude run moves the file with curl, straight between Drive and its disk, so the cookies never
 * pass through the model (the Drive connector can only return file content into the conversation).
 *   GET  <exec>?vault=<key>            -> the file's JSON (curl -L follows Apps Script's redirect)
 *   POST <exec>?vault=<key>  body=JSON -> replaces the file's content (a refreshed session)
 * The file is the one named by Sheet config `teams_state_file_id`. The key comes from the git-ignored
 * LocalVault.gs (generated at deploy time, skill apps-script-deploy):
 *   var VAULT_LOCAL = { key: '<random, at least 32 chars>' };
 * Without that file the vault is off. A wrong key gets the same "Not found" as an unknown path.
 * Nothing about the content is logged: only sizes.
 */
var VAULT_MAX_BYTES = 2 * 1024 * 1024;

function vaultKey_() {
  var l = (typeof VAULT_LOCAL !== 'undefined' && VAULT_LOCAL) ? VAULT_LOCAL : null;
  return (l && typeof l.key === 'string' && l.key.length >= 32) ? l.key : '';
}

function vaultEqual_(a, b) {
  a = String(a); b = String(b);
  var diff = a.length ^ b.length;
  for (var i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

function vaultAuthorized_(e) {
  var k = vaultKey_();
  var got = e && e.parameter ? e.parameter.vault : '';
  return !!k && typeof got === 'string' && vaultEqual_(got, k);
}

function vaultText_(s) {
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON);
}

function vaultFile_() {
  var id = getConfig_('teams_state_file_id');
  return id ? DriveApp.getFileById(id) : null;
}

/** Valid session JSON: an object with a cookies array (Playwright storage state). */
function vaultValid_(text) {
  try {
    var j = JSON.parse(text);
    return !!j && Array.isArray(j.cookies);
  } catch (err) {
    return false;
  }
}

function vaultGet_(e) {
  if (!vaultAuthorized_(e)) return ContentService.createTextOutput('Not found');
  if (e.parameter.search !== undefined) return vaultSearch_(e);
  try {
    var f = vaultFile_();
    if (!f) return vaultText_('{"error":"no_state"}');
    return vaultText_(f.getBlob().getDataAsString());
  } catch (err) {
    logRow_('WARN', 'vault', 'get failed: ' + truncate_(errMsg_(err), 200));
    return vaultText_('{"error":"read_failed"}');
  }
}

function vaultPost_(e) {
  if (!vaultAuthorized_(e)) return ContentService.createTextOutput('Not found');
  var body = (e.postData && e.postData.contents) || '';
  if (body.length > VAULT_MAX_BYTES || !vaultValid_(body)) return vaultText_('{"error":"invalid"}');
  try {
    var f = vaultFile_();
    if (!f) return vaultText_('{"error":"no_state"}');
    f.setContent(body);
    logRow_('INFO', 'vault', 'Teams session updated (' + body.length + ' bytes)');
    return vaultText_('{"ok":true}');
  } catch (err) {
    logRow_('WARN', 'vault', 'put failed: ' + truncate_(errMsg_(err), 200));
    return vaultText_('{"error":"write_failed"}');
  }
}

/* ----------------------------------------------------------------- search */

var VAULT_SEARCH_MAX_HITS = 80;
var VAULT_SEARCH_TEXT_MAX = 2000;

/**
 * GET <exec>?vault=<key>&search=1&q=kw1|kw2|...&minutes=30
 * Read-only search for the Claude Q&A session, so it never has to read the whole Sheet.
 * - hits: group/room messages (not owner DMs, not postbacks) whose text contains any keyword, newest first,
 *   with score = number of keywords found.
 * - nearby: image/file messages in the same chat within ±minutes of a hit (default 30, max 240).
 * - classroom: Classroom rows whose course/title/description contains any keyword.
 * Rows carry `row` (Sheet row number) so the session can mark or quote them.
 */
function vaultSearch_(e) {
  var kws = String(e.parameter.q || '').toLowerCase().split('|')
    .map(function (k) { return k.trim(); }).filter(function (k) { return k.length >= 2; }).slice(0, 30);
  if (!kws.length) return vaultText_('{"error":"no_keywords"}');
  var mins = parseInt(e.parameter.minutes, 10);
  mins = isNaN(mins) ? 30 : Math.max(0, Math.min(mins, 240));
  var ev = readRows_('events');
  var hits = [];
  ev.rows.forEach(function (r, i) {
    if (isTrue_(r[10]) || String(r[7]) === 'postback') return;
    var sc = scoreOf_(r[8], kws).score + scoreOf_(r[4], kws).score;
    if (sc > 0) hits.push({ i: i, score: sc });
  });
  hits.sort(function (a, b) { return b.i - a.i; });
  var truncated = hits.length > VAULT_SEARCH_MAX_HITS;
  hits = hits.slice(0, VAULT_SEARCH_MAX_HITS);

  var item = function (i, extra) {
    var r = ev.rows[i];
    var o = { row: ev.firstRow + i, at: cellStr_(r[1]), chat: cellStr_(r[4]) || cellStr_(r[3]) || cellStr_(r[2]),
      sender: cellStr_(r[6]), type: cellStr_(r[7]), text: truncate_(cellStr_(r[8]), VAULT_SEARCH_TEXT_MAX),
      file_id: cellStr_(r[9]) };
    Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; });
    return o;
  };
  var hitRows = {};
  var out = { hits: [], nearby: [], classroom: [], truncated: truncated };
  hits.forEach(function (h) { hitRows[h.i] = true; out.hits.push(item(h.i, { score: h.score })); });

  if (mins > 0 && hits.length) {
    var win = mins * 60000;
    var anchors = hits.map(function (h) {
      return { chat: cellStr_(ev.rows[h.i][3]), t: parseTime_(ev.rows[h.i][1]) };
    });
    ev.rows.forEach(function (r, i) {
      if (hitRows[i] || !cellStr_(r[9])) return;
      var type = String(r[7]);
      if (type !== 'image' && type !== 'file') return;
      var chat = cellStr_(r[3]);
      var t = parseTime_(r[1]);
      if (isNaN(t)) return;
      for (var k = 0; k < anchors.length; k++) {
        if (anchors[k].chat === chat && Math.abs(anchors[k].t - t) <= win) { out.nearby.push(item(i)); break; }
      }
    });
  }

  var cl = readRows_('classroom');
  cl.rows.forEach(function (c, j) {
    var sc = scoreOf_(cellStr_(c[2]) + ' ' + cellStr_(c[3]) + ' ' + cellStr_(c[4]), kws).score;
    if (sc > 0 && out.classroom.length < 30) {
      out.classroom.push({ row: cl.firstRow + j, course: cellStr_(c[2]), title: cellStr_(c[3]),
        description: truncate_(cellStr_(c[4]), VAULT_SEARCH_TEXT_MAX), due_at: cellStr_(c[5]), link: cellStr_(c[6]),
        state: cellStr_(c[7]), score: sc });
    }
  });
  return vaultText_(JSON.stringify(out));
}
