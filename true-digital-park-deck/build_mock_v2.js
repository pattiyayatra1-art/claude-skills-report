const fs=require('fs'),path=require('path');
const CR='ภาพ: True Digital Park (truedigitalpark.com)';
function proj(name,css,slides,map){const d=`${name}/project/slides`;fs.mkdirSync(d,{recursive:true});
 fs.writeFileSync(`${name}/project/deck.json`,JSON.stringify({v:5,title:name,order:Object.keys(slides)}));fs.writeFileSync(`${name}/project/deck.css`,css);
 for(const[k,v]of Object.entries(slides))fs.writeFileSync(`${d}/${k}.html`,v);fs.writeFileSync(`${name}/map.json`,JSON.stringify(map));}
const bez=(p,t)=>{const u=1-t;return[0,1].map(i=>u*u*u*p[0][i]+3*u*u*t*p[1][i]+3*u*t*t*p[2][i]+t*t*t*p[3][i]);};

// ============ C1  SKY TRACK (fresh, light) ============
{const P=[[-60,800],[760,880],[980,420],[2000,330]];
 const d=`M${P[0]} C${P[1]} ${P[2]} ${P[3]}`;
 const lanes=(sw)=>`<path d="${d}" transform="translate(0,-26)" fill="none" stroke="#B9C4BC" stroke-width="${sw}"/><path d="${d}" fill="none" stroke="#2F6BFF" stroke-width="${sw*1.7}"/><path d="${d}" transform="translate(0,26)" fill="none" stroke="#3FA66B" stroke-width="${sw}"/>`;
 const css=`section{width:1920px;height:1080px;position:relative;overflow:hidden;font-family:'IBM Plex Sans Thai';background:#F6F4EC;color:#12372A}
 .cr{position:absolute;left:128px;bottom:48px;font-size:22px;color:#5F6F66}
 h1,h2,p{margin:0}`;
 const cover=`<section id="cover"><img src="/_blob/p03" style="position:absolute;inset:0;width:1920px;height:1080px;object-fit:cover;object-position:50% 20%">
 <svg style="position:absolute;inset:0" width="1920" height="1080" viewBox="0 0 1920 1080">${lanes(10)}</svg>
 <div style="position:absolute;left:0;top:0;width:900px;height:1080px;background:#12372A"></div>
 <div style="position:absolute;left:128px;top:300px;width:700px">
 <p style="font-size:30px;letter-spacing:6px;color:#7FCFA0">TECH &amp; STARTUP HUB · BANGKOK</p>
 <h1 style="font-size:132px;line-height:1.0;font-weight:700;color:#F6F4EC;margin-top:30px">True<br>Digital<br>Park</h1>
 <p style="font-size:44px;color:#7FCFA0;margin-top:40px">ที่เดียว ทุกความเป็นไปได้</p>
 <p style="font-size:32px;color:#DDE9DF;margin-top:20px;line-height:1.5">ศูนย์กลางเทคและสตาร์ทอัพ<br>ที่ใหญ่ที่สุดในอาเซียน</p></div>
 <p class="cr" style="color:#DDE9DF">${CR}</p></section>`;
 const nodes=[[0.14,'230,000','ตร.ม. พื้นที่โครงการ'],[0.40,'6,000+','พันธมิตรในระบบนิเวศ'],[0.66,'220+','บริษัทในพื้นที่ทำงาน'],[0.90,'200+','ร้านค้าและบริการ']];
 let n='';nodes.forEach(([t,num,lab],i)=>{const[x,y]=bez(P,t);const up=i%2===0;
  n+=`<div style="position:absolute;left:${x-190}px;top:${y-(up?250:-60)}px;width:380px;text-align:center"><p style="font-size:84px;font-weight:700;color:#2F6BFF;line-height:1">${num}</p><p style="font-size:30px;margin-top:10px;color:#12372A">${lab}</p></div><div style="position:absolute;left:${x-18}px;top:${y-18}px;width:36px;height:36px;border-radius:50%;background:#F6F4EC;border:8px solid #12372A"></div>`;});
 const data=`<section id="data"><h2 style="position:absolute;left:128px;top:100px;font-size:76px;line-height:1.15;font-weight:700">ทำงาน ใช้ชีวิต เรียนรู้ ออกกำลังกาย<br><span style="color:#3FA66B">ในพื้นที่เดียวกัน</span></h2>
 <svg style="position:absolute;inset:0" width="1920" height="1080" viewBox="0 0 1920 1080">${lanes(8)}</svg>${n}
 <p class="cr" style="font-size:22px">ที่มา: truedigitalpark.com (About, Workplace) · เส้นลู่ = Sky Track ลู่วิ่งลอยฟ้า 540 ม. · ${CR}</p></section>`;
 proj('c1',css,{cover,data},{'/_blob/p03':'g1/p03_facade_lawn.jpg'});}

// ============ C2  FOUR PANELS (dark) ============
{const css=`section{width:1920px;height:1080px;position:relative;overflow:hidden;font-family:'Kanit';background:#0A1411;color:#F2F7F4}h1,h2,p{margin:0}.cr{position:absolute;left:128px;bottom:36px;font-size:22px;color:#9BB0A6;font-family:'Kanit';font-weight:300}`;
 const S=[['WORK','ทำงาน','/_blob/a','50% 50%'],['LIVE','ใช้ชีวิต','/_blob/b','50% 50%'],['PLAY','ออกกำลังกาย','/_blob/c','50% 40%'],['LEARN','เรียนรู้','/_blob/d','50% 60%']];
 let strips='';S.forEach(([e,t,src,pos],i)=>{strips+=`<div style="position:absolute;left:${i*480}px;top:300px;width:480px;height:780px;overflow:hidden"><img src="${src}" style="width:480px;height:780px;object-fit:cover;object-position:${pos}"><div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,20,17,0) 45%,rgba(10,20,17,.88) 100%)"></div><div style="position:absolute;left:36px;bottom:90px"><p style="font-family:'Oswald';font-size:110px;line-height:1;color:#2EE59D">${e}</p><p style="font-size:44px;margin-top:6px">${t}</p></div></div>${i?`<div style="position:absolute;left:${i*480-2}px;top:300px;width:4px;height:780px;background:#0A1411"></div>`:''}`;});
 const cover=`<section id="cover">${strips}<div style="position:absolute;left:128px;top:70px"><div style="width:120px;height:8px;background:#2EE59D"></div><h1 style="font-size:128px;font-weight:800;line-height:1.05;margin-top:26px;letter-spacing:2px">TRUE DIGITAL PARK</h1></div><p style="position:absolute;right:128px;top:100px;font-size:36px;color:#9BB0A6;text-align:right">ที่เดียว ทุกความเป็นไปได้</p><p class="cr" style="left:auto;right:40px;bottom:28px;color:#F2F7F4">${CR}</p></section>`;
 const N=[['220+','บริษัทในพื้นที่ทำงาน','/_blob/a','50% 50%'],['200+','ร้านค้าและบริการ','/_blob/b','50% 50%'],['540 ม.','Sky Track ลู่วิ่งลอยฟ้า','/_blob/c','50% 40%'],['390+','ที่นั่งออดิทอเรียม','/_blob/d','50% 60%']];
 let col='';N.forEach(([num,lab,src,pos],i)=>{col+=`<div style="position:absolute;left:${128+i*410}px;top:350px;width:370px"><div style="width:370px;height:360px;overflow:hidden"><img src="${src}" style="width:370px;height:360px;object-fit:cover;object-position:${pos}"></div><div style="height:4px;background:#2EE59D;margin-top:0"></div><p style="font-family:'Oswald';font-size:130px;line-height:1.05;color:#2EE59D;margin-top:24px">${num}</p><p style="font-size:36px;margin-top:4px">${lab}</p></div>`;});
 const data=`<section id="data"><h2 style="position:absolute;left:128px;top:90px;font-size:76px;line-height:1.15;font-weight:700">Work · Live · Play · Learn<br><span style="color:#2EE59D">ครบใต้หลังคาเดียว</span></h2>${col}<p class="cr" style="font-size:22px">ที่มา: truedigitalpark.com (Workplace, Service &amp; Facility, ข่าว 8 ก.ย. 2569) · ${CR}</p></section>`;
 proj('c2',css,{cover,data},{'/_blob/a':'g2/p04_coworking.jpg','/_blob/b':'g2/s49_cafe.jpg','/_blob/c':'g2/s75_skytrack_blue.jpg','/_blob/d':'g2/p01_coLearning_tiered.jpg'});}

// ============ C3  GIANT TYPE FILLED WITH PHOTO (forest) ============
{const css=`section{width:1920px;height:1080px;position:relative;overflow:hidden;font-family:'Trirong';background:#0E2A20;color:#F1EEE3}h1,h2,p{margin:0}.cr{position:absolute;left:128px;bottom:48px;font-size:22px;color:#8FA89A;font-family:'IBM Plex Sans Thai'}`;
 const cover=`<section id="cover"><img src="/_blob/ct" style="position:absolute;inset:0;width:1920px;height:1080px;opacity:.55">
 <img src="/_blob/fill" style="position:absolute;left:110px;top:90px;width:1700px;height:640px">
 <div style="position:absolute;left:128px;top:760px;width:1664px;height:2px;background:#C8A86A"></div>
 <p style="position:absolute;left:128px;top:800px;font-size:74px;font-weight:300">True Digital Park — ที่เดียว ทุกความเป็นไปได้</p>
 <p style="position:absolute;left:128px;top:910px;font-size:34px;color:#C8A86A;font-family:'IBM Plex Sans Thai'">ศูนย์กลางเทคและสตาร์ทอัพที่ใหญ่ที่สุดในอาเซียน · สุขุมวิทใต้ กรุงเทพฯ</p><p class="cr">${CR}</p></section>`;
 const facts=[['6,000+','พันธมิตรในระบบนิเวศ'],['220+','บริษัทในพื้นที่ทำงาน'],['200+','ร้านค้าและบริการ']];
 let f='';facts.forEach(([n,l],i)=>{f+=`<div style="position:absolute;left:${128+i*560}px;top:690px;width:500px"><div style="height:2px;background:#C8A86A"></div><p style="font-size:96px;font-weight:300;margin-top:14px">${n}</p><p style="font-size:34px;color:#C8A86A;font-family:'IBM Plex Sans Thai'">${l}</p></div>`;});
 const data=`<section id="data"><img src="/_blob/ct" style="position:absolute;inset:0;width:1920px;height:1080px;opacity:.5"><p style="position:absolute;left:128px;top:96px;font-size:44px;font-family:'IBM Plex Sans Thai';color:#C8A86A">พื้นที่ทั้งโครงการ · ตร.ม.</p>
 <img src="/_blob/f230" style="position:absolute;left:110px;top:160px;width:1700px;height:420px">${f}<p class="cr" style="font-size:22px">ที่มา: truedigitalpark.com (About, Workplace) · ${CR}</p></section>`;
 proj('c3',css,{cover,data},{'/_blob/ct':'art/contour.png','/_blob/fill':'art/fill_tdpk.png','/_blob/f230':'art/fill_230.png'});}
console.log('generated');
