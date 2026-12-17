// พื้นเรียบ + เกรนฟิล์มบาง (แทนเส้นตาราง/อนุภาค/แสงฟุ้ง — ข้อ 2.1)
// CLI: node grain_bg.js 161412 out.jpg [amp=4] [W=1920] [H=1080]   ·   module: require('./grain_bg').grain(hex, {amp,W,H}) -> PNG buffer
const sharp = require('sharp');
async function grain(hex, { amp = 4, W = 1920, H = 1080, seed = 11 } = {}) {
  const [r, g, b] = [0, 2, 4].map(i => parseInt(hex.replace('#', '').substr(i, 2), 16)), buf = Buffer.alloc(W * H * 3), span = 2 * amp + 1;
  const cl = v => Math.max(0, Math.min(255, v));
  for (let i = 0; i < W * H; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; const n = ((seed >> 16) % span) - amp; buf[i * 3] = cl(r + n); buf[i * 3 + 1] = cl(g + n); buf[i * 3 + 2] = cl(b + n); }
  return sharp(buf, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer();
}
module.exports = { grain };
if (require.main === module) {
  const [hex, out, amp, W, H] = process.argv.slice(2);
  if (!hex || !out) { console.error('usage: node grain_bg.js <hex> <out.jpg|png> [amp] [W] [H]'); process.exit(1); }
  grain(hex, { amp: +amp || 4, W: +W || 1920, H: +H || 1080 }).then(b => sharp(b).toFile(out)).then(() => console.log('ok', out));
}
