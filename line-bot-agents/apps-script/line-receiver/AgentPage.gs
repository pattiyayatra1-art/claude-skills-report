/** The page behind a room link: the other person talks to the owner's agent here. Data calls: agentRoom() in Agent.gs. */

function agentPage_(e) {
  var token = String(e.parameter.room || '');
  var ok = !!agentRoomByToken_(token);
  return HtmlService.createHtmlOutput(ok ? agentPageHtml_(token, agentOwnerName_()) :
    '<p style="font-family:sans-serif;margin:24px">ลิงก์นี้ใช้ไม่ได้ หรือหมดอายุแล้ว</p>')
    .setTitle('คุยกับ agent')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** JSON that is safe inside a <script> block. */
function agentJs_(v) {
  return JSON.stringify(v).replace(/[<>&\u2028\u2029]/g, function (c) { return '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4); });
}

function agentPageHtml_(token, owner) {
  return [
    '<!DOCTYPE html><html lang="th"><head><base target="_top"><style>',
    ':root{--ink:#1d2521;--soft:#5d6862;--line:#dde3df;--bg:#f4f6f4;--card:#fff;--go:#0b6b46;--mine:#d9efe3}',
    '@media(prefers-color-scheme:dark){:root{--ink:#e8eeea;--soft:#a3afa8;--line:#36403a;--bg:#161b18;--card:#202723;--go:#4fc492;--mine:#1f4534}}',
    '*{box-sizing:border-box}html,body{height:100%}',
    'body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 "Noto Sans Thai","Sarabun","Leelawadee UI",Thonburi,sans-serif;display:flex;flex-direction:column;max-width:640px;margin:0 auto}',
    'header{padding:14px 16px 10px;border-bottom:1px solid var(--line)}h1{font-size:18px;margin:0}header p{margin:2px 0 0;font-size:13px;color:var(--soft)}',
    'main{flex:1;overflow-y:auto;padding:16px}.m{max-width:84%;margin:0 0 12px;padding:9px 13px;border-radius:14px;background:var(--card);border:1px solid var(--line);white-space:pre-wrap;overflow-wrap:anywhere}',
    '.m.peer{margin-left:auto;background:var(--mine);border-color:transparent}.m.system{max-width:100%;background:none;border:0;text-align:center;font-size:13px;color:var(--soft);padding:2px}',
    '#draft{border:2px solid var(--go);border-radius:14px;background:var(--card);padding:14px 16px;margin:4px 0 14px}#draft h2{font-size:16px;margin:0 0 6px}#draft ul{margin:0 0 8px;padding-left:20px}#draft li{overflow-wrap:anywhere}',
    '.small{font-size:13px;color:var(--soft)}.row{display:flex;gap:8px;margin-top:10px}',
    'button{font:inherit;min-height:44px;padding:8px 16px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink)}button.go{background:var(--go);border-color:var(--go);color:var(--bg);font-weight:600}button:disabled{opacity:.5}',
    'button:focus-visible,textarea:focus-visible{outline:3px solid var(--go);outline-offset:2px}',
    'form{display:flex;gap:8px;padding:10px 16px 14px;border-top:1px solid var(--line)}textarea{flex:1;min-width:0;font:inherit;padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);resize:none;height:48px}',
    '#note{min-height:22px;padding:0 16px 6px;font-size:13px;color:var(--soft)}#note.bad{color:#c0392b}[hidden]{display:none!important}</style></head><body>',
    '<header><h1 id="h"></h1><p id="sub"></p></header>',
    '<main id="main" aria-live="polite"><div id="list"></div><section id="draft" hidden><h2 id="dt"></h2><ul id="dl"></ul><div class="small" id="ds"></div>',
    '<div class="row" id="db"><button class="go" id="yes" type="button">ตกลงตามนี้</button><button id="no" type="button">ยังไม่ตกลง</button></div></section></main>',
    '<div id="note" role="status"></div>',
    '<form id="f"><textarea id="t" maxlength="' + AGENT_TEXT_MAX + '" aria-label="พิมพ์ข้อความ" placeholder="พิมพ์ข้อความ"></textarea><button class="go" id="s">ส่ง</button></form>',
    '<script>',
    'var T=' + agentJs_(token) + ',O=' + agentJs_(owner) + ';',
    'var $=function(i){return document.getElementById(i);},V=null,busy=false,sent=0,drawn=0,timer=0,last=Date.now(),seen=-1;',
    '$("h").textContent="คุยกับ agent ของ"+O;',
    '$("sub").textContent="นี่คือ AI ที่คุยแทน"+O+" ข้อความถูกเก็บไว้ให้"+O+"อ่านและส่งให้ Claude ประมวลผล อย่าใส่รหัสผ่านหรือเลขบัตร ทุกข้อตกลงมีผลเมื่อ"+O+"อนุมัติเอง";',
    'function note(s,bad){$("note").textContent=s||"";$("note").className=bad?"bad":"";}',
    // Polls never block the form; an answer older than the one on screen is dropped.
    'function call(op,arg,done){var act=op!=="get",n=++sent;if(act)busy=true;lock();google.script.run.withSuccessHandler(function(r){if(act)busy=false;r=r||{error:"ลองใหม่อีกครั้ง"};if(!r.error&&n>drawn){drawn=n;if(!busy)draw(r);}lock();if(r.error)note(r.error,true);if(done)done(r);plan();})',
    '.withFailureHandler(function(){if(act)busy=false;lock();note("เชื่อมต่อไม่ได้ กำลังลองใหม่",true);if(done)done({error:1});plan();}).agentRoom(T,op,arg||{});}',
    'function lock(){var open=!V||V.status==="open";$("s").disabled=busy||!open;$("yes").disabled=$("no").disabled=busy;$("f").hidden=!open;}',
    'function draw(v){V=v;var n=v.messages.length;if(n!==seen){var L=$("list");L.textContent="";v.messages.forEach(function(m){var d=document.createElement("div");d.className="m "+(m.who==="peer"?"peer":m.who==="system"?"system":"agent");d.textContent=m.text;L.appendChild(d);});}',
    'var d=v.draft,show=!!d&&(d.status!=="rejected");$("draft").hidden=!show;if(show){$("dt").textContent=(d.status==="approved"?"ข้อตกลง: ":"ร่างข้อตกลง: ")+d.title;var U=$("dl");U.textContent="";d.terms.forEach(function(t){var l=document.createElement("li");l.textContent=t;U.appendChild(l);});',
    '$("ds").textContent={peer_pending:"ถ้าตรงกับที่คุยกัน กดตกลง แล้ว"+O+"จะเป็นคนอนุมัติขั้นสุดท้าย",owner_pending:"คุณตกลงแล้ว รอ"+O+"อนุมัติ",approved:"ตกลงแล้วทั้งสองฝ่าย"}[d.status]||"";$("db").hidden=d.status!=="peer_pending"||v.status!=="open";}',
    'if(n!==seen){seen=n;last=Date.now();$("main").scrollTop=$("main").scrollHeight;}',
    'note(v.status!=="open"?"การสนทนานี้จบแล้ว":v.turn==="agent"?"agent กำลังพิมพ์ ครั้งแรกอาจใช้เวลา 1–3 นาที":v.turn==="owner"?"agent กำลังรอ"+O+"ตอบ เปิดลิงก์นี้ดูใหม่ภายหลังได้":"");}',
    'function plan(){clearTimeout(timer);if(V&&V.status!=="open")return;if(Date.now()-last>1800000){note("หยุดอัปเดตแล้ว เปิดหน้านี้ใหม่เพื่อดูต่อ");return;}timer=setTimeout(poll,V&&V.turn==="agent"?5000:20000);}',
    'function poll(){if(document.hidden||busy){plan();return;}call("get");}',
    'document.addEventListener("visibilitychange",function(){if(!document.hidden&&!busy){last=Date.now();clearTimeout(timer);call("get");}});',
    '$("f").addEventListener("submit",function(e){e.preventDefault();var x=$("t").value.trim();if(!x||busy)return;last=Date.now();note("กำลังส่ง");call("send",{text:x},function(r){if(r&&!r.error)$("t").value="";});});',
    '$("t").addEventListener("keydown",function(e){if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing&&matchMedia("(hover:hover)").matches){e.preventDefault();$("f").requestSubmit();}});',
    'function decide(x){var d=V.draft;last=Date.now();call("decide",{id:d.id,hash:d.hash,decision:x},function(r){if(r&&!r.error&&x==="rejected"){note("บอก agent ได้เลยว่าอยากแก้ตรงไหน");$("t").focus();}});}',
    '$("yes").addEventListener("click",function(){decide("approved");});$("no").addEventListener("click",function(){decide("rejected");});',
    'note("กำลังโหลด");call("get");',
    '</script></body></html>'
  ].join('\n');
}
