let JSZip; try { JSZip = require('jszip'); } catch (e) { JSZip = require(require.resolve('jszip', { paths: [require.resolve('pptxgenjs')] })); }
const fs = require('fs');
(async () => {
  const z = await JSZip.loadAsync(fs.readFileSync(process.argv[2]));
  const x1 = await z.file('ppt/slides/slide1.xml').async('string');
  console.log('TAIL1:', x1.slice(-400));
  for (let n = 1; n <= 12; n++) {
    const x = await z.file(`ppt/slides/slide${n}.xml`).async('string');
    const names = [...x.matchAll(/<p:cNvPr id="(\d+)" name="([^"]*)"/g)].map(m => m[1] + ':' + m[2]);
    console.log(`S${n} (${names.length}):`, names.filter(s => !/Share cell \d+$/.test(s) || /Share cell 1$/.test(s)).join(' | '));
  }
})();
