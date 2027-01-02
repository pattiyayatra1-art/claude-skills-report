/**
 * Instant Claude answers and images in chat.
 *
 * 1. When the owner sends a question in the 1:1 chat, the receiver replies at once with the keyword search
 *    (free) and fires the "LINE Bot Hub Q&A" scheduled task over its API trigger. That Claude session reads the
 *    pending owner questions from the Sheet, answers them, and queues outbox rows; sendOutbox (every minute)
 *    delivers them. The fire carries no question text: the session reads the Sheet itself.
 *    Script Properties: QA_FIRE_TOKEN (pasted by the owner on the setup page, never logged), QA_ROUTINE_ID.
 *
 * 2. Outbox kind `images`: payload {"file_ids":["<drive id>", ...]} (only ids saved by this receiver, i.e. found
 *    in events.drive_file_id). LINE can only show an image from a public HTTPS URL, so each file is shared
 *    "anyone with the link" (view) for `public_image_days` days (config, default 7), then cleanup() makes it
 *    private again. The owner chose this over private Drive links (2026-12-21).
 */
var QA_FIRE_URL = 'https://api.anthropic.com/v1/claude_code/routines/{id}/fire';
var QA_COALESCE_SEC = 90;
var QA_TOKEN_PREFIX = 'sk-ant-oat01-';
var IMAGE_URL = 'https://lh3.googleusercontent.com/d/';
var IMAGE_PREVIEW_SUFFIX = '=w480';
var IMAGE_MIME_OK = { 'image/jpeg': true, 'image/png': true };
var IMAGES_PER_OUTBOX_ROW = 20;

function qaConfigured_() {
  return !!(prop_('QA_FIRE_TOKEN') && prop_('QA_ROUTINE_ID'));
}

/** Fires a scheduled task over its API trigger. Returns {ok, code}. Never logs or returns the token. */
function routineFire_(tokenProp, idProp, note) {
  var token = prop_(tokenProp);
  var id = prop_(idProp);
  if (!token || !id) return { ok: false, code: 0 };
  var res = UrlFetchApp.fetch(QA_FIRE_URL.replace('{id}', encodeURIComponent(id)), {
    method: 'post',
    contentType: 'application/json',
    muteHttpExceptions: true,
    headers: {
      Authorization: 'Bearer ' + token,
      'anthropic-version': '2023-06-01',
      'anthropic-beta': 'experimental-cc-routine-2026-04-01'
    },
    payload: JSON.stringify({ text: String(note || 'fire') })
  });
  var code = res.getResponseCode();
  return { ok: code >= 200 && code < 300, code: code };
}

/** Fires the Q&A task. Returns {ok, code}. */
function qaFire_(note) {
  return routineFire_('QA_FIRE_TOKEN', 'QA_ROUTINE_ID', note || 'owner_question');
}

/**
 * Starts a Claude Q&A session for an owner question, at most once per QA_COALESCE_SEC (the session answers
 * every pending question and checks again before it ends). Returns 'off' | 'coalesced' | 'fired' | 'failed'.
 */
function qaMaybeFire_() {
  if (!qaConfigured_()) return 'off';
  var cache = CacheService.getScriptCache();
  if (cache.get('qa:fired')) return 'coalesced';
  cache.put('qa:fired', '1', QA_COALESCE_SEC);
  try {
    var r = qaFire_('owner_question');
    if (r.ok) {
      logRow_('INFO', 'qa', 'Claude Q&A session started');
      return 'fired';
    }
    cache.remove('qa:fired');
    logRow_('WARN', 'qa', 'fire failed: HTTP ' + r.code + (r.code === 401 ? ' (token wrong or regenerated)' : ''));
    return 'failed';
  } catch (err) {
    cache.remove('qa:fired');
    logRow_('WARN', 'qa', 'fire failed: ' + truncate_(redact_(errMsg_(err)), 200));
    return 'failed';
  }
}

/** Footer of the instant answer, by what qaMaybeFire_ did. */
function qaFooter_(state) {
  if (state === 'fired' || state === 'coalesced') return 'Claude กำลังค้นรายละเอียด จะส่งคำตอบตามมาในไม่กี่นาที';
  if (state === 'failed') return 'เรียก Claude ไม่สำเร็จตอนนี้ ' + CLAUDE_ROUNDS;
  return CLAUDE_ROUNDS;
}

/* ------------------------------------------------------- images in chat */

function publicImageDays_() {
  var n = parseInt(getConfig_('public_image_days'), 10);
  return isNaN(n) || n < 1 ? 7 : Math.min(n, 30);
}

function sharesGet_() {
  try { return JSON.parse(prop_('PUBLIC_SHARES') || '{}') || {}; } catch (e) { return {}; }
}

function sharesPut_(m) {
  props_().setProperty('PUBLIC_SHARES', JSON.stringify(m));
}

/** Ids of every file this receiver saved (events.drive_file_id). */
function savedFileIds_() {
  var ids = {};
  readRows_('events').rows.forEach(function (r) {
    var id = cellStr_(r[9]);
    if (id) ids[id] = true;
  });
  return ids;
}

/**
 * Builds LINE image messages for an outbox `images` payload, sharing each file for publicImageDays_().
 * Returns {batches: [[msg x<=5], ...], skipped: n}. Throws on a bad payload.
 */
function imageBatches_(payload) {
  var p = JSON.parse(String(payload || '{}'));
  var ids = (p && Array.isArray(p.file_ids)) ? p.file_ids.slice(0, IMAGES_PER_OUTBOX_ROW) : null;
  if (!ids || !ids.length) throw new Error('images payload needs file_ids');
  var r = imageMessages_(ids);
  var batches = [];
  for (var i = 0; i < r.msgs.length; i += 5) batches.push(r.msgs.slice(i, i + 5));
  return { batches: batches, skipped: r.skipped };
}

/**
 * Shares known JPEG/PNG files saved by this script (anyone with the link, view only, for public_image_days)
 * and returns LINE image messages for them. Unknown ids and other types are skipped.
 */
function imageMessages_(ids) {
  var known = savedFileIds_();
  var shares = sharesGet_();
  var until = Date.now() + publicImageDays_() * 86400000;
  var msgs = [];
  var skipped = 0;
  ids.forEach(function (raw) {
    var id = String(raw || '');
    if (!known[id]) { skipped++; return; }
    var f;
    try { f = DriveApp.getFileById(id); } catch (e) { skipped++; return; }
    if (!IMAGE_MIME_OK[String(f.getMimeType()).toLowerCase()]) { skipped++; return; }
    f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    shares[id] = Math.max(shares[id] || 0, until);
    msgs.push({ type: 'image', originalContentUrl: IMAGE_URL + id, previewImageUrl: IMAGE_URL + id + IMAGE_PREVIEW_SUFFIX });
  });
  if (msgs.length) sharesPut_(shares);
  return { msgs: msgs, skipped: skipped };
}

/** Makes expired shared images private again. Returns how many were revoked. */
function revokeExpiredShares_() {
  var shares = sharesGet_();
  var now = Date.now();
  var revoked = 0;
  Object.keys(shares).forEach(function (id) {
    if (shares[id] > now) return;
    try {
      DriveApp.getFileById(id).setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
      revoked++;
    } catch (e) {
      logRow_('WARN', 'cleanup', 'could not make a shared image private again: ' + truncate_(errMsg_(e), 150));
      return; // keep it, retry tomorrow
    }
    delete shares[id];
  });
  sharesPut_(shares);
  return revoked;
}
