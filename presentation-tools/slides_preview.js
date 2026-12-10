// Usage: NODE_PATH=<global node_modules> node slides_preview.js <projectDir> <outDir> [--blobmap map.json] [--only id1,id2]
// Renders a Claude-Slides deck folder (project/deck.json + deck.css + slides/*.html) to 1920x1080 PNGs with Chromium BEFORE publishing.
// blobmap.json maps "/_blob/<id>" or any src -> local file path so images show. Approximates Slides (x-shape/x-icon simplified, no motion).
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const a = process.argv.slice(2), dir = a[0], out = a[1], opt = k => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : null; };
const map = opt('blobmap') ? JSON.parse(fs.readFileSync(opt('blobmap'))) : {}, only = opt('only') ? opt('only').split(',') : null;
const idx = JSON.parse(fs.readFileSync(path.join(dir, 'project/deck.json'))); const css = fs.existsSync(path.join(dir, 'project/deck.css')) ? fs.readFileSync(path.join(dir, 'project/deck.css'), 'utf8') : '';
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  let n = 0;
  for (const id of idx.order) { if (only && !only.includes(id)) continue;
    let h = fs.readFileSync(path.join(dir, 'project/slides', id + '.html'), 'utf8');
    for (const [k, v] of Object.entries(map)) h = h.split(k).join('file://' + path.resolve(v));
    const page = `<html><head><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0}*{animation-duration:0.001s!important;animation-delay:0s!important}section{width:1920px;height:1080px;position:relative;overflow:hidden}aside{display:none}x-shape{display:block}x-shape[kind=ellipse]{border-radius:50%}x-shape[kind=rounded]{border-radius:24px}${css}</style></head><body>${h}</body></html>`;
    const tmp = path.resolve(out, '_tmp_' + id + '.html'); fs.writeFileSync(tmp, page); await pg.goto('file://' + tmp, { waitUntil: 'load' }); await pg.waitForTimeout(200); fs.unlinkSync(tmp);
    const f = path.join(out, `slide-${String(++n).padStart(2, '0')}-${id}.png`); await pg.screenshot({ path: f }); console.log(f); }
  await b.close();
})();
