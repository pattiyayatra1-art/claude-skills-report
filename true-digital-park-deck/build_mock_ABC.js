const P=require('pptxgenjs'),sharp=require('sharp'),fs=require('fs');
const IMG='mock/img/';
async function crop(src,out,ratio,fx=.5,fy=.5,W=2400,extra){
  const m=await sharp(src).metadata(); let w=m.width,h=Math.round(w/ratio);
  if(h>m.height){h=m.height;w=Math.round(h*ratio);}
  const left=Math.round((m.width-w)*fx),top=Math.round((m.height-h)*fy);
  let s=sharp(src).extract({left,top,width:w,height:h}).resize({width:Math.min(W,w)});
  if(extra) s=extra(s);
  await s.jpeg({quality:88}).toFile(IMG+out); return IMG+out;
}
const S='photos_sel/';
(async()=>{
 // images
 const coverA=await crop(S+'p03_facade_lawn.jpg','coverA.jpg',16/9,.5,.12);
 const coverB=await crop(S+'p03_facade_lawn.jpg','coverB.jpg',16/9,.5,.12,2400,s=>s.modulate({brightness:.62,saturation:1.05}));
 const coverC=await crop(S+'p03_facade_lawn.jpg','coverC.jpg',1.5,.5,.1,1800);
 const dataA=await crop(S+'s48_terraces.jpg','dataA.jpg',4.3/5.4,.55,.5,1100);
 const dataB=await crop(S+'s48_terraces.jpg','dataB.jpg',4.4/7.5,.45,.5,1100,s=>s.modulate({brightness:.8}));
 const dataC=await crop(S+'s48_terraces.jpg','dataC.jpg',5.0/4.6,.5,.5,1100);
 const CR='ภาพ: True Digital Park (truedigitalpark.com)';
 const SRC='ที่มา: truedigitalpark.com (About, Workplace, Service & Facility)';
 const p=new P(); p.layout='LAYOUT_WIDE';

 // ===== A: Green Canopy (light, airy) =====
 const A={ivory:'F6F4EC',forest:'12372A',leaf:'3FA66B',mist:'DDE9DF',ink:'22302A'};
 let s=p.addSlide(); s.background={color:A.ivory};
 s.addImage({path:coverA,x:0,y:0,w:13.333,h:7.5});
 s.addShape('rect',{x:0.9,y:3.85,w:6.9,h:3.0,fill:{color:A.ivory},line:{color:A.ivory}});
 s.addShape('rect',{x:0.9,y:3.85,w:6.9,h:0.06,fill:{color:A.leaf},line:{color:A.leaf}});
 s.addText('True Digital Park',{x:1.2,y:4.05,w:6.4,h:0.95,fontFace:'IBM Plex Sans Thai',fontSize:46,bold:true,color:A.forest,margin:0});
 s.addText('ที่เดียว ทุกความเป็นไปได้',{x:1.2,y:5.0,w:6.4,h:0.6,fontFace:'IBM Plex Sans Thai',fontSize:26,color:A.leaf,margin:0});
 s.addText('ศูนย์กลางเทคและสตาร์ทอัพที่ใหญ่ที่สุดในอาเซียน\nใจกลางสุขุมวิทใต้ กรุงเทพฯ',{x:1.2,y:5.65,w:6.4,h:0.75,fontFace:'IBM Plex Sans Thai',fontSize:16,color:A.ink,margin:0,valign:'top'});
 s.addText(CR,{x:1.2,y:6.5,w:6.4,h:0.25,fontFace:'IBM Plex Sans Thai',fontSize:10,color:'6B7A71',margin:0});
 s=p.addSlide(); s.background={color:A.ivory};
 s.addText('ทำงาน ใช้ชีวิต เรียนรู้\nออกกำลังกาย ครบใน\nพื้นที่ 230,000 ตร.ม.',{x:0.9,y:0.5,w:7.2,h:1.9,fontFace:'IBM Plex Sans Thai',fontSize:36,bold:true,color:A.forest,margin:0,valign:'top'});
 s.addShape('line',{x:0.9,y:2.55,w:6.9,h:0,line:{color:A.leaf,width:0.75}});
 const nums=[['230,000','ตร.ม. พื้นที่โครงการ'],['6,000+','พันธมิตรในระบบนิเวศ'],['220+','บริษัทในพื้นที่ทำงาน'],['200+','ร้านค้าและบริการ']];
 nums.forEach((n,i)=>{const x=0.9+(i%2)*3.55,y=2.8+Math.floor(i/2)*1.85;
  s.addText(n[0],{x,y,w:3.3,h:0.95,fontFace:'IBM Plex Sans Thai',fontSize:50,bold:true,color:A.leaf,margin:0});
  s.addText(n[1],{x,y:y+0.95,w:3.3,h:0.4,fontFace:'IBM Plex Sans Thai',fontSize:16,color:A.ink,margin:0});
  s.addShape('line',{x,y:y+1.55,w:3.2,h:0,line:{color:A.mist,width:0.75}});});
 s.addImage({path:dataA,x:8.2,y:0.6,w:4.3,h:5.4});
 s.addShape('rect',{x:8.2,y:0.6,w:0.06,h:5.4,fill:{color:A.leaf},line:{color:A.leaf}});
 s.addText(SRC+' · '+CR,{x:0.9,y:6.58,w:11.5,h:0.3,fontFace:'IBM Plex Sans Thai',fontSize:10,color:'6B7A71',margin:0});

 // ===== B: Night Tech (dark) =====
 const B={ink:'0A1411',neon:'2EE59D',white:'F2F7F4',grey:'9BB0A6',panel:'101D18'};
 s=p.addSlide(); s.background={color:B.ink};
 s.addImage({path:coverB,x:0,y:0,w:13.333,h:7.5});
 s.addShape('rect',{x:0,y:0,w:6.6,h:7.5,fill:{color:B.ink,transparency:8},line:{color:B.ink,transparency:100}});
 s.addShape('rect',{x:0.9,y:2.2,w:0.9,h:0.06,fill:{color:B.neon},line:{color:B.neon}});
 s.addText('TRUE\nDIGITAL\nPARK',{x:0.9,y:2.45,w:5.5,h:2.9,fontFace:'Kanit',fontSize:62,bold:true,color:B.white,margin:0,valign:'top',lineSpacingMultiple:0.9});
 s.addText('ที่เดียว ทุกความเป็นไปได้',{x:0.9,y:5.45,w:5.5,h:0.5,fontFace:'Kanit',fontSize:24,color:B.neon,margin:0});
 s.addText('ศูนย์กลางเทคและสตาร์ทอัพที่ใหญ่ที่สุดในอาเซียน',{x:0.9,y:6.0,w:5.5,h:0.4,fontFace:'Kanit Light',fontSize:16,color:B.grey,margin:0});
 s.addText(CR,{x:0.9,y:6.95,w:5.5,h:0.25,fontFace:'Kanit Light',fontSize:10,color:B.grey,margin:0});
 s=p.addSlide(); s.background={color:B.ink};
 s.addImage({path:dataB,x:8.93,y:0,w:4.4,h:7.5});
 s.addShape('rect',{x:8.87,y:0,w:0.06,h:7.5,fill:{color:B.neon},line:{color:B.neon}});
 s.addText('ทำงาน ใช้ชีวิต เรียนรู้ ออกกำลังกาย\nครบในพื้นที่ 230,000 ตร.ม.',{x:0.9,y:0.6,w:7.8,h:1.3,fontFace:'Kanit',fontSize:34,bold:true,color:B.white,margin:0,valign:'top'});
 nums.forEach((n,i)=>{const x=0.9+(i%2)*3.9,y=2.5+Math.floor(i/2)*2.0;
  s.addText(n[0],{x,y,w:3.7,h:1.0,fontFace:'Oswald',fontSize:58,color:B.neon,margin:0,glow:{size:6,opacity:.22,color:B.neon}});
  s.addText(n[1],{x,y:y+1.0,w:3.7,h:0.4,fontFace:'Kanit Light',fontSize:16,color:B.white,margin:0});
  s.addShape('line',{x,y:y+1.6,w:3.5,h:0,line:{color:'24372F',width:0.75}});});
 s.addText(SRC+' · '+CR,{x:0.9,y:6.95,w:7.8,h:0.3,fontFace:'Kanit Light',fontSize:10,color:B.grey,margin:0});

 // ===== C: Editorial (white, serif, one red accent) =====
 const C={paper:'FFFFFF',ink:'141414',red:'E2231A',grey:'6E6E6E',line:'D9D9D9'};
 s=p.addSlide(); s.background={color:C.paper};
 s.addImage({path:coverC,x:5.2,y:0.9,w:7.2,h:4.8});
 s.addShape('rect',{x:0.9,y:0.9,w:0.35,h:0.35,fill:{color:C.red},line:{color:C.red}});
 s.addText('True Digital\nPark',{x:0.9,y:1.9,w:4.2,h:2.4,fontFace:'Trirong',fontSize:54,color:C.ink,margin:0,valign:'top',lineSpacingMultiple:0.95});
 s.addText('ที่เดียว ทุกความเป็นไปได้',{x:0.9,y:4.55,w:4.2,h:0.5,fontFace:'Trirong Light',fontSize:24,color:C.ink,margin:0});
 s.addShape('line',{x:0.9,y:5.25,w:4.0,h:0,line:{color:C.ink,width:0.75}});
 s.addText('ศูนย์กลางเทคและสตาร์ทอัพ\nที่ใหญ่ที่สุดในอาเซียน',{x:0.9,y:5.4,w:4.2,h:0.8,fontFace:'Sarabun',fontSize:16,color:C.grey,margin:0,valign:'top'});
 s.addText(CR,{x:5.2,y:5.8,w:7.2,h:0.25,fontFace:'Sarabun',fontSize:10,color:C.grey,margin:0});
 s.addShape('line',{x:0.9,y:6.55,w:11.5,h:0,line:{color:C.line,width:0.75}});
 s.addText('ONE ROOF, ALL POSSIBILITIES   ·   101 ถนนสุขุมวิท กรุงเทพฯ',{x:0.9,y:6.7,w:11.5,h:0.3,fontFace:'Sarabun',fontSize:12,color:C.ink,margin:0});
 s=p.addSlide(); s.background={color:C.paper};
 s.addShape('rect',{x:0.9,y:0.7,w:0.25,h:0.25,fill:{color:C.red},line:{color:C.red}});
 s.addText('ทำงาน ใช้ชีวิต เรียนรู้ ออกกำลังกาย\nครบในพื้นที่ 230,000 ตร.ม.',{x:0.9,y:1.15,w:7.6,h:1.3,fontFace:'Trirong',fontSize:36,color:C.ink,margin:0,valign:'top'});
 nums.forEach((n,i)=>{const y=2.75+i*0.95;
  s.addShape('line',{x:0.9,y,w:7.2,h:0,line:{color:C.line,width:0.75}});
  s.addText(n[0],{x:0.9,y:y+0.08,w:3.4,h:0.8,fontFace:'Trirong Light',fontSize:44,color:C.ink,margin:0});
  s.addText(n[1],{x:4.4,y:y+0.08,w:3.7,h:0.8,fontFace:'Sarabun',fontSize:17,color:C.grey,margin:0,valign:'middle'});});
 s.addShape('line',{x:0.9,y:6.55,w:7.2,h:0,line:{color:C.line,width:0.75}});
 s.addImage({path:dataC,x:8.6,y:0.7,w:3.9,h:3.9*4.6/5.0});
 s.addText(SRC+' · '+CR,{x:0.9,y:6.7,w:11.5,h:0.3,fontFace:'Sarabun',fontSize:10,color:C.grey,margin:0});
 await p.writeFile({fileName:'mock.pptx'}); console.log('built');
})();
