// Inspect a pptx: per slide count pictures/shapes/text, slide size, fonts, colors, media sizes
let JSZip; try { JSZip = require('jszip'); } catch (e) { JSZip = require(require.resolve('jszip', { paths: [require.resolve('pptxgenjs')] })); }
const fs = require('fs');
(async () => {
  const z = await JSZip.loadAsync(fs.readFileSync(process.argv[2]));
  const pres = await z.file('ppt/presentation.xml').async('string');
  const sz = pres.match(/<p:sldSz cx="(\d+)" cy="(\d+)"/);
  console.log('slide size in:', (sz[1] / 914400).toFixed(2), 'x', (sz[2] / 914400).toFixed(2));
  const slides = Object.keys(z.files).filter(f => /^ppt\/slides\/slide\d+\.xml$/.test(f)).sort((a, b) => +a.match(/(\d+)/)[1] - +b.match(/(\d+)/)[1]);
  const fonts = {}, colors = {};
  for (const f of slides) {
    const x = await z.file(f).async('string');
    const pics = (x.match(/<p:pic>/g) || []).length, sps = (x.match(/<p:sp>/g) || []).length;
    const texts = [...x.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map(m => m[1]).join(' | ');
    (x.match(/typeface="([^"]+)"/g) || []).forEach(t => fonts[t] = (fonts[t] || 0) + 1);
    (x.match(/srgbClr val="([0-9A-Fa-f]{6})"/g) || []).forEach(t => colors[t] = (colors[t] || 0) + 1);
    const anim = /<p:timing>/.test(x), trans = (x.match(/<p:transition[^>]*>|<p\d*:\w+ /g) || []).length;
    console.log(`\n${f}: pics=${pics} shapes=${sps} timing=${anim} transitionTags=${/transition/.test(x)}\n  text: ${texts.slice(0, 300)}`);
  }
  console.log('\nfonts:', fonts); console.log('colors:', Object.entries(colors).sort((a, b) => b[1] - a[1]).slice(0, 15));
  const media = Object.keys(z.files).filter(f => f.startsWith('ppt/media/'));
  for (const m of media) console.log(m, (z.files[m]._data ? z.files[m]._data.uncompressedSize : '?'));
})();
