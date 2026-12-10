const sharp=require('sharp'),fs=require('fs');
const d=process.argv[2],out=process.argv[3];const fl=fs.readdirSync(d).filter(f=>f.endsWith('.png')).sort();
(async()=>{const W=960,H=540,c=[];for(let i=0;i<fl.length;i++){c.push({input:await sharp(d+'/'+fl[i]).resize(W,H).toBuffer(),left:(i%2)*(W+10),top:Math.floor(i/2)*(H+10)});}
await sharp({create:{width:W*2+10,height:Math.ceil(fl.length/2)*(H+10),channels:3,background:'#444'}}).composite(c).jpeg({quality:88}).toFile(out);})();
