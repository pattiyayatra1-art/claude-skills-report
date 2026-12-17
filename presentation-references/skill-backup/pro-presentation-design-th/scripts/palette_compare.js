// เทียบพาเลตด้วยการ render เดคจริง (ข้อ 2.1): build ทุกพาเลต -> render -> บอร์ด (แถว = พาเลต, คอลัมน์ = สไลด์)
// usage: node palette_compare.js --pals CHAMPAGNE,GRAPHITE,INK --slides 1,3,4 [--build "node build.js"] [--assets "node theme_assets.js"] [--out palette_board.jpg] [--palettes ./palettes.js]
//   build.js ต้องอ่าน env PAL และรับชื่อไฟล์ผลลัพธ์เป็น argv[2]; --assets (ถ้ามี) รันก่อน build ด้วย env PAL เดียวกัน
//   ต้องมี soffice + pdftoppm (Linux: render_linux.sh) และ NODE_PATH ที่มี sharp
const { execSync } = require('child_process'); const path = require('path'); const fs = require('fs'); const sharp = require('sharp');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const pals = (arg('pals') || '').split(',').filter(Boolean), slides = (arg('slides', '1,2,3')).split(',').map(Number);
const build = arg('build', 'node build.js'), assets = arg('assets'), out = arg('out', 'palette_board.jpg');
if (pals.length < 2) { console.error('ต้องเทียบอย่างน้อย 2 พาเลต (แนะนำ ≥3): --pals A,B,C'); process.exit(1); }
let names = {}; try { const P = require(path.resolve(arg('palettes', './palettes.js'))); for (const k of pals) names[k] = (P[k] && P[k].name) || k; } catch (e) { pals.forEach(k => names[k] = k); }
const RENDER = path.join(__dirname, 'render_linux.sh'), dir = 'palette_cmp'; fs.mkdirSync(dir, { recursive: true });
const run = (cmd, env) => execSync(cmd, { stdio: ['ignore', 'ignore', 'inherit'], env: Object.assign({}, process.env, env) });
(async () => {
  const W = 640, H = 360, G = 12, LW = 300, rows = [];
  for (const p of pals) {
    const pptx = path.join(dir, `t_${p}.pptx`), rdir = path.join(dir, `r_${p}`);
    if (assets) run(assets, { PAL: p });
    run(`${build} ${pptx}`, { PAL: p });
    run(`bash "${RENDER}" "${pptx}" "${rdir}"`, {});
    const pngs = fs.readdirSync(rdir).filter(f => /^s-\d+\.png$/.test(f)).sort((a, b) => +a.match(/\d+/) - +b.match(/\d+/));
    rows.push({ p, imgs: slides.map(n => pngs[n - 1] && path.join(rdir, pngs[n - 1])) });
    console.log('rendered', p, pngs.length, 'slides');
  }
  const comp = [], esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  for (let i = 0; i < rows.length; i++) {
    const y = G + i * (H + G);
    comp.push({ input: Buffer.from(`<svg width="${LW}" height="${H}"><text x="10" y="40" font-family="Noto Sans Thai, Leelawadee UI, sans-serif" font-size="26" font-weight="bold" fill="#fff">${esc(rows[i].p)}</text><text x="10" y="80" font-family="Noto Sans Thai, sans-serif" font-size="17" fill="#ddd">${esc(names[rows[i].p]).slice(0, 40)}</text></svg>`), left: G, top: y });
    for (let j = 0; j < slides.length; j++) if (rows[i].imgs[j]) comp.push({ input: await sharp(rows[i].imgs[j]).resize(W, H).toBuffer(), left: LW + G + j * (W + G), top: y });
  }
  await sharp({ create: { width: LW + G + slides.length * (W + G), height: G + rows.length * (H + G), channels: 3, background: '#6b6b6b' } }).composite(comp).jpeg({ quality: 88 }).toFile(out);
  console.log('board ->', out, '· ดูบอร์ดแล้วถามตัวเอง: "ตัดโลโก้ออก ดูเหมือนเดคที่ AI ทำทั่วไปไหม?"');
})();
