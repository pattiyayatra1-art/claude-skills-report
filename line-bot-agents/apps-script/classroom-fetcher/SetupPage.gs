/**
 * One-time setup page for a clasp install (skill apps-script-deploy).
 * Local.gs (git-ignored, generated at deploy time) holds:
 *   var SETUP_LOCAL = { code: '<random>', sheetId: '<id of the Sheet "LINE Bot Hub">' };
 * The web app runs as the owner with access MYSELF, so only the owner can open it. Opening
 * <exec url>?setup=<code> asks for permissions on the first visit, then installs the 4-hour trigger and runs the
 * first fetch. Without Local.gs or with a wrong code the page says "Not found".
 */
function doGet(e) {
  var local = (typeof SETUP_LOCAL !== 'undefined' && SETUP_LOCAL) ? SETUP_LOCAL : null;
  var code = e && e.parameter ? e.parameter.setup : undefined;
  if (!local || !local.code || code !== local.code) return HtmlService.createHtmlOutput('Not found');
  var title, detail;
  try {
    ss_();
  } catch (errSheet) {
    // Any failure here means this account cannot open the Sheet, so the log tab is unreachable too.
    title = 'ติดตั้งไม่สำเร็จ ❌';
    detail = 'เปิด Sheet "LINE Bot Hub" ไม่ได้: บัญชีนี้ยังไม่ได้รับแชร์แบบผู้แก้ไข หรือมหาวิทยาลัยบล็อกไฟล์จากบัญชีภายนอก (' +
      truncate_(errMsg_(errSheet), 200) + ')';
  }
  if (!title) {
    try {
      var res = setup();
      title = res && res.ok ? 'ติดตั้งเสร็จแล้ว ✅' : 'ติดตั้งแล้ว แต่ดึงงานรอบแรกไม่สำเร็จ ⚠️';
      detail = (res && res.summary) || '';
      if (!(res && res.ok)) detail += ' — ดูรายละเอียดที่แท็บ log ของ Sheet';
    } catch (err) {
      title = 'ติดตั้งไม่สำเร็จ ❌';
      detail = truncate_(errMsg_(err), 300) + ' — ดูแท็บ log ของ Sheet';
    }
  }
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  return HtmlService.createHtmlOutput(
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<div style="font-family:sans-serif;padding:16px;font-size:17px"><h2>' + esc(title) + '</h2><p>' + esc(detail) +
    '</p><p>ปิดหน้านี้แล้วบอก Claude ในแชทได้เลย</p></div>');
}
