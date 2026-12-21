/**
 * One-time setup page for the LINE Bot Hub receiver (phone friendly).
 *
 * The owner opens the web app with ?setup=<code>, pastes the LINE channel access token, and later presses
 * "switch webhook". The token goes straight into Script Properties; it is never logged or shown again.
 *
 * Deploy-time constants come from Local.gs, which is generated at deploy time and never committed:
 *   var SETUP_LOCAL = { code: '<random>', execUrl: 'https://script.google.com/macros/s/<id>/exec',
 *                       webhookKey: '<random>', sheetId: '<id>', switchEnabled: false };
 * Without Local.gs (or with a wrong code) the page answers "Not found" and does nothing.
 */

function setupLocal_() {
  return (typeof SETUP_LOCAL !== 'undefined' && SETUP_LOCAL && SETUP_LOCAL.code) ? SETUP_LOCAL : null;
}

function setupAuthorized_(code) {
  var l = setupLocal_();
  return !!(l && code && String(code) === String(l.code));
}

function setupCheck_(code) {
  if (!setupAuthorized_(code)) throw new Error('not authorized');
}

function doGet(e) {
  if (e && e.parameter && e.parameter.vault !== undefined) return vaultGet_(e); // Vault.gs
  var code = e && e.parameter ? e.parameter.setup : '';
  if (!setupAuthorized_(code)) return HtmlService.createHtmlOutput('<p>Not found</p>');
  return HtmlService.createHtmlOutput(setupPageHtml_(code))
    .setTitle('LINE Bot Hub: ติดตั้ง')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function setupWebhookUrl_() {
  var l = setupLocal_();
  var key = prop_('WEBHOOK_KEY');
  return (l && l.execUrl && key) ? l.execUrl + '?key=' + key : '';
}

/** Status for the page. Never returns the token, the webhook key or the old (Make) URL. */
function setupStatus(code) {
  setupCheck_(code);
  var l = setupLocal_();
  var st = {
    tokenSet: !!token_(), botName: '', ownerSet: !!getConfig_('owner_user_id'), ownerCode: '',
    triggers: 0, webhook: 'unknown', webhookActive: null, switchEnabled: !!l.switchEnabled
  };
  try { st.triggers = ScriptApp.getProjectTriggers().length; } catch (e) { st.triggers = -1; }
  if (!st.ownerSet) st.ownerCode = prop_('OWNER_SETUP_CODE') || '';
  if (st.tokenSet) {
    try { st.botName = lineGetJson_('/v2/bot/info').displayName || ''; } catch (e1) { st.botName = '(อ่านชื่อบอทไม่ได้: ' + errMsg_(e1) + ')'; }
    try {
      var ep = lineGetJson_('/v2/bot/channel/webhook/endpoint');
      var mine = setupWebhookUrl_();
      st.webhook = !ep.endpoint ? 'none' : (mine && ep.endpoint === mine ? 'new' : 'old');
      st.webhookActive = !!ep.active;
    } catch (e2) { st.webhook = 'unknown'; }
  }
  return st;
}

/** Checks the token with LINE, stores it, then runs setup(). */
function setupSaveToken(code, token) {
  setupCheck_(code);
  token = String(token || '').replace(/\s+/g, '');
  if (token.length < 20) return { ok: false, message: 'token สั้นเกินไป ตรวจว่าคัดลอกมาครบ' };
  var res = UrlFetchApp.fetch(LINE_API + '/v2/bot/info', {
    method: 'get', headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) {
    logRow('WARN', 'setupPage', 'LINE rejected the token (HTTP ' + res.getResponseCode() + ')');
    return { ok: false, message: 'LINE ไม่รับ token นี้ (HTTP ' + res.getResponseCode() + ') ลองคัดลอกใหม่ หรือกด Issue/Reissue' };
  }
  var bot = {};
  try { bot = JSON.parse(res.getContentText()); } catch (ignore) { bot = {}; }
  var p = props_();
  var l = setupLocal_();
  p.setProperty('LINE_CHANNEL_ACCESS_TOKEN', token);
  if (l.webhookKey && !p.getProperty('WEBHOOK_KEY')) p.setProperty('WEBHOOK_KEY', String(l.webhookKey));
  if (l.sheetId && !p.getProperty('SHEET_ID')) p.setProperty('SHEET_ID', String(l.sheetId));
  setup();
  logRow('INFO', 'setupPage', 'Token saved and setup() ran for bot "' + (bot.displayName || '?') + '"');
  return { ok: true, botName: bot.displayName || '', status: setupStatus(code) };
}

/** Points the LINE webhook at this web app and asks LINE to test it. Only when switchEnabled. */
function setupSwitchWebhook(code) {
  setupCheck_(code);
  var l = setupLocal_();
  if (!l.switchEnabled) return { ok: false, message: 'ยังไม่เปิดให้ย้าย webhook ให้บอก Claude ก่อน' };
  var url = setupWebhookUrl_();
  if (!url) return { ok: false, message: 'ยังไม่มี webhook key ให้บันทึก token ก่อน' };
  var put = lineFetch_('put', LINE_API + '/v2/bot/channel/webhook/endpoint', { endpoint: url });
  if (put.getResponseCode() !== 200) {
    logRow('ERROR', 'setupPage', 'Set webhook failed: HTTP ' + put.getResponseCode());
    return { ok: false, message: 'ตั้ง webhook ไม่สำเร็จ (HTTP ' + put.getResponseCode() + ')' };
  }
  var test = {};
  try {
    var tr = lineFetch_('post', LINE_API + '/v2/bot/channel/webhook/test', { endpoint: url });
    test = JSON.parse(tr.getContentText() || '{}');
  } catch (e) { test = { success: false, reason: errMsg_(e) }; }
  // Apps Script answers a POST with a 302 redirect after doPost has run, so LINE's test may say 302.
  var reached = !!test.success || test.statusCode === 302;
  logRow('INFO', 'setupPage', 'Webhook switched to this web app; LINE test success=' + !!test.success +
    ' status=' + (test.statusCode || '-'));
  return { ok: true, reached: reached, testSuccess: !!test.success, testStatus: test.statusCode || null,
    reason: test.reason || '', status: setupStatus(code) };
}

function setupPageHtml_(code) {
  var c = JSON.stringify(String(code));
  return [
    '<!DOCTYPE html><html><head><base target="_top"><style>',
    'body{font-family:sans-serif;margin:16px;line-height:1.5;max-width:560px}',
    'h1{font-size:20px}.box{border:1px solid #ccc;border-radius:8px;padding:12px;margin:12px 0}',
    'input{width:100%;font-size:16px;padding:8px;box-sizing:border-box}',
    'button{font-size:16px;padding:10px 14px;margin-top:8px}.ok{color:#11772d}.bad{color:#b00020}',
    '.code{font-size:22px;font-weight:bold;letter-spacing:1px}</style></head><body>',
    '<h1>LINE Bot Hub: ติดตั้ง</h1><div id="status" class="box">กำลังโหลด…</div>',
    '<div class="box" id="tokenBox"><b>1. วาง Channel access token</b><br>',
    'จาก LINE Developers > Messaging API > Channel access token (long-lived)<br>',
    '<input id="tok" type="password" autocomplete="off" placeholder="วาง token ที่นี่">',
    '<button id="saveBtn" onclick="saveTok()">บันทึกและติดตั้ง</button><div id="tokMsg"></div></div>',
    '<div class="box" id="switchBox" style="display:none"><b>2. ย้าย webhook จาก Make มาระบบใหม่</b><br>',
    'กดแล้ว Make จะไม่ได้รับข้อความใหม่อีก<br><button onclick="sw()">ย้าย webhook</button><div id="swMsg"></div></div>',
    '<script>',
    'var C=' + c + ';',
    'function esc(s){return String(s).replace(/[&<>]/g,function(x){return {"&":"&amp;","<":"&lt;",">":"&gt;"}[x];});}',
    'function show(st){var h="";',
    'h+=(st.tokenSet?"<div class=ok>✓ ใส่ token แล้ว บอท: "+esc(st.botName)+"</div>":"<div class=bad>✗ ยังไม่ได้ใส่ token</div>");',
    'h+="<div>ตัวตั้งเวลา: "+st.triggers+" ตัว</div>";',
    'var wh={"new":"<span class=ok>ระบบใหม่ ✓</span>","old":"ระบบเดิม (Make)","none":"ยังไม่ได้ตั้ง","unknown":"-"}[st.webhook];',
    'h+="<div>webhook ตอนนี้ชี้ไปที่: "+wh+(st.webhookActive===false?" <span class=bad>(Use webhook ปิดอยู่)</span>":"")+"</div>";',
    'if(st.ownerSet){h+="<div class=ok>✓ ผูกบัญชีเจ้าของแล้ว</div>";}',
    'else if(st.ownerCode&&st.webhook==="new"){h+="<div>3. ส่งข้อความนี้หาบอทในแชทส่วนตัว:<div class=code>/owner "+esc(st.ownerCode)+"</div></div>";}',
    'document.getElementById("status").innerHTML=h;',
    'document.getElementById("switchBox").style.display=(st.tokenSet&&st.switchEnabled&&st.webhook!=="new")?"block":"none";}',
    'function fail(e){alert("ผิดพลาด: "+(e&&e.message?e.message:e));}',
    'function load(){google.script.run.withSuccessHandler(show).withFailureHandler(fail).setupStatus(C);}',
    'function saveTok(){var t=document.getElementById("tok").value;document.getElementById("saveBtn").disabled=true;',
    'document.getElementById("tokMsg").textContent="กำลังตรวจกับ LINE…";',
    'google.script.run.withSuccessHandler(function(r){document.getElementById("saveBtn").disabled=false;',
    'document.getElementById("tok").value="";',
    'document.getElementById("tokMsg").innerHTML=r.ok?"<span class=ok>บันทึกแล้ว ติดตั้งเสร็จ</span>":"<span class=bad>"+esc(r.message)+"</span>";',
    'if(r.ok)show(r.status);}).withFailureHandler(function(e){document.getElementById("saveBtn").disabled=false;fail(e);}).setupSaveToken(C,t);}',
    'function sw(){if(!confirm("ย้าย webhook จาก Make มาระบบใหม่เลยไหม"))return;',
    'document.getElementById("swMsg").textContent="กำลังย้าย…";',
    'google.script.run.withSuccessHandler(function(r){document.getElementById("swMsg").innerHTML=r.ok?',
    '("<span class=ok>ย้ายแล้ว</span> ผลทดสอบจาก LINE: "+(r.reached?"ถึงระบบใหม่ ✓":"<span class=bad>ยังไม่ถึง ("+esc(r.reason||r.testStatus)+")</span>")):',
    '"<span class=bad>"+esc(r.message)+"</span>";if(r.status)show(r.status);}).withFailureHandler(fail).setupSwitchWebhook(C);}',
    'load();</script></body></html>'
  ].join('\n');
}
