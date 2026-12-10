// Build progressive-reveal variants of a deck so element groups can be cut out as transparent layers.
// Variant k shows, on every slide, only the first k animation groups (groups come from animate.js PLANS).
// Usage: node layers.js deck.pptx outDir   -> writes outDir/var_00.pptx ... var_KK.pptx + groups.json
let JSZip; try { JSZip = require('jszip'); } catch (e) { JSZip = require(require.resolve('jszip', { paths: [require.resolve('pptxgenjs')] })); }
const fs = require('fs'), path = require('path');
const { planFor } = require('./animate.js');

function shapesOf(x) {
  return [...x.matchAll(/<p:(sp|pic|graphicFrame)>[\s\S]*?<\/p:\1>/g)].map(m => {
    const c = m[0].match(/<p:cNvPr id="(\d+)" name="([^"]*)"/);
    return { kind: m[1], id: c ? c[1] : null, name: c ? c[2] : '', start: m.index, end: m.index + m[0].length };
  }).filter(s => s.id);
}
function groupsOf(n, shapes) {
  const used = new Set(), groups = [];
  for (const [re, fx, at, stag] of planFor(n, shapes)) {
    const hit = shapes.filter(s => re.test(s.name) && !used.has(s.id));
    hit.forEach(s => used.add(s.id));
    if (!hit.length) continue;
    if (stag > 0) hit.forEach((s, k) => groups.push({ ids: [s.id], names: [s.name], fx, at: at + k * stag }));
    else groups.push({ ids: hit.map(s => s.id), names: hit.map(s => s.name), fx, at });
  }
  return groups;
}
function hide(x, ids) {
  const set = new Set(ids); let out = '', last = 0;
  for (const s of shapesOf(x)) {
    if (!set.has(s.id)) continue;
    let seg = x.slice(s.start, s.end)
      .replace(/<p:cNvPr id="(\d+)" name="([^"]*)"/, '<p:cNvPr id="$1" name="$2" hidden="1"')
      .replace(/<a:t>[^<]*<\/a:t>/g, '<a:t></a:t>');
    out += x.slice(last, s.start) + seg; last = s.end;
  }
  return out + x.slice(last);
}

(async () => {
  const [inF, outDir] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const buf = fs.readFileSync(inF);
  const z0 = await JSZip.loadAsync(buf);
  const slides = [];
  for (let n = 1; z0.file(`ppt/slides/slide${n}.xml`); n++) {
    const x = await z0.file(`ppt/slides/slide${n}.xml`).async('string');
    slides.push({ n, x, groups: groupsOf(n, shapesOf(x)) });
  }
  const K = Math.max(...slides.map(s => s.groups.length));
  for (let k = 0; k <= K; k++) {
    const z = await JSZip.loadAsync(buf);
    for (const s of slides) {
      const hiddenIds = s.groups.slice(k).flatMap(g => g.ids);
      let x = s.x.replace(/<p:timing>[\s\S]*?<\/p:timing>/, '');
      z.file(`ppt/slides/slide${s.n}.xml`, hide(x, hiddenIds));
    }
    fs.writeFileSync(path.join(outDir, `var_${String(k).padStart(2, '0')}.pptx`), await z.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  }
  fs.writeFileSync(path.join(outDir, 'groups.json'), JSON.stringify(slides.map(s => ({ n: s.n, groups: s.groups })), null, 1));
  console.log('variants:', K + 1, 'groups per slide:', slides.map(s => s.groups.length).join(','));
})().catch(e => { console.error(e); process.exit(1); });

