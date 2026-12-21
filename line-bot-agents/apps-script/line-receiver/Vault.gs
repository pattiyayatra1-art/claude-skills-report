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
  try {
    var f = vaultFile_();
    if (!f) return vaultText_('{"error":"no_state"}');
    return vaultText_(f.getBlob().getDataAsString());
  } catch (err) {
    logRow('WARN', 'vault', 'get failed: ' + truncate_(errMsg_(err), 200));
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
    logRow('INFO', 'vault', 'Teams session updated (' + body.length + ' bytes)');
    return vaultText_('{"ok":true}');
  } catch (err) {
    logRow('WARN', 'vault', 'put failed: ' + truncate_(errMsg_(err), 200));
    return vaultText_('{"error":"write_failed"}');
  }
}
