const fs=require('fs');
const CR='ภาพ: True Digital Park (truedigitalpark.com)';
const INK='#0A1411',FOR='#0E2A20',NEO='#2EE59D',CREAM='#F1EEE3',TXT='#F2F7F4',GREY='#9BB0A6',DEEP='#12372A';
const css=`
section{width:1920px;height:1080px;position:relative;overflow:hidden;font-family:'IBM Plex Sans Thai';background:${INK};color:${TXT}}
section *{margin:0;box-sizing:border-box}
.abs{position:absolute}
.lab{position:absolute;left:128px;top:72px;font-family:'Oswald';font-size:30px;letter-spacing:6px;color:${NEO};display:flex;align-items:center;gap:20px}
.lab i{display:block;width:64px;height:4px;background:${NEO}}
.pg{position:absolute;right:128px;top:72px;font-family:'Oswald';font-size:30px;letter-spacing:4px;color:${GREY}}
.t{position:absolute;left:128px;font-family:'Kanit';font-weight:700;font-size:72px;line-height:1.18}
.cr{position:absolute;left:128px;bottom:40px;font-size:22px;color:${GREY};font-weight:300;line-height:1.4}
.num{font-family:'Oswald';font-weight:600;color:${NEO};line-height:1}
.k{font-family:'Kanit';font-weight:400}
.light{background:${CREAM};color:${DEEP}}
.light .lab{color:#1B7A4E}.light .lab i{background:#1B7A4E}.light .pg{color:#6B7A70}.light .cr{color:#55655B}
.light .num{color:#1B7A4E}
@keyframes rise{from{opacity:0;transform:translateY(28px)}}
@keyframes fade{from{opacity:0}}
@keyframes grow{from{transform:scaleX(0)}}
.r1{animation:rise 1s ease-out .15s both}.r2{animation:rise 1s ease-out .45s both}.r3{animation:rise 1s ease-out .75s both}.r4{animation:rise 1s ease-out 1.05s both}
.f1{animation:fade 1.4s ease-out both}
.g1{transform-origin:left;animation:grow 1s ease-out .3s both}
`;
const hd=(n,lab,light)=>`<div class="lab r1"><i></i>${lab}</div><div class="pg f1">0${n} / 08</div>`;
const cr=(src)=>`<p class="cr">ที่มา: ${src} · ${CR}</p>`;
const S={};
// 1 COVER — four photo strips
{const P=[['WORK','ทำงาน','/_blob/a','50% 50%'],['LIVE','ใช้ชีวิต','/_blob/b','50% 50%'],['PLAY','ออกกำลังกาย','/_blob/c','50% 40%'],['LEARN','เรียนรู้','/_blob/d','50% 60%']];
 let s='';P.forEach(([e,t,src,pos],i)=>{s+=`<div class="abs r${Math.min(i+1,4)}" style="left:${i*480}px;top:340px;width:480px;height:740px;overflow:hidden"><img src="${src}" style="width:480px;height:740px;object-fit:cover;object-position:${pos}"><div class="abs" style="inset:0;background:linear-gradient(180deg,rgba(10,20,17,0) 45%,rgba(10,20,17,.88) 100%)"></div><div class="abs" style="left:36px;bottom:96px"><p style="font-family:'Oswald';font-size:104px;line-height:1;color:${NEO}">${e}</p><p class="k" style="font-size:44px;margin-top:6px">${t}</p></div></div>${i?`<div class="abs" style="left:${i*480-2}px;top:340px;width:4px;height:740px;background:${INK}"></div>`:''}`;});
 S.cover=`<section id="cover">${s}<div class="abs r1" style="left:128px;top:72px;width:120px;height:8px;background:${NEO}"></div><h1 class="abs r1" style="left:128px;top:112px;font-family:'Kanit';font-weight:800;font-size:128px;line-height:1.05;letter-spacing:2px">TRUE DIGITAL PARK</h1><p class="abs r2 k" style="left:128px;top:262px;font-size:40px;color:${NEO}">ที่เดียว ทุกความเป็นไปได้</p><p class="abs r2" style="right:128px;top:268px;font-size:34px;color:${GREY};text-align:right">ศูนย์กลางเทคและสตาร์ทอัพ · สุขุมวิท กรุงเทพฯ</p><p class="cr" style="left:auto;right:40px;bottom:28px;color:${TXT}">${CR}</p></section>`;}
// 2 OVERVIEW — forest, giant filled 230,000
S.overview=`<section id="overview" style="background:${FOR}"><img class="abs f1" src="/_blob/contour" style="inset:0;width:1920px;height:1080px;opacity:.5">${hd(2,'OVERVIEW')}
<h2 class="t r1" style="top:150px">ศูนย์กลางเทคและสตาร์ทอัพ<br>ที่ใหญ่ที่สุดในอาเซียน</h2>
<img class="abs r2" src="/_blob/f230" style="left:110px;top:360px;width:1700px;height:420px">
<p class="abs r3 k" style="left:128px;top:772px;font-size:40px;color:#C8E8D6">ตารางเมตร พื้นที่โครงการ · เปิดปี 2562 (East) และ 2565 (West)</p>
<div class="abs g1" style="left:128px;top:850px;width:1664px;height:3px;background:${NEO}"></div>
${[['6,000+','พันธมิตรในระบบนิเวศ'],['220+','บริษัทในพื้นที่ทำงาน'],['200+','ร้านค้าและบริการ']].map(([n,l],i)=>`<div class="abs r4" style="left:${128+i*560}px;top:872px"><p class="num" style="font-size:84px">${n}</p><p class="k" style="font-size:34px;margin-top:6px">${l}</p></div>`).join('')}
${cr('truedigitalpark.com (About, Workplace) · ข้อมูลตามที่โครงการระบุ')}</section>`;
// 3 WORK — half photo + stats
S.work=`<section id="work"><img class="abs f1" src="/_blob/a" style="left:0;top:0;width:880px;height:1080px;object-fit:cover;object-position:30% 50%">
<div class="abs" style="left:880px;top:0;width:8px;height:1080px;background:${NEO}"></div>
<div class="lab r1" style="left:1000px"><i></i>WORK</div><div class="pg f1">03 / 08</div>
<h2 class="t r1" style="left:1000px;top:150px;font-size:68px;width:800px">บริษัทเทคกว่า 220 แห่ง<br>ทำงานที่เดียวกัน</h2>
${[['500+','พื้นที่ทำงานหลากรูปแบบ'],['150+','ที่นั่งโคเวิร์กกิ้ง'],['130+','ห้องประชุม']].map(([n,l],i)=>`<div class="abs r${i+2}" style="left:1000px;top:${400+i*168}px;width:800px;border-top:2px solid #2B4A3E;padding-top:20px;display:flex;align-items:baseline;gap:34px"><p class="num" style="font-size:96px;min-width:290px">${n}</p><p class="k" style="font-size:40px">${l}</p></div>`).join('')}
<p class="abs r4 k" style="left:1000px;top:926px;font-size:32px;color:${GREY};width:800px;line-height:1.45">Best Co-working Space · ASEAN Startup Awards 2020</p>
<p class="cr" style="left:1000px;width:800px">ที่มา: truedigitalpark.com · ${CR}</p></section>`;
// 4 LIVE — light, wide photo band
S.live=`<section id="live" class="light"><img class="abs f1" src="/_blob/live" style="left:0;top:0;width:1920px;height:600px;object-fit:cover;object-position:50% 45%">
<div class="lab r1" style="top:640px"><i></i>LIVE</div><div class="pg f1" style="top:640px">04 / 08</div>
<h2 class="t r1" style="top:700px;font-size:76px">ช้อป กิน พักผ่อน<br>ใต้หลังคาเดียวกับที่ทำงาน</h2>
<div class="abs r2" style="left:1000px;top:700px;width:800px;display:flex;gap:48px">
<div><p class="num" style="font-size:120px">200+</p><p class="k" style="font-size:36px;margin-top:6px">ร้านค้าและบริการ</p></div>
<div style="padding-left:56px;border-left:3px solid #1B7A4E"><p class="num" style="font-size:64px;margin-top:34px;white-space:nowrap">10:00–22:00</p><p class="k" style="font-size:36px;margin-top:10px">ชั้น 1–3 เปิดทุกวัน</p></div></div>
<p class="abs r3 k" style="left:1000px;top:940px;width:800px;font-size:32px;color:#3C5A4C">เดินเชื่อมจาก BTS ปุณณวิถีผ่านทางเดินลอยฟ้า</p>
${cr('truedigitalpark.com (Service &amp; Facility)')}</section>`;
// 5 PLAY — flow bg, giant 540 + photo + lanes
S.play=`<section id="play"><img class="abs f1" src="/_blob/flow" style="inset:0;width:1920px;height:1080px;opacity:.55">${hd(5,'PLAY')}
<h2 class="t r1" style="top:150px">Sky Track ลู่วิ่งลอยฟ้า<br><span style="color:${NEO}">ฟรี สำหรับทุกคน</span></h2>
<img class="abs r2" src="/_blob/f540" style="left:128px;top:420px;width:900px;height:430px">
<p class="abs r3 k" style="left:140px;top:848px;font-size:40px;color:#C8E8D6">เมตรต่อรอบ · ชั้น 4 อาคาร East</p>
<div class="abs r3" style="left:1100px;top:400px;width:692px;height:432px;overflow:hidden;border-radius:6px"><img src="/_blob/s10" style="width:692px;height:432px;object-fit:cover"></div>
<div class="abs r4" style="left:1100px;top:860px;width:692px;display:flex;gap:16px">
${[['#B9C4BC','#0A1411','วอร์มอัพ'],['#2F6BFF','#FFFFFF','วิ่งเร็ว'],['#3FA66B','#06150E','เดิน/วิ่งเบา']].map(([b,c,t])=>`<div style="flex:1;background:${b};color:${c};font-family:'Kanit';font-size:32px;line-height:1.25;padding:12px 18px;white-space:nowrap;border-radius:6px">${t}</div>`).join('')}</div>
<p class="abs r4 k" style="left:128px;top:932px;font-size:32px;color:${TXT}">เปิดทุกวัน 07:00–21:00 · มีห้องน้ำ ห้องอาบน้ำ และล็อกเกอร์อัจฉริยะ</p>
${cr('truedigitalpark.com (Sky Track)')}</section>`;
// 6 LEARN — light, list + tall photo
const L=[['TK Park ศูนย์เรียนรู้','ชั้น 3 West · 09:00–18:00','ฟรี'],['Tech Open Space','ชั้น 6–7 East · 10:00–18:00','ฟรี'],['CP Innovation CoE','ชั้น 2 West · 08:00–20:00',''],['ออดิทอเรียม','รองรับ 390+ ที่นั่ง · สองชั้น','']];
S.learn=`<section id="learn" class="light"><img class="abs f1" src="/_blob/d" style="left:1200px;top:0;width:720px;height:1080px;object-fit:cover;object-position:35% 50%">
${hd(6,'LEARN')}<div class="pg f1" style="right:760px">06 / 08</div>
<h2 class="t r1" style="top:150px;color:${DEEP}">พื้นที่เรียนรู้<br>เปิดให้ทุกคน</h2>
${L.map(([a,b,f],i)=>`<div class="abs r${Math.min(i+2,4)}" style="left:128px;top:${390+i*150}px;width:1000px;border-top:2px solid #B8C4B8;padding-top:22px;display:flex;justify-content:space-between;align-items:flex-start"><div><p style="font-family:'Kanit';font-weight:600;font-size:44px">${a}</p><p style="font-size:32px;margin-top:6px;color:#3C5A4C">${b}</p></div>${f?`<div style="background:#1B7A4E;color:#fff;font-family:'Kanit';font-size:32px;padding:6px 26px;border-radius:40px;margin-top:6px">${f}</div>`:''}</div>`).join('')}
${cr('truedigitalpark.com (Service &amp; Facility), ข่าว 8 ก.ย. 2569')}</section>`;
S.learn=S.learn.replace('<div class="pg f1">06 / 08</div>','');
// 7 EVENTS — forest, giant 117,366
S.events=`<section id="events" style="background:${FOR}"><img class="abs f1" src="/_blob/contour" style="inset:0;width:1920px;height:1080px;opacity:.5">${hd(7,'EVENTS')}
<h2 class="t r1" style="top:150px">งานระดับประเทศ<br>จัดขึ้นที่นี่</h2>
<img class="abs r2" src="/_blob/f117" style="left:110px;top:380px;width:1700px;height:420px">
<p class="abs r3 k" style="left:128px;top:790px;font-size:40px;color:#C8E8D6">ผู้เข้าร่วมงาน CP Innovation Exposition · 20–22 ตุลาคม 2569</p>
<div class="abs g1" style="left:128px;top:870px;width:1664px;height:3px;background:${NEO}"></div>
${[['61','โชว์เคส'],['69','วิทยากรและแพเนลลิสต์'],['26','พันธมิตร MOU']].map(([n,l],i)=>`<div class="abs r4" style="left:${128+i*560}px;top:888px;display:flex;align-items:baseline;gap:22px"><p class="num" style="font-size:80px">${n}</p><p class="k" style="font-size:34px">${l}</p></div>`).join('')}
${cr('inno.cpgroupsustainability.com/expo/2026')}</section>`;
// 8 VISIT
S.visit=`<section id="visit"><img class="abs f1" src="/_blob/p02" style="left:0;top:0;width:1100px;height:1080px;object-fit:cover;object-position:40% 50%">
<div class="abs" style="left:1100px;top:0;width:820px;height:1080px;background:${INK}"></div><div class="abs" style="left:1100px;top:0;width:8px;height:1080px;background:${NEO}"></div>
<div class="lab r1" style="left:1180px"><i></i>VISIT</div><div class="pg f1">08 / 08</div>
<h2 class="t r1" style="left:1180px;top:150px;font-size:76px;font-weight:800;line-height:1.1">มาเยือน<br>True Digital Park</h2>
<div class="abs r2" style="left:1180px;top:400px;width:620px;font-size:32px;line-height:1.55;color:${TXT}"><p>101 ถ.สุขุมวิท พระโขนง กรุงเทพฯ 10260</p><p style="color:${NEO};margin-top:14px">BTS ปุณณวิถี · เดินเชื่อมทางลอยฟ้า</p><p style="margin-top:14px">ร้านค้า ชั้น 1–3 · ทุกวัน 10:00–22:00</p><p>ออฟฟิศ ชั้น 4 ขึ้นไป · จ–ศ 09:00–18:00</p><p style="margin-top:14px">โทร 02-009-1101</p><p>hello@truedigitalpark.com</p></div>
<div class="abs r3" style="left:1180px;top:770px;display:flex;gap:30px;align-items:center"><img src="/_blob/qr" style="width:190px;height:190px;border-radius:6px"><p class="k" style="font-size:32px;line-height:1.4;width:380px">สแกนเพื่อดูข้อมูล<br>truedigitalpark.com</p></div>
<p class="cr" style="left:1180px;bottom:20px;font-size:22px;width:660px">ที่มา: truedigitalpark.com · ${CR}</p></section>`;
const order=['cover','overview','work','live','play','learn','events','visit'];
fs.mkdirSync('deck/project/slides',{recursive:true});
fs.writeFileSync('deck/project/deck.json',JSON.stringify({v:5,title:'True Digital Park',order}));
fs.writeFileSync('deck/project/deck.css',css);
order.forEach(k=>fs.writeFileSync(`deck/project/slides/${k}.html`,S[k]));
fs.writeFileSync('deck/map.json',JSON.stringify({'/_blob/a':'g/p04_coworking.jpg','/_blob/b':'g/s49_cafe.jpg','/_blob/c':'g/s75_skytrack_blue.jpg','/_blob/d':'g/p01_coLearning_tiered.jpg','/_blob/live':'g/p08_oysterbay.jpg','/_blob/s10':'g/s10_skytrack_runners.jpg','/_blob/p02':'g/p02_lobby_greenwall.jpg','/_blob/contour':'art/contour.png','/_blob/flow':'art/flow.png','/_blob/f230':'art/fill_230.png','/_blob/f540':'art/fill_540.png','/_blob/f117':'art/fill_117.png','/_blob/qr':'art/qr.png'}));
console.log('ok');
