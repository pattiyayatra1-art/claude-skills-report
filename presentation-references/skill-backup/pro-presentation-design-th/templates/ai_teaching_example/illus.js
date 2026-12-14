// Illustration helpers for the "AI in teaching" reference deck (SVG -> PNG via sharp).
// Everything is drawn in a 1333x750 viewBox (13.333" x 7.5" at 100 px/in) unless noted.
const sharp = require('sharp');

const png = async (svg, wpx = 1920, hpx = 1080) =>
  'image/png;base64,' + (await sharp(Buffer.from(svg), { density: 192 }).resize(wpx, hpx).png().toBuffer()).toString('base64');

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// layered neural-network drawing: layers = [3,5,5,3]
function network({ x, y, w, h, layers, seed = 1, color = '#13A8B8', op = 0.5, node = 5, glow = false, lineW = 1.2 }) {
  const r = rng(seed); const cols = layers.length; const pts = [];
  layers.forEach((n, ci) => {
    const cx = x + (cols === 1 ? 0 : (ci * w) / (cols - 1)); const col = [];
    for (let i = 0; i < n; i++) col.push([cx + (r() - 0.5) * 14, y + (n === 1 ? h / 2 : (i * h) / (n - 1)) + (r() - 0.5) * 14]);
    pts.push(col);
  });
  let lines = '', nodes = '';
  for (let c = 0; c < cols - 1; c++) for (const a of pts[c]) for (const b of pts[c + 1]) if (r() < 0.62) lines += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`;
  pts.flat().forEach(p => { nodes += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${node * (0.7 + r() * 0.7)}"/>`; });
  const g = glow ? ' filter="url(#blur3)"' : '';
  return `<g opacity="${op}">` +
    (glow ? `<g stroke="${color}" stroke-width="${lineW * 3}" fill="${color}" opacity=".5" filter="url(#blur3)">${lines}${nodes}</g>` : '') +
    `<g stroke="${color}" stroke-width="${lineW}" fill="none" opacity=".75">${lines}</g><g fill="${color}">${nodes}</g></g>`;
}
const DEFS = `<defs><filter id="blur3" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.2"/></filter><filter id="blur8" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="blur20" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter></defs>`;
const SVG = (inner, w = 1333, h = 750) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${DEFS}${inner}</svg>`;
const glowDot = (cx, cy, r, c, op) => `<radialGradient id="gd${cx}_${cy}"><stop offset="0" stop-color="${c}" stop-opacity="${op}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#gd${cx}_${cy})"/>`;

// ---------- full-slide backgrounds ----------
function bgLight() {
  const r = rng(7); let dots = '';
  return SVG(`
  <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2FBFA"/><stop offset=".55" stop-color="#EAF3F9"/><stop offset="1" stop-color="#FFF6E8"/></linearGradient>
  <rect width="1333" height="750" fill="url(#g)"/>
  ${glowDot(1230, 60, 430, '#13A8B8', 0.26)}${glowDot(40, 720, 400, '#19C37D', 0.2)}${glowDot(700, 790, 330, '#F5A524', 0.16)}${glowDot(120, 160, 260, '#13A8B8', 0.1)}
  <pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.5" fill="#0E2A47" opacity=".16"/></pattern>
  <rect x="965" y="500" width="368" height="250" fill="url(#dots)"/>
  <rect x="0" y="560" width="230" height="190" fill="url(#dots)" opacity=".7"/>
  ${network({ x: 905, y: 150, w: 400, h: 260, layers: [3, 5, 6, 4, 2], seed: 11, color: '#13A8B8', op: 0.2, node: 4.5 })}
  <path d="M0 700 C 260 640 520 740 800 690 S 1150 640 1333 700" stroke="#13A8B8" stroke-width="2" fill="none" opacity=".18"/>
  <path d="M0 718 C 260 658 520 758 800 708 S 1150 658 1333 718" stroke="#19C37D" stroke-width="1.5" fill="none" opacity=".16"/>`);
}
function bgDark() {
  const r = rng(21); let parts = '';
  for (let i = 0; i < 90; i++) parts += `<circle cx="${(r() * 1333).toFixed(0)}" cy="${(r() * 750).toFixed(0)}" r="${(0.6 + r() * 2).toFixed(1)}" fill="${r() < 0.3 ? '#19C37D' : '#9FE3EE'}" opacity="${(0.1 + r() * 0.45).toFixed(2)}"/>`;
  return SVG(`
  <radialGradient id="g" cx=".72" cy=".38" r=".95"><stop offset="0" stop-color="#1D5A84"/><stop offset=".45" stop-color="#0E2A47"/><stop offset="1" stop-color="#06121F"/></radialGradient>
  <rect width="1333" height="750" fill="url(#g)"/>
  ${glowDot(1100, 120, 380, '#13A8B8', 0.3)}${glowDot(160, 690, 340, '#19C37D', 0.18)}
  ${parts}
  ${network({ x: 760, y: 120, w: 520, h: 420, layers: [3, 6, 7, 5, 3], seed: 5, color: '#5ED3E0', op: 0.34, node: 5.5, glow: true })}
  <path d="M0 640 C 300 590 560 700 860 640 S 1200 590 1333 650" stroke="#13A8B8" stroke-width="2.5" fill="none" opacity=".35" filter="url(#blur3)"/>`);
}
// cover/closing glow rings (transparent)
function coverGlow() {
  const ring = (r, c, o, w) => `<circle cx="990" cy="375" r="${r}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`;
  let nodes = ''; const r = rng(9);
  [[990 + 330 * Math.cos(-0.6), 375 + 330 * Math.sin(-0.6)], [990 + 330 * Math.cos(0.9), 375 + 330 * Math.sin(0.9)], [990 + 440 * Math.cos(2.4), 375 + 440 * Math.sin(2.4)], [990 + 440 * Math.cos(-2.2), 375 + 440 * Math.sin(-2.2)], [990 + 250 * Math.cos(3.6), 375 + 250 * Math.sin(3.6)]]
    .forEach(p => { nodes += `<circle cx="${p[0].toFixed(0)}" cy="${p[1].toFixed(0)}" r="9" fill="#19C37D" filter="url(#blur3)"/><circle cx="${p[0].toFixed(0)}" cy="${p[1].toFixed(0)}" r="4.5" fill="#fff"/>`; });
  return SVG(`<g filter="url(#blur8)">${ring(330, '#13A8B8', 0.55, 9)}${ring(440, '#19C37D', 0.35, 7)}</g>${ring(330, '#5ED3E0', 0.9, 2.2)}${ring(440, '#19C37D', 0.7, 1.6)}${ring(250, '#5ED3E0', 0.5, 1.2)}${nodes}`);
}
// diagonal neon edge (x1 top, x2 bottom)
function diagGlow(x1, x2) {
  return SVG(`<line x1="${x1}" y1="0" x2="${x2}" y2="750" stroke="#19C37D" stroke-width="8" opacity=".6" filter="url(#blur8)"/><line x1="${x1}" y1="0" x2="${x2}" y2="750" stroke="#8CF5C8" stroke-width="2.4"/>`);
}
// section-divider art: dark base + big diagonal navy panel on the right, scene on the left
function dividerArt() {
  return SVG(`
  <radialGradient id="g" cx=".25" cy=".4" r=".9"><stop offset="0" stop-color="#1B6E8C"/><stop offset=".5" stop-color="#0E2A47"/><stop offset="1" stop-color="#06121F"/></radialGradient>
  <rect width="1333" height="750" fill="url(#g)"/>
  ${glowDot(260, 300, 380, '#13A8B8', 0.4)}${glowDot(120, 640, 300, '#19C37D', 0.25)}
  ${network({ x: 40, y: 90, w: 520, h: 560, layers: [3, 5, 6, 5, 3], seed: 3, color: '#5ED3E0', op: 0.5, node: 6, glow: true })}
  <polygon points="640,0 1333,0 1333,750 480,750" fill="#0B2038"/>
  <polygon points="640,0 1333,0 1333,750 480,750" fill="url(#tx)" opacity=".6"/>
  <pattern id="tx" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill="#5ED3E0" opacity=".35"/></pattern>
  <line x1="640" y1="0" x2="480" y2="750" stroke="#19C37D" stroke-width="9" opacity=".55" filter="url(#blur8)"/><line x1="640" y1="0" x2="480" y2="750" stroke="#8CF5C8" stroke-width="2.6"/>`);
}

// ---------- scenes (transparent bg) ----------
const cap = (x, y, s, c = '#F5A524') => `<g transform="translate(${x} ${y}) scale(${s})"><polygon points="0,-34 78,0 0,34 -78,0" fill="${c}"/><path d="M-46 14 V52 C-20 74 20 74 46 52 V14 L0 34 Z" fill="${c}" opacity=".78"/><line x1="70" y1="3" x2="70" y2="58" stroke="${c}" stroke-width="5"/><circle cx="70" cy="62" r="7" fill="${c}"/></g>`;
const bulb = (x, y, s, c = '#FFD166') => `<g transform="translate(${x} ${y}) scale(${s})"><g filter="url(#blur8)"><circle cx="0" cy="0" r="46" fill="${c}" opacity=".6"/></g><path d="M0 -40 C 28 -40 40 -20 40 -2 C 40 14 28 22 24 36 H-24 C-28 22 -40 14 -40 -2 C -40 -20 -28 -40 0 -40Z" fill="${c}"/><rect x="-22" y="40" width="44" height="8" rx="3" fill="#E9B949"/><rect x="-16" y="52" width="32" height="8" rx="3" fill="#E9B949"/></g>`;
const bubble = (x, y, w, h, c, o = 1, tail = 'l') => `<g opacity="${o}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2.6}" fill="${c}"/><polygon points="${tail === 'l' ? `${x + 18},${y + h - 2} ${x + 4},${y + h + 16} ${x + 40},${y + h - 2}` : `${x + w - 18},${y + h - 2} ${x + w - 4},${y + h + 16} ${x + w - 40},${y + h - 2}`}" fill="${c}"/></g>`;

function laptopScene() { // 800x750 viewBox
  return SVG(`
  ${glowDot(400, 380, 380, '#13A8B8', 0.38)}
  <g filter="url(#blur20)" opacity=".7"><ellipse cx="400" cy="640" rx="300" ry="26" fill="#000"/></g>
  <path d="M120 600 L680 600 L730 650 L70 650 Z" fill="#C9D6DF"/><rect x="70" y="650" width="660" height="14" rx="7" fill="#9FB1BE"/><rect x="330" y="606" width="140" height="10" rx="5" fill="#9FB1BE"/>
  <rect x="150" y="250" width="500" height="352" rx="20" fill="#16314F" stroke="#C9D6DF" stroke-width="8"/>
  <linearGradient id="scr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0F4C6E"/><stop offset="1" stop-color="#13A8B8"/></linearGradient>
  <rect x="166" y="266" width="468" height="320" rx="10" fill="url(#scr)"/>
  ${bubble(190, 292, 230, 44, '#FFFFFF', 0.92)}<rect x="208" y="308" width="150" height="9" rx="4.5" fill="#9AB4C4"/>
  ${bubble(360, 366, 250, 62, '#19C37D', 1, 'r')}<rect x="380" y="384" width="190" height="9" rx="4.5" fill="#fff" opacity=".9"/><rect x="380" y="402" width="120" height="9" rx="4.5" fill="#fff" opacity=".7"/>
  ${bubble(190, 458, 260, 62, '#FFFFFF', 0.92)}<rect x="208" y="476" width="200" height="9" rx="4.5" fill="#9AB4C4"/><rect x="208" y="494" width="130" height="9" rx="4.5" fill="#9AB4C4"/>
  <circle cx="590" cy="548" r="22" fill="#F5A524"/><text x="590" y="556" font-family="Noto Sans Thai, sans-serif" font-size="22" font-weight="700" fill="#fff" text-anchor="middle">AI</text>
  ${cap(190, 170, 1.05)}${bulb(610, 150, 1.05)}
  ${network({ x: 240, y: 40, w: 330, h: 140, layers: [2, 4, 3, 2], seed: 12, color: '#8CF5C8', op: 0.55, node: 5, glow: true })}
  <g fill="none" stroke="#5ED3E0" stroke-width="1.6" opacity=".7"><path d="M60 560 H110 V500 H150"/><path d="M740 560 H690 V500 H650"/><path d="M40 420 H100 V380 H150"/><path d="M760 420 H700 V380 H650"/></g>
  <g fill="#5ED3E0"><circle cx="60" cy="560" r="5"/><circle cx="740" cy="560" r="5"/><circle cx="40" cy="420" r="5"/><circle cx="760" cy="420" r="5"/></g>`, 800, 750);
}
function brainScene() { // 700x600: glowing head-less "idea" ring: bulb inside network ring
  const r = rng(4); let n = '', l = ''; const pts = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const rad = 215 + (i % 2) * 38; pts.push([350 + rad * Math.cos(a), 300 + rad * 0.82 * Math.sin(a)]); }
  pts.forEach((p, i) => { [1, 2, 5].forEach(k => { const q = pts[(i + k) % pts.length]; l += `<line x1="${p[0].toFixed(0)}" y1="${p[1].toFixed(0)}" x2="${q[0].toFixed(0)}" y2="${q[1].toFixed(0)}"/>`; }); n += `<circle cx="${p[0].toFixed(0)}" cy="${p[1].toFixed(0)}" r="${6 + (r() * 5) | 0}"/>`; });
  let c = ''; pts.forEach(p => { c += `<line x1="350" y1="300" x2="${p[0].toFixed(0)}" y2="${p[1].toFixed(0)}"/>`; });
  return SVG(`${glowDot(350, 300, 330, '#13A8B8', 0.45)}${glowDot(350, 300, 160, '#FFD166', 0.35)}
  <g stroke="#5ED3E0" stroke-width="1.3" opacity=".55">${l}</g><g stroke="#8CF5C8" stroke-width="1" opacity=".25">${c}</g><g fill="#19C37D" opacity=".95">${n}</g>
  ${bulb(350, 285, 2.2)}${cap(165, 120, 0.8, '#F5A524')}`, 700, 600);
}

// small utility chips
function glassPanel(w, h) { return SVG(`<rect width="${w}" height="${h}" rx="20" fill="#fff" opacity=".07"/>`, w, h); }

module.exports = { png, bgLight, bgDark, coverGlow, diagGlow, dividerArt, laptopScene, brainScene, network, SVG, glassPanel };
