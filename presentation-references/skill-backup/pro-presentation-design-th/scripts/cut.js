// Cut each animation group out of the progressive renders as a transparent WebP + write deck.json.
// Usage: node cut.js layersDir webDir
const sharp = require('sharp'), fs = require('fs'), path = require('path');
(async () => {
  const [L, WEB] = process.argv.slice(2);
  const meta = JSON.parse(fs.readFileSync(path.join(L, 'groups.json'), 'utf8'));
  const deck = [];
  const png = (k, n) => path.join(L, `out_var_${String(k).padStart(2, '0')}`, `slide-${String(n).padStart(2, '0')}.png`);
  for (const s of meta) {
    const id = String(s.n).padStart(2, '0'), dir = path.join(WEB, 'slides', 's' + id);
    fs.mkdirSync(dir, { recursive: true });
    await sharp(png(0, s.n)).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(dir, 'base.jpg'));
    const els = [];
    let prev = await sharp(png(0, s.n)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let g = 0; g < s.groups.length; g++) {
      const cur = await sharp(png(g + 1, s.n)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const { width: W, height: H } = cur.info, a = prev.data, b = cur.data;
      const rgba = Buffer.alloc(W * H * 4);
      let x0 = W, y0 = H, x1 = -1, y1 = -1, cnt = 0;
      for (let p = 0, q = 0; p < W * H; p++, q += 3) {
        const d = Math.max(Math.abs(a[q] - b[q]), Math.abs(a[q + 1] - b[q + 1]), Math.abs(a[q + 2] - b[q + 2]));
        const al = Math.max(0, Math.min(255, (d - 4) * 10));
        rgba[p * 4] = b[q]; rgba[p * 4 + 1] = b[q + 1]; rgba[p * 4 + 2] = b[q + 2]; rgba[p * 4 + 3] = al;
        if (al > 40) { cnt++; const x = p % W, y = (p / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      if (cnt < 20) { console.log(`S${s.n} g${g} (${s.groups[g].names[0]}): no visible change, skipped`); prev = cur; continue; }
      x0 = Math.max(0, x0 - 3); y0 = Math.max(0, y0 - 3); x1 = Math.min(W - 1, x1 + 3); y1 = Math.min(H - 1, y1 + 3);
      const w = x1 - x0 + 1, h = y1 - y0 + 1, file = `e${String(g).padStart(2, '0')}.webp`;
      await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).extract({ left: x0, top: y0, width: w, height: h })
        .webp({ quality: 86, alphaQuality: 90 }).toFile(path.join(dir, file));
      els.push({ src: `slides/s${id}/${file}`, x: +(x0 / W * 100).toFixed(3), y: +(y0 / H * 100).toFixed(3), w: +(w / W * 100).toFixed(3), h: +(h / H * 100).toFixed(3), fx: s.groups[g].fx, at: s.groups[g].at });
      prev = cur;
    }
    deck.push({ n: s.n, base: `slides/s${id}/base.jpg`, els });
    console.log(`S${s.n}: ${els.length} layers`);
  }
  fs.writeFileSync(path.join(WEB, 'deck.json'), JSON.stringify(deck));
  let total = 0; const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : (total += fs.statSync(p).size); });
  walk(path.join(WEB, 'slides')); console.log('web assets MB', (total / 1048576).toFixed(2));
})().catch(e => { console.error(e); process.exit(1); });
