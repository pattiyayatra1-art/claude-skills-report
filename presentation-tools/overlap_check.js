// Usage: node overlap_check.js <projectDir> [--blobmap map.json]  — flags text boxes that intersect or leave the 1920x1080 canvas
const fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const dir=process.argv[2];const idx=JSON.parse(fs.readFileSync(path.join(dir,'project/deck.json')));const css=fs.readFileSync(path.join(dir,'project/deck.css'),'utf8');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1920,height:1080}});let bad=0;
for(const id of idx.order){const h=fs.readFileSync(path.join(dir,'project/slides',id+'.html'),'utf8');
 const tmp=path.resolve(dir,'_c.html');fs.writeFileSync(tmp,`<html><head><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0}section{width:1920px;height:1080px;position:relative;overflow:hidden}aside{display:none}*{animation:none!important}${css}</style></head><body>${h}</body></html>`);
 await pg.goto('file://'+tmp);await pg.waitForTimeout(250);fs.unlinkSync(tmp);
 const r=await pg.evaluate(()=>{const out=[],boxes=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while(n=w.nextNode()){if(!n.textContent.trim())continue;const rg=document.createRange();rg.selectNodeContents(n);for(const q of rg.getClientRects()){if(q.width<2)continue;boxes.push({t:n.textContent.trim().slice(0,22),l:q.left,t0:q.top,r:q.right,b:q.bottom,el:n.parentElement});}}
  // merge client rects per text node is skipped: compare line boxes of different text nodes
  for(let i=0;i<boxes.length;i++){const a=boxes[i];if(a.l<0||a.t0<0||a.r>1920||a.b>1080)out.push('OUT '+a.t);
   for(let j=i+1;j<boxes.length;j++){const c=boxes[j];if(a.el===c.el)continue;const ix=Math.min(a.r,c.r)-Math.max(a.l,c.l),iy=Math.min(a.b,c.b)-Math.max(a.t0,c.t0);
    if(ix>6&&iy>10){const sm=Math.min((a.b-a.t0),(c.b-c.t0));if(iy>sm*0.5)out.push(`OVERLAP "${a.t}" x "${c.t}" (${Math.round(ix)}x${Math.round(iy)})`);}}}
  return out;});
 console.log(id.padEnd(9),r.length?r.join('\n          '):'ok');bad+=r.length;}
await b.close();process.exit(bad?1:0);})();
