const sharp=require('sharp'),fs=require('fs');
const dir=process.argv[2],out=process.argv[3],cols=+process.argv[4]||3;
const f=fs.readdirSync(dir).filter(x=>/^s-\d+\.png$/.test(x)).sort();
(async()=>{const m=await sharp(dir+'/'+f[0]).metadata();const w=m.width,h=m.height;const rows=Math.ceil(f.length/cols);
const comp=[];for(let i=0;i<f.length;i++)comp.push({input:dir+'/'+f[i],left:(i%cols)*(w+8),top:Math.floor(i/cols)*(h+8)});
await sharp({create:{width:cols*(w+8),height:rows*(h+8),channels:3,background:'#888'}}).composite(comp).png().toFile(out);console.log(w,h)})();
