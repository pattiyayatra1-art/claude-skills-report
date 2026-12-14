// Flat-vector illustrations in the deck palette, rasterised with sharp.
const sharp = require('sharp');
const P = { ink: '#0B1720', ink2: '#0E1C27', graphite: '#1D2B36', g2: '#22364A', cell: '#2A3D4B', steel: '#3C6E91', slate: '#8AA0B0', body: '#DCE5EA', volt: '#19C37D', amber: '#F2A33A', cream: '#F6E3BD' };

// deterministic pseudo-random
let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);

const CAR_BODY = 'M30 192 C30 166 56 150 100 142 L166 104 C186 92 212 86 242 86 L392 86 C428 86 452 100 474 122 L522 144 C566 150 590 168 590 192 L590 208 L30 208 Z';
function car(tx, ty, s, bodyFill, accent) {
  return `<g transform="translate(${tx},${ty}) scale(${s})">
    <path d="${CAR_BODY}" fill="${bodyFill}"/>
    <path d="M184 114 C200 104 220 98 242 98 L302 98 L302 140 L150 140 Z" fill="${P.ink}"/>
    <path d="M320 98 L392 98 C414 98 432 108 448 124 L460 140 L320 140 Z" fill="${P.ink}"/>
    <rect x="540" y="160" width="40" height="10" rx="5" fill="${accent}"/>
    <rect x="40" y="168" width="30" height="9" rx="4" fill="${P.amber}"/>
    <circle cx="160" cy="208" r="42" fill="${P.ink}"/><circle cx="160" cy="208" r="17" fill="${P.slate}"/>
    <circle cx="470" cy="208" r="42" fill="${P.ink}"/><circle cx="470" cy="208" r="17" fill="${P.slate}"/>
  </g>`;
}
function windows(x, y, w, h) {
  let s = '';
  for (let yy = y + 14; yy < y + h - 20; yy += 22) for (let xx = x + 8; xx < x + w - 10; xx += 16) {
    const r = rnd(); if (r < 0.28) s += `<rect x="${xx}" y="${yy}" width="7" height="10" fill="${r < 0.1 ? P.volt : P.amber}" opacity="${r < 0.1 ? 0.8 : 0.55}"/>`;
  }
  return s;
}
const slant = (id, W, H, side) => side === 'left'
  ? `<clipPath id="${id}"><polygon points="${W * 0.22},0 ${W},0 ${W},${H} 0,${H}"/></clipPath>`
  : `<clipPath id="${id}"><polygon points="0,0 ${W},0 ${W * 0.78},${H} 0,${H}"/></clipPath>`;

function coverScene() {
  const W = 643, H = 750; seed = 7;
  const back = [[150, 330, 60, 320], [215, 270, 50, 380], [270, 350, 70, 300], [345, 240, 45, 410], [395, 310, 65, 340], [465, 280, 55, 370], [525, 340, 60, 310], [590, 290, 53, 360]];
  const front = [[170, 420, 70, 230], [245, 395, 55, 255], [305, 440, 80, 210], [390, 370, 50, 280], [445, 430, 75, 220], [525, 405, 60, 245], [590, 450, 53, 200]];
  let b = back.map(r => `<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" fill="${P.g2}"/>`).join('');
  let f = front.map(r => `<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" fill="${P.cell}"/>` + windows(...r)).join('');
  let stars = ''; for (let i = 0; i < 22; i++) stars += `<circle cx="${150 + rnd() * 490}" cy="${20 + rnd() * 200}" r="${1 + rnd() * 1.6}" fill="${P.slate}" opacity="0.6"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 3}" height="${H * 3}">
  <defs>${slant('c', W, H, 'left')}<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.ink}"/><stop offset="1" stop-color="#173246"/></linearGradient>
  <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${P.volt}" stop-opacity="0.55"/><stop offset="1" stop-color="${P.volt}" stop-opacity="0"/></radialGradient></defs>
  <g clip-path="url(#c)">
    <rect width="${W}" height="${H}" fill="url(#sky)"/>${stars}
    <circle cx="515" cy="125" r="34" fill="${P.cream}" opacity="0.9"/>
    ${b}${f}
    <rect y="645" width="${W}" height="${H - 645}" fill="${P.ink2}"/>
    <rect y="645" width="${W}" height="4" fill="${P.steel}" opacity="0.6"/>
    <ellipse cx="370" cy="652" rx="200" ry="26" fill="url(#glow)"/>
    <path d="M548 600 C548 640 500 650 478 612" stroke="${P.volt}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <rect x="520" y="515" width="58" height="132" rx="10" fill="${P.graphite}" stroke="${P.steel}" stroke-width="3"/>
    <rect x="532" y="532" width="34" height="26" rx="4" fill="${P.volt}"/>
    <polygon points="551,536 543,548 549,548 546,556 556,544 550,544" fill="${P.ink}"/>
    ${car(178, 512, 0.55, P.body, P.volt)}
    <rect y="700" width="${W}" height="3" fill="${P.graphite}"/>
  </g></svg>`;
}

function closingScene() {
  const W = 643, H = 750; seed = 11;
  let posts = '';
  [[300, 520, 0.5], [250, 575, 0.7], [180, 650, 1]].forEach(([x, y, s]) => {
    posts += `<rect x="${x}" y="${y - 70 * s}" width="${8 * s}" height="${70 * s}" fill="${P.cell}"/><circle cx="${x + 4 * s}" cy="${y - 74 * s}" r="${8 * s}" fill="${P.volt}"/>`;
  });
  let dashes = '';
  for (let i = 0; i < 7; i++) { const t = i / 7, y = 480 + t * t * 270, h = 10 + t * 45, w = 3 + t * 14; dashes += `<rect x="${410 - w / 2 + t * 40}" y="${y}" width="${w}" height="${h}" fill="${P.volt}" opacity="${0.5 + t * 0.5}"/>`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 3}" height="${H * 3}">
  <defs>${slant('c', W, H, 'left')}<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.ink}"/><stop offset="0.55" stop-color="#1E3244"/><stop offset="0.66" stop-color="#7A5A33"/></linearGradient></defs>
  <g clip-path="url(#c)">
    <rect width="${W}" height="${H}" fill="url(#sky)"/>
    <circle cx="410" cy="478" r="96" fill="${P.amber}"/>
    <circle cx="410" cy="478" r="140" fill="${P.amber}" opacity="0.15"/>
    <path d="M0 478 Q160 420 300 470 Q460 410 643 462 L643 750 L0 750 Z" fill="${P.g2}"/>
    <rect y="478" width="${W}" height="${H - 478}" fill="${P.ink2}"/>
    <polygon points="396,478 424,478 643,750 120,750" fill="${P.graphite}"/>
    ${dashes}${posts}
  </g></svg>`;
}

function factoryScene() {
  const W = 640, H = 300;
  const arm = `<g>
    <rect x="300" y="236" width="56" height="14" rx="4" fill="${P.slate}"/>
    <rect x="318" y="150" width="20" height="92" rx="8" fill="${P.slate}" transform="rotate(-12 328 240)"/>
    <circle cx="310" cy="152" r="12" fill="${P.amber}"/>
    <rect x="306" y="140" width="110" height="18" rx="9" fill="${P.slate}" transform="rotate(18 310 150)"/>
    <circle cx="410" cy="184" r="9" fill="${P.amber}"/>
    <path d="M410 190 L404 206 M410 190 L418 205" stroke="${P.slate}" stroke-width="6" stroke-linecap="round"/>
    <circle cx="412" cy="212" r="3" fill="${P.amber}"/><circle cx="420" cy="206" r="2" fill="${P.amber}"/><circle cx="403" cy="214" r="2" fill="${P.cream}"/>
  </g>`;
  let rollers = ''; for (let x = 20; x < 630; x += 34) rollers += `<circle cx="${x}" cy="272" r="6" fill="${P.cell}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 3}" height="${H * 3}">
    <polygon points="0,120 80,70 80,120 160,70 160,120 240,70 240,120 320,70 320,120 400,70 400,120 480,70 480,120 560,70 560,120 640,70 640,120" fill="${P.graphite}"/>
    <rect x="0" y="120" width="${W}" height="140" fill="${P.ink2}"/>
    <polygon points="80,70 80,120 92,120 92,77" fill="${P.volt}" opacity="0.35"/><polygon points="240,70 240,120 252,120 252,77" fill="${P.volt}" opacity="0.35"/><polygon points="400,70 400,120 412,120 412,77" fill="${P.volt}" opacity="0.35"/><polygon points="560,70 560,120 572,120 572,77" fill="${P.volt}" opacity="0.35"/>
    <rect x="0" y="258" width="${W}" height="10" rx="3" fill="${P.steel}"/>${rollers}
    ${car(70, 186, 0.3, P.cell, P.slate)}
    ${arm}
    ${car(450, 186, 0.3, P.volt, P.cream)}
    <rect x="0" y="292" width="${W}" height="3" fill="${P.graphite}"/>
  </svg>`;
}

function shipScene() {
  const W = 560, H = 190; seed = 3;
  let cars = '';
  const rows = [[78, 64], [78, 92]];
  let n = 0;
  rows.forEach(([x0, y]) => { for (let i = 0; i < 10; i++) { const c = n++ < 17 ? P.volt : P.slate; cars += `<rect x="${x0 + i * 31}" y="${y}" width="26" height="14" rx="5" fill="${c}"/><rect x="${x0 + i * 31 + 6}" y="${y - 6}" width="14" height="8" rx="3" fill="${c}"/>`; } });
  let waves = ''; for (let i = 0; i < 3; i++) waves += `<path d="M0 ${160 + i * 11} Q35 ${154 + i * 11} 70 ${160 + i * 11} T140 ${160 + i * 11} T210 ${160 + i * 11} T280 ${160 + i * 11} T350 ${160 + i * 11} T420 ${160 + i * 11} T490 ${160 + i * 11} T560 ${160 + i * 11}" stroke="${P.cell}" stroke-width="3" fill="none"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 3}" height="${H * 3}">
    <rect x="62" y="44" width="330" height="70" rx="6" fill="${P.graphite}"/>
    ${cars}
    <rect x="410" y="54" width="70" height="60" rx="5" fill="${P.slate}"/>
    <rect x="420" y="66" width="50" height="10" rx="2" fill="${P.ink}"/>
    <rect x="440" y="22" width="16" height="34" fill="${P.cell}"/><rect x="440" y="22" width="16" height="7" fill="${P.amber}"/>
    <polygon points="30,114 530,114 494,156 66,156" fill="${P.steel}"/>
    <polygon points="44,130 516,130 494,156 66,156" fill="${P.cell}"/>
    ${waves}
  </svg>`;
}

// ---------- wide / full-bleed scenes (round 6) ----------
function buildings(W, ground, minH, maxH, fill, win, s0) {
  seed = s0; let x = -10, out = '';
  while (x < W) {
    const w = 40 + rnd() * 45, h = minH + rnd() * (maxH - minH);
    out += `<rect x="${x.toFixed(1)}" y="${(ground - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}"/>`;
    if (win) out += windows(x, ground - h, w, h);
    x += w + 4 + rnd() * 10;
  }
  return out;
}
function cityWide() {
  const W = 1333, H = 750; seed = 21;
  let stars = ''; for (let i = 0; i < 40; i++) stars += `<circle cx="${rnd() * W}" cy="${15 + rnd() * 220}" r="${1 + rnd() * 1.6}" fill="${P.slate}" opacity="0.55"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.ink}"/><stop offset="1" stop-color="#1A3A52"/></linearGradient>
  <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${P.volt}" stop-opacity="0.6"/><stop offset="1" stop-color="${P.volt}" stop-opacity="0"/></radialGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>${stars}
  <circle cx="1185" cy="115" r="40" fill="${P.cream}" opacity="0.9"/>
  ${buildings(W, 640, 230, 420, P.g2, false, 5)}${buildings(W, 640, 150, 280, P.cell, true, 9)}
  <rect y="640" width="${W}" height="${H - 640}" fill="${P.ink2}"/><rect y="640" width="${W}" height="4" fill="${P.steel}" opacity="0.6"/>
  <ellipse cx="1010" cy="648" rx="230" ry="28" fill="url(#glow)"/>
  <path d="M1218 598 C1218 640 1170 650 1150 610" stroke="${P.volt}" stroke-width="5" fill="none" stroke-linecap="round"/>
  <rect x="1190" y="512" width="60" height="134" rx="10" fill="${P.graphite}" stroke="${P.steel}" stroke-width="3"/>
  <rect x="1203" y="530" width="34" height="26" rx="4" fill="${P.volt}"/>
  <polygon points="1222,534 1214,546 1220,546 1217,554 1227,542 1221,542" fill="${P.ink}"/>
  ${car(850, 507, 0.55, P.body, P.volt)}
  <rect y="700" width="${W}" height="3" fill="${P.graphite}"/></svg>`;
}
function roadWide() {
  const W = 1333, H = 750; seed = 31;
  let dashes = ''; for (let i = 0; i < 8; i++) { const t = i / 8, y = 482 + t * t * 268, h = 8 + t * 48, w = 3 + t * 16; dashes += `<rect x="${985 - w / 2 + t * 50}" y="${y}" width="${w}" height="${h}" fill="${P.volt}" opacity="${0.5 + t * 0.5}"/>`; }
  let posts = ''; [[900, 520, 0.45], [840, 570, 0.65], [740, 650, 0.95]].forEach(([x, y, s]) => { posts += `<rect x="${x}" y="${y - 70 * s}" width="${8 * s}" height="${70 * s}" fill="${P.cell}"/><circle cx="${x + 4 * s}" cy="${y - 74 * s}" r="${8 * s}" fill="${P.volt}"/>`; });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.ink}"/><stop offset="0.5" stop-color="#1E3244"/><stop offset="0.64" stop-color="#8A6233"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  <circle cx="985" cy="480" r="160" fill="${P.amber}" opacity="0.13"/><circle cx="985" cy="480" r="105" fill="${P.amber}"/>
  <path d="M0 470 Q250 400 520 462 Q760 420 1000 470 Q1180 430 1333 455 L1333 750 L0 750 Z" fill="${P.g2}"/>
  <rect y="480" width="${W}" height="${H - 480}" fill="${P.ink2}"/>
  <polygon points="972,480 998,480 1333,750 640,750" fill="${P.graphite}"/>${dashes}${posts}</svg>`;
}
function factoryWide() {
  const W = 1333, H = 390;
  let roof = ''; for (let x = 0; x < W; x += 90) roof += `<polygon points="${x},110 ${x + 90},60 ${x + 90},110" fill="${P.graphite}"/><polygon points="${x + 90},60 ${x + 90},110 ${x + 103},110 ${x + 103},67" fill="${P.volt}" opacity="0.3"/>`;
  let rollers = ''; for (let x = 15; x < W; x += 34) rollers += `<circle cx="${x}" cy="352" r="6" fill="${P.cell}"/>`;
  const arm = (ox) => `<g transform="translate(${ox},0)">
    <rect x="300" y="316" width="56" height="14" rx="4" fill="${P.slate}"/>
    <rect x="318" y="230" width="20" height="92" rx="8" fill="${P.slate}" transform="rotate(-12 328 320)"/>
    <circle cx="310" cy="232" r="12" fill="${P.amber}"/>
    <rect x="306" y="220" width="110" height="18" rx="9" fill="${P.slate}" transform="rotate(18 310 230)"/>
    <circle cx="410" cy="264" r="9" fill="${P.amber}"/>
    <path d="M410 270 L404 286 M410 270 L418 285" stroke="${P.slate}" stroke-width="6" stroke-linecap="round"/>
    <circle cx="412" cy="292" r="3" fill="${P.amber}"/><circle cx="420" cy="286" r="2" fill="${P.amber}"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}">
    ${roof}<rect x="0" y="110" width="${W}" height="230" fill="${P.ink2}"/>
    <rect x="0" y="338" width="${W}" height="10" rx="3" fill="${P.steel}"/>${rollers}
    ${car(60, 266, 0.3, P.cell, P.slate)}${arm(0)}${car(450, 266, 0.3, P.slate, P.cream)}${arm(420)}${car(880, 266, 0.3, P.volt, P.cream)}
    ${car(1110, 266, 0.3, P.volt, P.cream)}
    <rect x="0" y="380" width="${W}" height="3" fill="${P.graphite}"/></svg>`;
}
function skylineStrip(fill) {
  const W = 1333, H = 170;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}">${buildings(W, H, 40, 160, fill, false, 13)}</svg>`;
}

// ---------- creative backgrounds (round 9): glow, gradients, energy lines, dot grids ----------
const BG = { navy: '#0E2A47', green: '#19C37D', teal: '#13A8B8', amber: '#F5A524', coral: '#EF5B5B' };
const glowDefs = `<filter id="blur80" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="80"/></filter>
  <filter id="blur6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="blur3" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>`;
function dotGrid(x0, y0, w, h, step, color, maxOp) {
  let s = '';
  for (let y = y0; y <= y0 + h; y += step) for (let x = x0; x <= x0 + w; x += step) {
    const fade = Math.max(0, 1 - Math.hypot((x - (x0 + w)) / w, (y - y0) / h));
    if (fade > 0.05) s += `<circle cx="${x}" cy="${y}" r="1.7" fill="${color}" opacity="${(fade * maxOp).toFixed(2)}"/>`;
  }
  return s;
}
// glowing energy line: blurred wide copy + crisp line + glowing nodes
function energyLine(d, color, op, nodes) {
  return `<path d="${d}" stroke="${color}" stroke-width="9" fill="none" opacity="${op * 0.55}" filter="url(#blur6)"/>
    <path d="${d}" stroke="${color}" stroke-width="2" fill="none" opacity="${op}" stroke-linecap="round"/>
    ${(nodes || []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="${color}" opacity="${op * 0.6}" filter="url(#blur3)"/><circle cx="${x}" cy="${y}" r="3.5" fill="#fff" opacity="${Math.min(1, op * 2)}"/>`).join('')}`;
}
function bgLight() {
  const W = 1333, H = 750;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 1.5}" height="${H * 1.5}">
  <defs>${glowDefs}<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#EEF7F9"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <circle cx="1290" cy="20" r="270" fill="${BG.teal}" opacity="0.30" filter="url(#blur80)"/>
  <circle cx="40" cy="760" r="250" fill="${BG.green}" opacity="0.24" filter="url(#blur80)"/>
  <circle cx="1200" cy="770" r="200" fill="${BG.amber}" opacity="0.18" filter="url(#blur80)"/>
  <circle cx="1333" cy="0" r="170" fill="none" stroke="${BG.teal}" stroke-width="1.5" opacity="0.30"/>
  <circle cx="1333" cy="0" r="235" fill="none" stroke="${BG.teal}" stroke-width="1.5" opacity="0.22" stroke-dasharray="5 9"/>
  <circle cx="1333" cy="0" r="300" fill="none" stroke="${BG.green}" stroke-width="1" opacity="0.18"/>
  ${dotGrid(1020, 70, 270, 190, 15, BG.teal, 0.6)}
  ${buildings(W, H, 30, 110, '#E3F0F3', false, 13).replace(/<rect /g, '<rect opacity="0.8" ')}
  ${energyLine('M0 741 C 220 731, 420 750, 660 739 S 1080 727, 1333 736', BG.teal, 0.7, [[660, 739], [1010, 731]])}
  ${energyLine('M880 0 C 960 120, 1120 220, 1333 250', BG.teal, 0.55, [[1120, 210]])}
  ${energyLine('M960 0 C 1040 90, 1180 150, 1333 165', BG.green, 0.45, [])}
  </svg>`;
}
function bgDark() {
  const W = 1333, H = 750; seed = 41;
  let parts = ''; for (let i = 0; i < 55; i++) parts += `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * H * 0.8).toFixed(0)}" r="${(0.8 + rnd() * 1.8).toFixed(1)}" fill="${rnd() < 0.5 ? BG.teal : BG.green}" opacity="${(0.15 + rnd() * 0.4).toFixed(2)}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 1.5}" height="${H * 1.5}">
  <defs>${glowDefs}<radialGradient id="r" cx="0.72" cy="0.35" r="0.85"><stop offset="0" stop-color="#1B4E78"/><stop offset="0.55" stop-color="#0E2A47"/><stop offset="1" stop-color="#081B30"/></radialGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#r)"/>
  <circle cx="1150" cy="140" r="260" fill="${BG.teal}" opacity="0.22" filter="url(#blur80)"/>
  <circle cx="120" cy="700" r="240" fill="${BG.green}" opacity="0.16" filter="url(#blur80)"/>
  ${dotGrid(1040, 60, 270, 190, 16, BG.teal, 0.45)}${parts}
  ${buildings(W, H, 30, 120, '#10304F', false, 13)}
  ${energyLine('M0 741 C 260 730, 480 750, 720 738 S 1100 726, 1333 734', BG.green, 0.8, [[720, 738], [1060, 729]])}
  ${energyLine('M880 0 C 960 120, 1120 220, 1333 250', BG.green, 0.75, [[1120, 210]])}
  ${energyLine('M960 0 C 1040 90, 1180 150, 1333 165', BG.teal, 0.6, [])}
  </svg>`;
}
// glowing concentric rings + nodes over the cover disc (transparent overlay)
function coverGlow() {
  const W = 1333, H = 750, cx = 140, cy = 375;
  const ring = (rx, ry, color, w, op, dash) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${color}" stroke-width="${w}" opacity="${op}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
  const node = (a, rx, ry, color) => { const x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a); return `<circle cx="${x}" cy="${y}" r="14" fill="${color}" opacity="0.7" filter="url(#blur6)"/><circle cx="${x}" cy="${y}" r="5" fill="#fff"/>`; };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 1.5}" height="${H * 1.5}"><defs>${glowDefs}</defs>
    <ellipse cx="${cx}" cy="${cy}" rx="590" ry="565" fill="none" stroke="${BG.green}" stroke-width="14" opacity="0.55" filter="url(#blur6)"/>
    ${ring(590, 565, BG.green, 3, 1)}${ring(625, 600, BG.teal, 1.5, 0.7, '6 10')}${ring(665, 640, BG.teal, 1, 0.35)}
    ${node(-0.62, 590, 565, BG.green)}${node(0.18, 590, 565, BG.green)}${node(0.75, 625, 600, BG.teal)}
    ${energyLine('M640 108 L 760 108 L 800 70 L 1000 70', BG.teal, 0.7, [[1000, 70]])}
    ${energyLine('M720 560 L 820 560 L 860 600 L 1040 600', BG.green, 0.7, [[1040, 600]])}</svg>`;
}
// neon line along a diagonal panel edge (from (xTop,0) to (xBottom,750))
function diagGlow(xTop, xBottom) {
  const W = 1333, H = 750, d = `M${xTop} 0 L ${xBottom} ${H}`, d2 = `M${xTop + 26} 0 L ${xBottom + 26} ${H}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 1.5}" height="${H * 1.5}"><defs>${glowDefs}</defs>
    ${energyLine(d, BG.green, 1, [[xTop + (xBottom - xTop) * 0.3, H * 0.3], [xTop + (xBottom - xTop) * 0.78, H * 0.78]])}
    ${energyLine(d2, BG.teal, 0.55, [])}</svg>`;
}

// ---------- round 10: brighter, fuller backgrounds with EV line-art ----------
function hexPatch(x0, y0, cols, rows, r, color, op) {
  let s = ''; const w = Math.sqrt(3) * r;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const cx = x0 + i * w + (j % 2) * w / 2, cy = y0 + j * 1.5 * r;
    const pts = [...Array(6)].map((_, k) => { const a = Math.PI / 6 + k * Math.PI / 3; return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(' ');
    const o = op * (0.35 + 0.65 * (i / cols));
    s += `<polygon points="${pts}" fill="none" stroke="${color}" stroke-width="1.2" opacity="${o.toFixed(2)}"/>`;
  }
  return s;
}
const carLine = (tx, ty, sc, color, op, sw) => `<g transform="translate(${tx},${ty}) scale(${sc})" fill="none" stroke="${color}" stroke-width="${sw / sc}" opacity="${op}" stroke-linejoin="round">
  <path d="${CAR_BODY}"/><path d="M184 114 C200 104 220 98 242 98 L302 98 L302 140 L150 140 Z"/><path d="M320 98 L392 98 C414 98 432 108 448 124 L460 140 L320 140 Z"/>
  <circle cx="160" cy="208" r="42" fill="#fff"/><circle cx="470" cy="208" r="42" fill="#fff"/><circle cx="160" cy="208" r="16"/><circle cx="470" cy="208" r="16"/></g>`;
const chargerLine = (x, y, h, color, op) => `<g fill="none" stroke="${color}" stroke-width="2" opacity="${op}" stroke-linecap="round">
  <rect x="${x}" y="${y}" width="${h * 0.42}" height="${h}" rx="7"/><rect x="${x + h * 0.09}" y="${y + h * 0.12}" width="${h * 0.24}" height="${h * 0.2}" rx="3"/>
  <polygon points="${x + h * 0.23},${y + h * 0.14} ${x + h * 0.16},${y + h * 0.24} ${x + h * 0.21},${y + h * 0.24} ${x + h * 0.18},${y + h * 0.3} ${x + h * 0.27},${y + h * 0.2} ${x + h * 0.22},${y + h * 0.2}" fill="${color}"/>
  <path d="M${x + h * 0.42} ${y + h * 0.5} C ${x + h * 0.75} ${y + h * 0.5}, ${x + h * 0.75} ${y + h * 0.95}, ${x + h * 1.0} ${y + h * 0.9}"/></g>`;
const turbine = (x, y, h, color, op) => `<g stroke="${color}" stroke-width="2" opacity="${op}" stroke-linecap="round" fill="none">
  <line x1="${x}" y1="${y}" x2="${x}" y2="${y + h}"/>${[0, 120, 240].map(a => `<line x1="${x}" y1="${y}" x2="${(x + h * 0.42 * Math.cos((a - 90) * Math.PI / 180)).toFixed(1)}" y2="${(y + h * 0.42 * Math.sin((a - 90) * Math.PI / 180)).toFixed(1)}"/>`).join('')}<circle cx="${x}" cy="${y}" r="3" fill="${color}"/></g>`;
const pin = (x, y, color) => `<g><circle cx="${x}" cy="${y}" r="16" fill="${color}" opacity="0.35" filter="url(#blur6)"/><path d="M${x} ${y + 14} C ${x - 12} ${y}, ${x - 11} ${y - 12}, ${x} ${y - 12} C ${x + 11} ${y - 12}, ${x + 12} ${y}, ${x} ${y + 14} Z" fill="${color}"/><circle cx="${x}" cy="${y - 2}" r="4" fill="#fff"/></g>`;
function network(color1, color2, op) {
  const P = [[905, 34], [965, 18], [1025, 40], [1085, 20], [1140, 38]];
  const lines = [[0, 1], [1, 2], [1, 3], [2, 3], [2, 4], [3, 4]].map(([a, b]) => `<line x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}" stroke="${color1}" stroke-width="2" stroke-dasharray="4 6" opacity="${op}"/>`).join('');
  return lines + P.map((p, i) => pin(p[0], p[1], i % 2 ? color2 : color1).replace(/<g>/, `<g transform="translate(${p[0]},${p[1]}) scale(0.75) translate(${-p[0]},${-p[1]})">`)).join('');
}
function roadBand(W, H, roadColor, dashColor, op) {
  let dashes = ''; for (let x = 10; x < W; x += 46) dashes += `<rect x="${x}" y="${H - 21}" width="24" height="3" rx="1.5" fill="${dashColor}" opacity="${op}"/>`;
  return `<rect x="0" y="${H - 40}" width="${W}" height="40" fill="${roadColor}" opacity="${op}"/>${dashes}`;
}
function bgLight2() {
  const W = 1333, H = 750;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 1.5}" height="${H * 1.5}">
  <defs>${glowDefs}<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EAFBF3"/><stop offset="0.5" stop-color="#EEF6FF"/><stop offset="1" stop-color="#FFF3E0"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <circle cx="40" cy="30" r="300" fill="${BG.green}" opacity="0.30" filter="url(#blur80)"/>
  <circle cx="1290" cy="60" r="320" fill="${BG.teal}" opacity="0.34" filter="url(#blur80)"/>
  <circle cx="1230" cy="770" r="280" fill="${BG.amber}" opacity="0.34" filter="url(#blur80)"/>
  <circle cx="660" cy="800" r="220" fill="${BG.coral}" opacity="0.10" filter="url(#blur80)"/>
  ${hexPatch(930, -10, 14, 6, 22, BG.teal, 0.30)}
  ${dotGrid(1000, 170, 300, 120, 15, BG.green, 0.45)}
  ${network(BG.teal, BG.green, 0.6)}
  ${carLine(640, 330, 0.95, BG.teal, 0.09, 3)}
  ${buildings(W, H - 40, 40, 140, '#DCEEF3', false, 13).replace(/<rect /g, '<rect opacity="0.85" ')}
  ${turbine(1245, 612, 50, BG.teal, 0.45)}${turbine(1290, 600, 62, BG.teal, 0.5)}${turbine(1325, 618, 44, BG.teal, 0.4)}
  ${roadBand(W, H, '#CFE8EE', '#FFFFFF', 0.9)}
  ${carLine(990, 715, 0.11, BG.teal, 0.85, 1.6)}${carLine(640, 715, 0.11, BG.green, 0.85, 1.6)}
  ${energyLine('M0 708 C 260 698, 480 716, 720 706 S 1100 696, 1333 704', BG.green, 0.7, [[720, 706], [1060, 699]])}
  ${energyLine('M880 0 C 960 120, 1120 220, 1333 250', BG.teal, 0.5, [])}
  </svg>`;
}
function bgDark2() {
  const W = 1333, H = 750; seed = 41;
  let parts = ''; for (let i = 0; i < 70; i++) parts += `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * H * 0.85).toFixed(0)}" r="${(0.8 + rnd() * 2).toFixed(1)}" fill="${rnd() < 0.5 ? BG.teal : BG.green}" opacity="${(0.2 + rnd() * 0.5).toFixed(2)}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 1.5}" height="${H * 1.5}">
  <defs>${glowDefs}<radialGradient id="r" cx="0.75" cy="0.3" r="0.9"><stop offset="0" stop-color="#1F6390"/><stop offset="0.5" stop-color="#11355A"/><stop offset="1" stop-color="#0A2038"/></radialGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#r)"/>
  <circle cx="1160" cy="120" r="320" fill="${BG.teal}" opacity="0.32" filter="url(#blur80)"/>
  <circle cx="100" cy="720" r="300" fill="${BG.green}" opacity="0.26" filter="url(#blur80)"/>
  <circle cx="1280" cy="760" r="220" fill="${BG.amber}" opacity="0.14" filter="url(#blur80)"/>
  ${hexPatch(930, -10, 14, 6, 22, BG.teal, 0.35)}${parts}
  ${network(BG.teal, BG.green, 0.7)}
  ${carLine(640, 330, 0.95, BG.teal, 0.10, 3).replace(/fill="#fff"/g, 'fill="none"')}
  ${buildings(W, H - 40, 40, 140, '#123A60', false, 13)}
  ${turbine(1245, 612, 50, BG.teal, 0.55)}${turbine(1290, 600, 62, BG.teal, 0.6)}${turbine(1325, 618, 44, BG.teal, 0.5)}
  ${roadBand(W, H, '#08192C', '#19C37D', 0.95)}
  ${energyLine('M0 708 C 260 698, 480 716, 720 706 S 1100 696, 1333 704', BG.green, 0.9, [[720, 706], [1060, 699]])}
  ${energyLine('M880 0 C 960 120, 1120 220, 1333 250', BG.green, 0.6, [])}
  </svg>`;
}

// ---------- round 11: per-slide fillers ----------
function lineArt(kind) {
  const T = '#13A8B8', G = '#19C37D';
  const body = {
    charger: chargerLine(60, 20, 150, G, 0.9),
    turbines: turbine(70, 40, 140, T, 0.9) + turbine(140, 70, 110, T, 0.8),
    factory: `<g fill="none" stroke="${T}" stroke-width="3" opacity="0.9"><polygon points="10,190 10,100 60,70 60,100 110,70 110,100 160,70 160,100 190,100 190,190"/><rect x="150" y="30" width="18" height="70"/><rect x="40" y="140" width="30" height="50"/><rect x="100" y="130" width="60" height="25"/></g><circle cx="159" cy="18" r="9" fill="${G}" opacity="0.6"/>`,
    car: carLine(10, 40, 0.3, T, 0.9, 3).replace(/fill="#fff"/g, 'fill="none"')
  }[kind];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400"><defs>${glowDefs}</defs>${body}</svg>`;
}
// glowing dashed growth arrow over the BEV chart (units = 1/100 inch, origin at chart top-left)
function growthArrow() {
  const d = 'M115 255 Q 300 -10 580 50';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 355" width="1520" height="710"><defs>${glowDefs}
    <marker id="ah" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${BG.green}"/></marker></defs>
    <path d="${d}" stroke="${BG.green}" stroke-width="12" fill="none" opacity="0.35" filter="url(#blur6)"/>
    <path d="${d}" stroke="${BG.green}" stroke-width="3.5" fill="none" stroke-dasharray="10 8" marker-end="url(#ah)"/>
    <circle cx="115" cy="255" r="7" fill="#fff" stroke="${BG.green}" stroke-width="3"/></svg>`;
}

// ---------- round 12: texture for dark text panels (cover/divider/closing), confined to x < maxX ----------
function darkTexture(maxX, clip) {
  const W = 1333, H = 750; seed = 77;
  let parts = ''; for (let i = 0; i < 45; i++) parts += `<circle cx="${(rnd() * (maxX - 40)).toFixed(0)}" cy="${(rnd() * H).toFixed(0)}" r="${(0.8 + rnd() * 2).toFixed(1)}" fill="${rnd() < 0.5 ? BG.teal : BG.green}" opacity="${(0.25 + rnd() * 0.5).toFixed(2)}"/>`;
  const sky = buildings(maxX, H - 30, 40, 150, '#163E63', false, 23);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 1.5}" height="${H * 1.5}"><defs>${glowDefs}
    <clipPath id="cp">${clip || `<rect x="0" y="0" width="${maxX}" height="${H}"/>`}</clipPath></defs><g clip-path="url(#cp)">
    <circle cx="60" cy="760" r="300" fill="${BG.green}" opacity="0.30" filter="url(#blur80)"/>
    <circle cx="${maxX - 120}" cy="40" r="260" fill="${BG.teal}" opacity="0.28" filter="url(#blur80)"/>
    ${hexPatch(-10, -10, 9, 5, 24, BG.teal, 0.30)}
    ${dotGrid(maxX - 260, 470, 220, 150, 15, BG.teal, 0.5)}${parts}
    ${sky}<rect x="0" y="${H - 30}" width="${maxX}" height="30" fill="#081B30"/>
    ${energyLine(`M0 ${H - 34} C 180 ${H - 46}, 360 ${H - 22}, ${maxX} ${H - 40}`, BG.green, 0.9, [[180, H - 41]])}
    </g></svg>`;
}

// texture for the right-hand curved panel on the executive summary slide
function panelTexRight() {
  const W = 1333, H = 750; seed = 91;
  let parts = ''; for (let i = 0; i < 40; i++) parts += `<circle cx="${(800 + rnd() * 530).toFixed(0)}" cy="${(rnd() * 430).toFixed(0)}" r="${(0.8 + rnd() * 2).toFixed(1)}" fill="${rnd() < 0.5 ? BG.teal : BG.green}" opacity="${(0.3 + rnd() * 0.5).toFixed(2)}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 1.5}" height="${H * 1.5}"><defs>${glowDefs}
    <clipPath id="cp"><ellipse cx="879" cy="375" rx="87" ry="470"/><rect x="880" y="0" width="453" height="750"/></clipPath></defs><g clip-path="url(#cp)">
    <circle cx="1260" cy="40" r="250" fill="${BG.teal}" opacity="0.30" filter="url(#blur80)"/>
    <circle cx="900" cy="420" r="220" fill="${BG.green}" opacity="0.22" filter="url(#blur80)"/>
    ${hexPatch(1060, -10, 12, 5, 22, BG.teal, 0.35)}${dotGrid(1150, 300, 160, 110, 15, BG.teal, 0.55)}${parts}
    ${energyLine('M800 292 C 950 280, 1100 306, 1333 284', BG.green, 0.8, [[1240, 288]])}
    </g></svg>`;
}

async function png(svg) { return 'image/png;base64,' + (await sharp(Buffer.from(svg)).png().toBuffer()).toString('base64'); }
async function savePreview(dir) { const fs = require('fs'); const path = require('path'); const out = { cover: coverScene(), closing: closingScene(), factory: factoryScene(), ship: shipScene() };
  for (const [k, v] of Object.entries(out)) await sharp(Buffer.from(v)).flatten({ background: '#0B1720' }).resize({ width: 900 }).png().toFile(path.join(dir, `illus-${k}.png`)); }
module.exports = { coverScene, closingScene, factoryScene, shipScene, cityWide, roadWide, factoryWide, skylineStrip, bgLight, bgDark, bgLight2, bgDark2, coverGlow, diagGlow, lineArt, growthArrow, darkTexture, panelTexRight, png, savePreview };
if (require.main === module) savePreview(process.argv[2] || '.').then(() => console.log('ok'));









