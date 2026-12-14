// Side-by-side board: professional reference crop (left) vs our slide (right)
// Usage: node compare.js <ourSlidesDir> <out.png> <pairs.json>
// pairs.json = [{ "label": "Cover", "ref": "path/to/reference.jpg", "crop": [x, y, w, h] (optional, pixels), "slide": "01" }, ...]
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
(async () => {
  const [dir, out, pairsFile] = process.argv.slice(2);
  if (!dir || !out || !pairsFile) { console.error('usage: node compare.js <ourSlidesDir> <out.png> <pairs.json>'); process.exit(1); }
  const pairs = JSON.parse(fs.readFileSync(pairsFile, 'utf8'));
  const W = 640, H = 360, G = 10, L = 30;
  const comps = [];
  for (let i = 0; i < pairs.length; i++) {
    const { ref, crop, slide } = pairs[i];
    const top = L + i * (H + G);
    let r = sharp(ref); if (crop) r = r.extract({ left: crop[0], top: crop[1], width: crop[2], height: crop[3] });
    comps.push({ input: await r.resize(W, H, { fit: 'fill' }).toBuffer(), left: 0, top });
    comps.push({ input: await sharp(path.join(dir, `slide-${String(slide).padStart(2, '0')}.png`)).resize(W, H).toBuffer(), left: W + G, top });
  }
  const head = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${2 * W + G}" height="${L}"><rect width="100%" height="100%" fill="#222"/><text x="10" y="21" font-family="Arial" font-size="16" fill="#fff">PROFESSIONAL REFERENCE</text><text x="${W + G + 10}" y="21" font-family="Arial" font-size="16" fill="#19C37D">OUR SLIDE</text></svg>`);
  comps.push({ input: head, left: 0, top: 0 });
  await sharp({ create: { width: 2 * W + G, height: L + pairs.length * (H + G), channels: 3, background: '#555' } }).composite(comps).png().toFile(out);
  console.log(out);
})();
