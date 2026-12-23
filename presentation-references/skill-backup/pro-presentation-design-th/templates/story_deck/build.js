// spec.js -> pptx with editable text, native charts, a title placeholder and notes on every slide. node build.js raw.pptx
const P=require('pptxgenjs'),{S}=require('./spec'),{C,D,B}=require('./theme'),p=new P(),IM=__dirname+'/img/';p.layout='LAYOUT_WIDE';p.theme={headFontFace:D,bodyFontFace:B};p.title=String(S[0].items.find(e=>e.title).t).replace(/\n/g,' ');p.author=S[0].items.find(e=>e.name==='Presenter').t;
const norm=e=>typeof e.t==='string'?e.t.split('\n').map(t=>[t,e.col]):e.t;
// run: [text, colour, bold, same line, size, font]
const runs=e=>{const a=norm(e),multi=a.some((q,i)=>i&&!q[3]);return a.map((q,i)=>({text:q[0],options:{fontFace:q[5]||e.f,fontSize:q[4]||e.fs,color:q[1],bold:q[2]===undefined?!!e.b:!!q[2],softBreakBefore:i>0&&!q[3],...(multi&&e.ls?{lineSpacing:Math.round(e.fs*e.ls)}:{})}}))};
S.forEach((d,n)=>{const ti=d.items.find(e=>e.title);p.defineSlideMaster({title:'M'+n,background:{color:d.bg},objects:[{placeholder:{options:{name:'title',type:'title',fontFace:D,margin:0,align:'left',valign:ti.va||'top',x:ti.x,y:ti.y,w:ti.w,h:ti.h,fontSize:ti.fs,color:ti.col},text:''}}]});
 const s=p.addSlide({masterName:'M'+n}),O=(e,o)=>Object.assign({x:e.x,y:e.y,w:e.w,h:e.h,objectName:e.name},o),no={type:'none'};
 for(const e of d.items){
  if(e.title)s.addText(runs(e),{placeholder:'title'});
  else if(e.k==='t')s.addText(runs(e),O(e,{fontFace:e.f,margin:0,color:e.col,bold:!!e.b,valign:e.va||'top',align:e.al||'left',isTextBox:true,fontSize:e.fs,wrap:!e.nowrap}));
  else if(e.k==='r')s.addShape('rect',O(e,{fill:{color:e.col},line:no}));
  else if(e.k==='o')s.addShape('ellipse',O(e,{fill:e.nofill?no:{color:e.col},line:e.line?{color:e.line,width:e.lw||2}:no}));
  else if(e.k==='l'||e.k==='a')s.addShape('line',O(e,{line:{color:e.col,width:e.wt,...(e.k==='a'?{endArrowType:'arrow'}:{})}}));
  else if(e.k==='i')s.addImage(O(e,{path:IM+e.f,altText:e.alt}));
  else if(e.k==='c')s.addChart(p.charts.BAR,[{name:e.name.split(' ')[0],labels:e.labels,values:e.v}],O(e,{barDir:'col',barGapWidthPct:28,chartColors:e.v.map((_,i)=>i===e.v.length-1?e.col:'5A7178'),catAxisLabelFontFace:B,catAxisLabelFontSize:16,catAxisLabelColor:C.ws,catAxisLineColor:C.dl,catGridLine:{style:'none'},valAxisHidden:true,valAxisMinVal:0,valAxisMaxVal:e.mx,valGridLine:{style:'none'},valAxisLineShow:false,showLegend:false,showValue:true,dataLabelPosition:'outEnd',dataLabelFontFace:B,dataLabelFontSize:16,dataLabelFontBold:true,dataLabelColor:C.w,dataLabelFormatCode:e.dp?'#,##0.0':'#,##0',altText:e.alt}));
 }s.addNotes(d.notes)});
p.writeFile({fileName:process.argv[2]});
