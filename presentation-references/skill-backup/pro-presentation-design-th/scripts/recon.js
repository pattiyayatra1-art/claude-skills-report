// Verify the web layers rebuild the original slides: base + every cut-out == fully revealed render.
// Usage: node recon.js <webDir> <layersDir>      (webDir has deck.json; layersDir has out_var_XX/ renders)
const sharp = require('sharp'), fs = require('fs'), path = require('path');
(async () => {
  const [WEB, L] = process.argv.slice(2);
  if (!WEB || !L) { console.error('usage: node recon.js <webDir> <layersDir>'); process.exit(1); }
  const deck = JSON.parse(fs.readFileSync(path.join(WEB, 'deck.json'), 'utf8'));
  const last = fs.readdirSync(L).filter(d => /^out_var_\d+$/.test(d)).sort().pop();
  for (const s of deck) {
    const base = path.join(WEB, s.base), meta = await sharp(base).metadata();
    const comps = s.els.map(e => ({ input: path.join(WEB, e.src), left: Math.round(e.x / 100 * meta.width), top: Math.round(e.y / 100 * meta.height) }));
    const rec = await sharp(base).composite(comps).removeAlpha().raw().toBuffer();
    const full = await sharp(path.join(L, last, `slide-${String(s.n).padStart(2, '0')}.png`)).resize(meta.width, meta.height).removeAlpha().raw().toBuffer();
    let d = 0, bad = 0; for (let i = 0; i < rec.length; i++) { const v = Math.abs(rec[i] - full[i]); d += v; if (v > 40) bad++; }
    console.log(`S${s.n}: layers=${s.els.length} meanDiff=${(d / rec.length).toFixed(2)} px>40=${(bad / rec.length * 100).toFixed(2)}%  ${d / rec.length < 4 ? 'OK' : 'CHECK'}`);
  }
})();
