// Usage: node gen_art.js <kind> <out.png> [--w 1600 --h 900 --color #hex --bg #hex|none --n 43 --seed 1]
// kinds: waffle (10x10 dots, n filled)  ring (n% ring)  flow (parallel flowing lines, e.g. running track / data stream)
//        contour (topographic lines)  dots (dot grid)  Transparent PNG unless --bg given. Native text/numbers go in the slide, never in the art.
const sharp = require('sharp'); const a = process.argv.slice(2); const [kind, out] = a;
const o = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const W = +o('w', 1600), H = +o('h', 900), c = o('color', '#2BC48A'), bg = o('bg', 'none'), n = +o('n', 43); let seed = +o('seed', 1);
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let body = '';
if (kind === 'waffle') { const s = Math.min(W, H) / 10; for (let i = 0; i < 100; i++) { const x = (i % 10) * s + s / 2, y = Math.floor(i / 10) * s + s / 2; body += `<circle cx="${x + (W - 10 * s) / 2}" cy="${y + (H - 10 * s) / 2}" r="${s * 0.36}" fill="${c}" opacity="${i < n ? 1 : 0.18}"/>`; } }
else if (kind === 'ring') { const r = Math.min(W, H) * 0.38, cx = W / 2, cy = H / 2, L = 2 * Math.PI * r; body = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${c}" stroke-opacity=".18" stroke-width="${r * 0.22}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${c}" stroke-width="${r * 0.22}" stroke-linecap="round" stroke-dasharray="${L * n / 100} ${L}" transform="rotate(-90 ${cx} ${cy})"/>`; }
else if (kind === 'flow') { const k = +o('lines', 9); for (let i = 0; i < k; i++) { const y = H * (0.2 + 0.6 * i / (k - 1)), amp = H * 0.12, ph = i * 0.35; let d = `M0 ${y}`; for (let x = 0; x <= W; x += 20) d += ` L${x} ${y + Math.sin(x / W * Math.PI * 2 + ph) * amp * (1 - Math.abs(i - k / 2) / k)}`; body += `<path d="${d}" fill="none" stroke="${c}" stroke-width="${i === Math.floor(k / 2) ? 7 : 2.2}" opacity="${i === Math.floor(k / 2) ? 1 : 0.35}"/>`; } }
else if (kind === 'contour') { const k = +o('lines', 14); for (let i = 0; i < k; i++) { const cx = W * 0.55, cy = H * 0.5, base = 40 + i * (Math.max(W, H) / k) * 0.55, ph = rnd() * 6; let d = ''; for (let t = 0; t <= 360; t += 4) { const r = base * (1 + 0.16 * Math.sin(t * Math.PI / 180 * 3 + ph) + 0.08 * Math.sin(t * Math.PI / 180 * 5 + ph * 2)); const x = cx + r * 1.35 * Math.cos(t * Math.PI / 180), y = cy + r * 0.8 * Math.sin(t * Math.PI / 180); d += (t ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); } body += `<path d="${d}Z" fill="none" stroke="${c}" stroke-width="1.6" opacity="${0.18 + 0.5 * (1 - i / k)}"/>`; } }
else if (kind === 'dots') { const g = +o('gap', 48); for (let y = g / 2; y < H; y += g) for (let x = g / 2; x < W; x += g) body += `<circle cx="${x}" cy="${y}" r="3" fill="${c}" opacity=".35"/>`; }
else { console.error('unknown kind'); process.exit(1); }
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${bg !== 'none' ? `<rect width="100%" height="100%" fill="${bg}"/>` : ''}${body}</svg>`;
sharp(Buffer.from(svg)).png().toFile(out).then(() => console.log(out, kind));
