const JSZip=require('jszip'),sharp=require('sharp'),fs=require('fs');
(async()=>{const [src,out]=process.argv.slice(2);const z=await JSZip.loadAsync(fs.readFileSync(src));
for(const n of Object.keys(z.files)){ if(!/^ppt\/media\/.+\.(png|jpe?g)$/i.test(n))continue;
 const buf=await z.file(n).async('nodebuffer'); const isPng=/png$/i.test(n);
 let p=sharp(buf).resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true});
 const o=isPng?await p.png({palette:true,quality:80,compressionLevel:9}).toBuffer():await p.jpeg({quality:72}).toBuffer();
 if(o.length<buf.length)z.file(n,o);}
fs.writeFileSync(out,await z.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:9}}));})();
