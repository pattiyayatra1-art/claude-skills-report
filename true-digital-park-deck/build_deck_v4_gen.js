const fs=require('fs');
const CR='ภาพ: True Digital Park (truedigitalpark.com)';
const NEO='#2EE59D',INK='#06150E';
const css=`
section{font-family:'Kanit',Tahoma,sans-serif;color:#F2F7F4;position:relative;overflow:hidden}
section p,section h1,section h2,section h3{margin:0}
section.c-dark{background:#07100C}section.c-dark2{background:#0E1D17}
section.c-neon{background:linear-gradient(135deg,#1FD98A 0%,#2EE59D 48%,#B6F25A 100%);color:${INK}}
.full{position:absolute;left:0;top:0;width:1920px;height:1080px;object-fit:cover}
.shade{position:absolute;left:0;top:0;width:1920px;height:1080px}
.run{position:absolute;left:128px;top:56px;width:1664px;display:flex;justify-content:space-between;font-size:24px;font-weight:300;color:#B7C9BF}
.foot{position:absolute;left:128px;top:984px;width:1664px;display:flex;justify-content:space-between;gap:40px;font-size:24px;font-weight:300;color:#9BB0A6}
.ink{color:${INK}!important}
.eyebrow{font-size:30px;font-weight:500;color:${NEO}}
.title{font-size:72px;font-weight:800;line-height:1.25;color:#F2F7F4}
.lead{font-size:40px;font-weight:300;line-height:1.5;color:#DCE9E1}
.cap{font-size:30px;font-weight:300;line-height:1.45;color:#C3D4CA}
.bar{height:14px;background:linear-gradient(90deg,#1FD98A,#B6F25A)}
.mega{font-size:330px;font-weight:800;line-height:1;letter-spacing:-.01em}
.tile{border-top:3px solid ${NEO};padding-top:20px}
.tnum{font-size:96px;font-weight:800;line-height:1.1;color:#F2F7F4}
.tnum.n{color:${NEO}}
.val{display:flex;gap:28px;margin-top:30px;align-items:flex-start}
.vnum{font-size:48px;font-weight:800;color:${NEO};line-height:1.1;width:80px}
.val h3{font-size:40px;font-weight:800;line-height:1.3;color:#F2F7F4}
.pill{display:inline-block;background:${NEO};color:${INK};font-size:28px;font-weight:500;padding:2px 24px;border-radius:30px;margin-left:20px;vertical-align:middle}
@keyframes m-up{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:translateY(0)}}
@keyframes m-fade{from{opacity:0}to{opacity:1}}
@keyframes m-focus{from{opacity:0;filter:blur(16px);transform:scale(.94)}to{opacity:1;filter:blur(0);transform:scale(1)}}
@keyframes m-wipe{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes m-pop{from{opacity:0;transform:scale(.7)}to{opacity:1;transform:scale(1)}}
@keyframes m-kb{from{transform:scale(1.08)}to{transform:scale(1)}}
.m-up{animation:m-up 700ms cubic-bezier(.2,.7,.2,1) both}.m-fade{animation:m-fade 600ms ease-out both}
.m-focus{animation:m-focus 900ms cubic-bezier(.2,.7,.2,1) both}.m-wipe{transform-origin:left center;animation:m-wipe 800ms cubic-bezier(.6,0,.2,1) both}
.m-pop{animation:m-pop 600ms cubic-bezier(.2,.8,.3,1) both}.m-kb{animation:m-kb 2600ms ease-out both}
.d1{animation-delay:120ms}.d2{animation-delay:240ms}.d3{animation-delay:360ms}.d4{animation-delay:480ms}.d5{animation-delay:600ms}.d6{animation-delay:720ms}
`;
const A=(l,t,w,h,x='')=>`position:absolute;left:${l}px;top:${t}px;width:${w}px;${h?`height:${h}px;`:''}${x}`;
const run=(r,ink)=>`<div class="run${ink?' ink':''}"><p>True Digital Park</p><p>${r}</p></div>`;
const foot=(src,w,ink,left)=>`<div class="foot${ink?' ink':''}" style="${w?`width:${w}px;`:''}${left?`left:${left}px;`:''}"><p>ที่มา: ${src} · ${CR}</p></div>`;
const S={};
S.cover=`<section id="cover" class="c-dark" data-transition="fade">
<img class="full m-kb" src="/_blob/p03" alt="อาคาร True Digital Park และสนามหญ้าสีเขียว" style="object-position:50% 12%">
<div class="shade" style="background:linear-gradient(90deg,rgba(7,16,12,.90) 0%,rgba(7,16,12,.62) 55%,rgba(7,16,12,.18) 100%)"></div>
<p class="eyebrow m-fade" style="${A(128,150,1400)}">ศูนย์กลางเทคและสตาร์ทอัพ · สุขุมวิท กรุงเทพฯ</p>
<h1 class="m-focus d1" style="${A(128,260,1664)}font-size:168px;font-weight:800;line-height:1.05;letter-spacing:1px">TRUE DIGITAL PARK</h1>
<div class="bar m-wipe d3" style="${A(128,520,520)}"></div>
<p class="m-up d4" style="${A(128,570,1500)}font-size:56px;font-weight:300">ที่เดียว ทุกความเป็นไปได้</p>
<div class="m-up d5" style="${A(128,790,1664)}display:flex;gap:24px">${['WORK · ทำงาน','LIVE · ใช้ชีวิต','PLAY · ออกกำลังกาย','LEARN · เรียนรู้'].map(t=>`<p style="font-size:34px;font-weight:500;padding:10px 32px;border:2px solid rgba(46,229,157,.75);border-radius:40px;color:#F2F7F4">${t}</p>`).join('')}</div>
<div class="foot"><p>${CR}</p><p></p></div></section>`;
S.mega=`<section id="mega" class="c-neon" data-transition="fade">
<div class="m-pop d3" style="${A(1475,180,380,380)}border-radius:50%;overflow:hidden;border:10px solid #06150E;box-shadow:0 30px 80px rgba(6,21,14,.35)"><img src="/_blob/p03" alt="อาคาร True Digital Park" style="width:380px;height:380px;object-fit:cover;object-position:58% 20%"></div>
${run('01 ภาพรวม',1)}
<p class="eyebrow ink m-fade" style="${A(128,150,1400)}">ขนาดของโครงการ</p>
<h2 class="mega m-focus d1" style="${A(110,200,1700)}">230,000</h2>
<p class="m-up d2" style="${A(128,540,500)}font-size:72px;font-weight:800">ตารางเมตร</p>
<p class="m-up d3" style="${A(560,545,1300)}font-size:46px;font-weight:500;line-height:1.3">ศูนย์กลางเทคและสตาร์ทอัพ<br>ที่ใหญ่ที่สุดในอาเซียน</p>
${[['6,000+','สตาร์ทอัพ นักลงทุน และองค์กร<br>ในระบบนิเวศ'],['220+','บริษัทในพื้นที่ทำงาน'],['200+','ร้านค้าและบริการ']].map(([n,l],i)=>`<div class="m-up d${i+4}" style="${A(128+i*570,725,520)}border-top:3px solid ${INK};padding-top:10px"><p style="font-size:96px;font-weight:800;line-height:1.1">${n}</p><p style="font-size:34px;font-weight:500">${l}</p></div>`).join('')}
${foot('truedigitalpark.com (About, Workplace, Home) · ตัวเลขตามที่โครงการระบุ',null,1)}</section>`;
S.work=`<section id="work" class="c-dark" data-transition="fade">
<img class="full m-kb" src="/_blob/a" alt="พื้นที่ทำงานร่วมกัน ต้นไม้และโต๊ะทำงานยาว" >
<div class="shade" style="background:linear-gradient(90deg,rgba(7,16,12,.94) 0%,rgba(7,16,12,.82) 42%,rgba(7,16,12,.10) 78%)"></div>
<div class="shade" style="height:200px;background:linear-gradient(180deg,rgba(7,16,12,.65),rgba(7,16,12,0))"></div>
${run('02 Work · ทำงาน')}
<p class="eyebrow m-fade" style="${A(128,150,900)}">WORK · ทำงาน</p>
<h2 class="title m-up d1" style="${A(128,200,1000)}">กว่า 220 บริษัท<br>ทำงานที่เดียวกัน</h2>
${[['500+','พื้นที่ทำงาน'],['150+','ที่นั่ง<br>โคเวิร์กกิ้ง'],['130+','ห้องประชุม']].map(([n,l],i)=>`<div class="tile m-up d${i+2}" style="${A(128+i*330,520,290)}"><p class="tnum n">${n}</p><p class="cap">${l}</p></div>`).join('')}
<p class="m-up d5" style="${A(128,790,1000)}display:inline-block;width:auto;font-size:34px;font-weight:500;padding:12px 34px;border:2px solid #2EE59D;border-radius:44px;color:#F2F7F4">Best Co-working Space · ASEAN Startup Awards 2020</p>
${foot('truedigitalpark.com (Workplace)')}</section>`;
S.live=`<section id="live" class="c-dark2" data-transition="fade">
<img class="m-kb" src="/_blob/live" alt="ร้านอาหารและร้านค้าในโครงการยามค่ำ ผู้คนนั่งรับประทานอาหาร" style="${A(0,0,820,1080)}object-fit:cover;object-position:80% 50%">
<div class="run" style="left:920px;width:872px"><p>True Digital Park</p><p>03 Live</p></div>
<div style="${A(920,150,872)}">
<p class="eyebrow m-fade">LIVE · ใช้ชีวิต</p>
<h2 class="title m-up d1">ช้อป กิน พักผ่อน<br>ใกล้ที่ทำงาน</h2>
<div class="val m-up d2" style="margin-top:60px;display:block"><p style="font-size:170px;font-weight:800;line-height:1;color:${NEO}">200+</p><p class="lead" style="font-size:44px">ร้านค้าและบริการ</p></div>
<div class="m-up d3" style="margin-top:50px;border-top:3px solid ${NEO};padding-top:22px"><p style="font-size:64px;font-weight:800;line-height:1.2">10:00–22:00 <span style="font-size:36px;font-weight:300;color:#C3D4CA">ชั้น 1–3 เปิดทุกวัน</span></p><p class="cap" style="margin-top:8px">เดินเชื่อมจาก BTS ปุณณวิถีผ่านทางเดินลอยฟ้า</p></div>
</div>
<div class="foot" style="left:920px;width:872px"><p>ที่มา: truedigitalpark.com · ภาพ: True Digital Park</p></div></section>`;
S.play=`<section id="play" class="c-dark" data-transition="fade">
<img class="full m-fade" src="/_blob/flow" alt="" style="opacity:.16">
<img class="m-kb" src="/_blob/c" alt="ลู่วิ่งสีน้ำเงิน Sky Track บนสะพานลอยฟ้า มีผู้คนวิ่ง" style="${A(1440,0,480,1080)}object-fit:cover;object-position:50% 50%">
${run('04 Play · ออกกำลังกาย').replace('width:1664px','width:1250px').replace('class="run"','class="run" style="width:1250px"')}
<p class="eyebrow m-fade" style="${A(128,150,900)}">PLAY · ออกกำลังกาย</p>
<h2 class="title m-up d1" style="${A(128,200,1200)}">Sky Track ลู่วิ่งลอยฟ้า<br><span style="color:${NEO}">ฟรี สำหรับทุกคน</span></h2>
<div class="m-focus d2" style="${A(128,440,1250)}display:flex;align-items:baseline;gap:36px"><p style="font-size:260px;font-weight:800;line-height:1;color:${NEO}">540</p><p class="lead" style="font-size:44px;line-height:1.35">เมตรต่อรอบ<br><span style="font-size:32px;color:#C3D4CA">ชั้น 4 อาคาร East</span></p></div>
<div class="m-wipe d3" style="${A(128,760,1250)}display:flex;height:56px;border-radius:28px;overflow:hidden"><div style="flex:1;background:#B9C4BC"></div><div style="flex:1;background:#2F6BFF"></div><div style="flex:1;background:#3FA66B"></div></div>
<div class="m-up d4" style="${A(128,830,1250)}display:flex"><p class="cap" style="flex:1">วอร์มอัพ</p><p class="cap" style="flex:1">วิ่ง</p><p class="cap" style="flex:1">เดิน/วิ่งเหยาะ</p></div>
<p class="cap m-up d5" style="${A(128,900,1250)}color:#F2F7F4">เปิดทุกวัน 07:00–21:00 · มีห้องน้ำ ห้องอาบน้ำ ล็อกเกอร์อัจฉริยะ</p>
${foot('truedigitalpark.com (Sky Track)',1250)}</section>`;
const L=[['Learning Center · TK Park','ชั้น 3 West · ทุกวัน 09:00–18:00','ฟรี'],['Tech Open Space','ชั้น 6–7 East · ทุกวัน 10:00–18:00','ฟรี'],['CP Innovation Center of Excellence','ชั้น 2 West · ทุกวัน 08:00–20:00',''],['ออดิทอเรียม สองชั้น','รองรับ 388 ที่นั่ง','']];
S.learn=`<section id="learn" class="c-dark" data-transition="fade">
<img class="full m-kb" src="/_blob/d" alt="ที่นั่งขั้นบันไดหลากสีสำหรับเรียนรู้และจัดกิจกรรม">
<div class="shade" style="background:linear-gradient(90deg,rgba(7,16,12,.94) 0%,rgba(7,16,12,.84) 42%,rgba(7,16,12,.0) 78%)"></div>
<div class="shade" style="height:200px;background:linear-gradient(180deg,rgba(7,16,12,.65),rgba(7,16,12,0))"></div>
${run('05 Learn · เรียนรู้')}
<p class="eyebrow m-fade" style="${A(128,150,900)}">LEARN · เรียนรู้</p>
<h2 class="title m-up d1" style="${A(128,200,1000)}">พื้นที่เรียนรู้<br>เปิดให้ทุกคน</h2>
<div style="${A(128,460,1000)}">${L.map(([a,b,f],i)=>`<div class="val m-up d${i+2}" style="margin-top:${i?22:0}px"><p class="vnum">0${i+1}</p><div><h3>${a}${f?`<span class="pill">${f}</span>`:''}</h3><p class="cap">${b}</p></div></div>`).join('')}</div>
${foot('truedigitalpark.com (Service &amp; Facility, Event Space)')}</section>`;
S.events=`<section id="events" class="c-dark2" data-transition="fade">
<img class="full m-kb" src="/_blob/ev" alt="" style="opacity:.42;filter:blur(2px)">
<div class="shade" style="background:radial-gradient(ellipse at 40% 50%,rgba(14,29,23,.35),rgba(7,16,12,.92) 75%)"></div>
${run('06 Events · งานระดับประเทศ')}
<p class="eyebrow m-fade" style="${A(128,150,900)}">EVENTS · งานระดับประเทศ</p>
<h2 class="title m-up d1" style="${A(128,200,1400)}">งานใหญ่ระดับประเทศ จัดขึ้นที่นี่</h2>
<h2 class="mega m-focus d2" style="${A(110,300,1600)}font-size:300px;color:${NEO}">117,366</h2>
<p class="lead m-up d3" style="${A(128,640,1600)}font-size:42px;color:#F2F7F4">ผู้เข้าร่วม CP Innovation Exposition · 20–22 ตุลาคม 2569</p>
${[['61','โชว์เคส'],['69','วิทยากรและแพเนลลิสต์'],['26','พันธมิตร MOU']].map(([n,l],i)=>`<div class="tile m-up d${i+4}" style="${A(128+i*560,770,500)}"><p class="tnum" style="font-size:84px">${n}</p><p class="cap">${l}</p></div>`).join('')}
${foot('inno.cpgroupsustainability.com/expo/2026')}</section>`;
S.visit=`<section id="visit" class="c-dark" data-transition="fade">
<img class="full m-kb" src="/_blob/p02" alt="ล็อบบี้ True Digital Park ผนังต้นไม้และเคาน์เตอร์ต้อนรับ">
<div class="shade" style="background:linear-gradient(90deg,rgba(7,16,12,.92) 0%,rgba(7,16,12,.72) 55%,rgba(7,16,12,.25) 100%)"></div>
<p class="eyebrow m-fade" style="${A(128,120,900)}">VISIT · มาเยือน</p>
<h2 class="m-focus d1" style="${A(128,170,1500)}font-size:130px;font-weight:800;line-height:1.1">มาเจอกันที่<br>True Digital Park</h2>
<div class="m-up d3" style="${A(128,520,1100)}font-size:36px;font-weight:300;line-height:1.6;color:#F2F7F4"><p>101 ถ.สุขุมวิท พระโขนง กรุงเทพฯ 10260</p><p style="color:${NEO};font-weight:500">BTS ปุณณวิถี · เดินเชื่อมทางลอยฟ้า</p><p>ร้านค้า ชั้น 1–3 ทุกวัน 10:00–22:00</p><p>โทร 02-009-1101 · hello@truedigitalpark.com</p></div>
<div class="m-pop d4" style="${A(1480,540,300,300)}background:#F2F7F4;border-radius:28px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 80px rgba(46,229,157,.35)"><img src="/_blob/qr" alt="QR ไปเว็บไซต์ True Digital Park" style="width:250px;height:250px"></div>
<p class="cap m-fade d5" style="${A(1440,860,380)}text-align:center;font-size:30px;color:#F2F7F4">truedigitalpark.com</p>
<div class="foot"><p>ที่มา: truedigitalpark.com · ${CR}</p></div></section>`;
const order=['cover','mega','work','live','play','learn','events','visit'];
fs.mkdirSync('deck4/project/slides',{recursive:true});
fs.writeFileSync('deck4/project/deck.json',JSON.stringify({v:5,title:'True Digital Park',order}));
fs.writeFileSync('deck4/project/deck.css',css);
order.forEach(k=>fs.writeFileSync(`deck4/project/slides/${k}.html`,S[k]));
fs.writeFileSync('deck4/map.json',JSON.stringify({'/_blob/p03':'g/p03_facade_lawn.jpg','/_blob/a':'g/p04_coworking.jpg','/_blob/live':'g/p08_oysterbay.jpg','/_blob/c':'g/s75_skytrack_blue.jpg','/_blob/d':'g/p01_coLearning_tiered.jpg','/_blob/p02':'g/p02_lobby_greenwall.jpg','/_blob/ev':'in/ev_rainbow.png','/_blob/flow':'art/flow.png','/_blob/qr':'art/qr.png'}));
console.log('ok');
