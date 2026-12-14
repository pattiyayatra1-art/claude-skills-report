const sharp=require('sharp');const fs=require('fs');const path=require('path');
const dir=process.argv[2];const files=fs.readdirSync(dir).filter(f=>/^slide-\d+\.png$/.test(f)).sort();
(async()=>{const W=960,H=540;
for(let s=0;s<files.length;s+=4){const group=files.slice(s,s+4);
const comps=[];for(let i=0;i<group.length;i++){const b=await sharp(path.join(dir,group[i])).resize(W,H).toBuffer();comps.push({input:b,left:(i%2)*(W+8),top:Math.floor(i/2)*(H+8)});}
const out=path.join(dir,`sheet-${s/4+1}.png`);
await sharp({create:{width:W*2+8,height:H*2+8,channels:3,background:'#888'}}).composite(comps).png().toFile(out);console.log(out);}})();
