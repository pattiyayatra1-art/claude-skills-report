// Usage: node grade.js <inDir|file> <outDir> [--tone #hex] [--strength 0.25] [--sat 0.9] [--contrast 1.06] [--width 1920] [--bright 1.14] [--mono]
// Unify a photo set into ONE look: auto-levels -> tone wash (soft-light) -> saturation/contrast -> resize. Output JPEG q88.
const sharp = require('sharp'), fs = require('fs'), path = require('path');
const a = process.argv.slice(2), val = new Set(['--tone', '--strength', '--sat', '--contrast', '--width', '--bright']);
const opt = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const pos = a.filter((x, i) => !x.startsWith('--') && !val.has(a[i - 1])); const [inP, outDir] = pos;
const tone = opt('tone', null), strength = +opt('strength', 0.36), sat = +opt('sat', 0.92), con = +opt('contrast', 1.06), W = +opt('width', 1920), mono = a.includes('--mono'), bright = +opt('bright', 1.14);
fs.mkdirSync(outDir, { recursive: true });
const files = fs.statSync(inP).isDirectory() ? fs.readdirSync(inP).filter(f => /\.(jpe?g|png|webp)$/i.test(f)).map(f => path.join(inP, f)) : [inP];
(async () => {
  for (const f of files) {
    const m = await sharp(f).metadata(); const w = Math.min(W, m.width), h = Math.round(m.height * w / m.width);
    let s = sharp(f).flatten({ background: '#ffffff' }).resize(w).normalise({ lower: 1, upper: 99 }).modulate({ saturation: mono ? 0 : sat }).linear(con, -(128 * con - 128));
    let buf = await s.jpeg({ quality: 95 }).toBuffer();
    if (tone) {
      const wash = await sharp({ create: { width: w, height: h, channels: 3, background: tone } }).png().toBuffer();
      const base = await sharp(buf).composite([{ input: await sharp(wash).ensureAlpha(strength).toBuffer(), blend: 'overlay' }]).modulate({ brightness: bright }).jpeg({ quality: 95 }).toBuffer();
      buf = base;
    }
    const out = path.join(outDir, path.basename(f).replace(/\.\w+$/, '.jpg'));
    await sharp(buf).jpeg({ quality: 88 }).toFile(out); console.log(out, w + 'x' + h);
  }
})();
