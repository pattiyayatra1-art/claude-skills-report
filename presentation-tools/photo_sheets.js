// Usage: node photo_sheets.js <dir> <outPrefix> [cols=7] [perSheet=21]   Labeled contact sheets (index + WxH) to LOOK at photos before choosing.
const sharp = require('sharp'), fs = require('fs'), path = require('path');
const [dir, pre, C = 7, PER = 21] = process.argv.slice(2), cols = +C, per = +PER, cw = 250, ch = 190, lab = 22;
(async () => {
  const fl = fs.readdirSync(dir).filter(f => /\.(jpe?g|png|webp)$/i.test(f)).sort(); const info = [];
  for (const f of fl) { try { const m = await sharp(path.join(dir, f)).metadata(); info.push({ f, w: m.width, h: m.height }); } catch (e) { } }
  for (let s = 0; s * per < info.length; s++) {
    const part = info.slice(s * per, (s + 1) * per), rows = Math.ceil(part.length / cols), comps = [];
    for (let i = 0; i < part.length; i++) { const it = part[i], x = (i % cols) * cw, y = Math.floor(i / cols) * (ch + lab);
      comps.push({ input: await sharp(path.join(dir, it.f)).flatten({ background: '#888' }).resize(cw - 6, ch - 4, { fit: 'contain', background: '#222' }).jpeg().toBuffer(), left: x + 3, top: y + 2 });
      comps.push({ input: Buffer.from(`<svg width="${cw}" height="${lab}"><rect width="100%" height="100%" fill="#000"/><text x="4" y="16" font-size="14" fill="#fff" font-family="sans-serif">${s * per + i}  ${it.w}x${it.h}</text></svg>`), left: x, top: y + ch }); }
    await sharp({ create: { width: cols * cw, height: rows * (ch + lab), channels: 3, background: '#000' } }).composite(comps).jpeg({ quality: 80 }).toFile(`${pre}${s + 1}.jpg`); }
  fs.writeFileSync(pre + 'index.json', JSON.stringify(info)); console.log(info.length + ' images');
})();
