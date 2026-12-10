// Structural check: every XML/rels part parses, slide count, theme colors/fonts applied.
let JSZip; try { JSZip = require('jszip'); } catch (e) { JSZip = require(require.resolve('jszip', { paths: [require.resolve('pptxgenjs')] })); }
const { DOMParser } = require('@xmldom/xmldom');
const fs = require('fs');
(async () => {
  const z = await JSZip.loadAsync(fs.readFileSync(process.argv[2]));
  let n = 0, bad = 0; const errs = [];
  for (const name of Object.keys(z.files)) {
    if (!/\.(xml|rels)$/.test(name)) continue; n++;
    const t = await z.file(name).async('string');
    new DOMParser({ onError: (l, m) => { if (l !== 'warning') { bad++; errs.push(name + ': ' + m); } } }).parseFromString(t, 'text/xml');
  }
  const slides = Object.keys(z.files).filter(f => /^ppt\/slides\/slide\d+\.xml$/.test(f)).length;
  const theme = await z.file('ppt/theme/theme1.xml').async('string');
  console.log({ xmlParts: n, parseErrors: bad, slides, themeFont: theme.includes('Leelawadee UI'), themeVolt: theme.includes('19C37D') });
  errs.slice(0, 5).forEach(e => console.log(e));
})();
