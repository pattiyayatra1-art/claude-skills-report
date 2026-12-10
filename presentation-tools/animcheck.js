let JSZip; try { JSZip = require('jszip'); } catch (e) { JSZip = require(require.resolve('jszip', { paths: [require.resolve('pptxgenjs')] })); }
const fs = require('fs');
(async () => {
  const z = await JSZip.loadAsync(fs.readFileSync(process.argv[2]));
  // Usage: node animcheck.js deck_anim.pptx  — checks every slide (any count)
  for (let n = 1; z.file(`ppt/slides/slide${n}.xml`); n++) {
    const x = await z.file(`ppt/slides/slide${n}.xml`).async('string');
    const ids = [...x.matchAll(/<p:cNvPr id="(\d+)"/g)].map(m => m[1]); const dupShape = ids.length - new Set(ids).size;
    const ct = [...x.matchAll(/<p:cTn id="(\d+)"/g)].map(m => m[1]); const dupCtn = ct.length - new Set(ct).size;
    const spids = [...x.matchAll(/spid="(\d+)"/g)].map(m => m[1]); const missing = spids.filter(s => !ids.includes(s)).length;
    const order = ['<p:cSld', '</p:clrMapOvr>', '<p:transition', '<p:timing>'].map(t => x.indexOf(t));
    console.log(`S${n} dupShapeIds=${dupShape} dupCTnIds=${dupCtn} spidMissing=${missing} orderOK=${order.every((v, i, a) => v >= 0 && (i == 0 || v > a[i - 1]))}`);
  }
})();
