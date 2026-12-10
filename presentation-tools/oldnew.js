// Usage: node oldnew.js <oldDir> <newDir> <out.jpg> [cols=2]   Pairs files by sorted order; board = OLD | NEW per row (re-theme check).
const sharp = require('sharp'), fs = require('fs'), path = require('path');
const [o, n, out, cols = 2] = process.argv.slice(2);
const ls = d => fs.readdirSync(d).filter(f => /\.(png|jpe?g)$/i.test(f)).sort().map(f => path.join(d, f));
(async () => {
  const A = ls(o), B = ls(n), N = Math.min(A.length, B.length), w = 760, h = 428, g = 10, lab = 26, rows = N;
  const comps = [];
  for (let i = 0; i < N; i++) for (const [j, p, t] of [[0, A[i], 'OLD'], [1, B[i], 'NEW']]) {
    const x = g + j * (w + g), y = g + i * (h + lab + g);
    comps.push({ input: await sharp(p).resize(w, h, { fit: 'contain', background: '#222' }).png().toBuffer(), left: x, top: y + lab });
    comps.push({ input: Buffer.from(`<svg width="${w}" height="${lab}"><text x="4" y="19" font-size="18" fill="#fff" font-family="sans-serif">${t} ${i + 1}</text></svg>`), left: x, top: y });
  }
  await sharp({ create: { width: 2 * w + 3 * g, height: rows * (h + lab + g) + g, channels: 3, background: '#333' } }).composite(comps).jpeg({ quality: 85 }).toFile(out); console.log(out, N + ' pairs');
})();
