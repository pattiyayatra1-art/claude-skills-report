// Procedural textures: every surface in the game is generated here, so there are no image files.
window.G = {};
{
const G = window.G;
G.rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
G.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
G.lerp = (a, b, t) => a + (b - a) * t;
G.smooth = (a, b, v) => { const t = G.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const { clamp, lerp, smooth } = G;

const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// Value noise that repeats every `p` cells, so textures tile.
const noise = (x, y, p = 4096) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const m = v => ((v % p) + p) % p;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const x0 = m(xi), x1 = m(xi + 1), y0 = m(yi), y1 = m(yi + 1);
  return lerp(lerp(hash(x0, y0), hash(x1, y0), u), lerp(hash(x0, y1), hash(x1, y1), u), v);
};
const fbm = (x, y, p, oct = 4) => { let s = 0, a = .5, n = 0; for (let i = 0; i < oct; i++) { s += a * noise(x, y, p); n += a; a *= .5; x *= 2; y *= 2; p *= 2; } return s / n; };
G.noise = noise; G.fbm = fbm;

// fn(u,v,out) fills out = [height, r, g, b]; returns colour + normal maps.
const bake = (size, strength, fn) => {
  const col = new Uint8Array(size * size * 4), H = new Float32Array(size * size), nor = new Uint8Array(size * size * 4), o = [0, 0, 0, 0];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    fn(x / size, y / size, o); const i = y * size + x, j = i * 4; H[i] = o[0];
    col[j] = clamp(o[1], 0, 255); col[j + 1] = clamp(o[2], 0, 255); col[j + 2] = clamp(o[3], 0, 255); col[j + 3] = 255;
  }
  const w = v => (v + size) % size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (H[y * size + w(x - 1)] - H[y * size + w(x + 1)]) * strength, dy = (H[w(y - 1) * size + x] - H[w(y + 1) * size + x]) * strength;
    const l = 1 / Math.hypot(dx, dy, 1), j = (y * size + x) * 4;
    nor[j] = (dx * l * .5 + .5) * 255; nor[j + 1] = (dy * l * .5 + .5) * 255; nor[j + 2] = (l * .5 + .5) * 255; nor[j + 3] = 255;
  }
  const mk = (d, srgb) => { const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return { map: mk(col, true), normalMap: mk(nor, false) };
};

// Coursed slate rubble, like the ruined walls at Aberystwyth.
G.texStone = size => {
  const R = G.rng(11), rows = [], cuts = n => { const a = []; let s = 0; for (let i = 0; i < n; i++) { const w = .55 + R() * 1.1; a.push(w); s += w; } let t = 0; return a.map(w => { const r = t; t += w / s; return r; }).concat(1); };
  const ry = cuts(17), pal = [[128, 133, 138], [146, 149, 150], [160, 150, 132], [112, 117, 124], [172, 156, 130], [136, 128, 118], [154, 160, 162], [100, 103, 110]];
  for (let i = 0; i < 17; i++) { const c = cuts(6 + (R() * 6 | 0)), sh = R(); rows.push({ c, sh, s: c.map(() => ({ p: pal[R() * pal.length | 0], b: .72 + R() * .5, h: R(), t: (R() - .5) * .6 })) }); }
  return bake(size, 4, (u, v, o) => {
    const wx = (fbm(u * 10, v * 10, 10, 3) - .5) * .03, wy = (fbm(u * 9 + 40, v * 9, 9, 3) - .5) * .034;
    const y = ((v + wy) % 1 + 1) % 1; let r = 0; while (ry[r + 1] <= y) r++;
    const row = rows[r], x = ((u + wx + row.sh) % 1 + 1) % 1; let c = 0; while (row.c[c + 1] <= x) c++;
    const s = row.s[c], dx = Math.min(x - row.c[c], row.c[c + 1] - x), dy = Math.min(y - ry[r], ry[r + 1] - y), k = .008;
    const cx = Math.max(0, k - dx), cy = Math.max(0, k - dy), d = k - Math.hypot(cx, cy);
    const e = smooth(.0012, .0065, d), g = fbm(u * 48, v * 96, 48, 5), f = fbm(u * 14 + s.h * 9, v * 24, 48, 3);
    const lam = Math.sin((v + wx * 2) * 420 + s.h * 40 + f * 8) * .035;
    o[0] = e * (.75 + s.h * .55 + (f - .5) * .8 + (g - .5) * .55 + lam + s.t * (x - row.c[c]) * 5) + (1 - e) * (g * .35);
    const br = s.b * (.62 + g * .55 + (f - .5) * .5), damp = .82 + .3 * fbm(u * 3, v * 3, 3, 3), lich = smooth(.66, .8, fbm(u * 22 + 5, v * 22, 22, 3)) * e * .5;
    for (let i = 0; i < 3; i++) o[i + 1] = lerp(lerp([92, 82, 68][i] * (.5 + g * .8), s.p[i] * br, e) * damp, [186, 184, 158][i], lich);
  });
};
G.texFlag = size => {
  const R = G.rng(5), S = Array.from({ length: 64 }, () => R());
  return bake(size, 4, (u, v, o) => {
    const w = (fbm(u * 6, v * 6, 6, 3) - .5) * .05, y = ((v + w) * 4 % 4 + 4) % 4, r = y | 0, x = (((u + w) * 3 + r * .37) % 3 + 3) % 3, c = x | 0, id = S[(r * 3 + c) % 64];
    const d = Math.min(x - c, c + 1 - x) / 3, e = smooth(.003, .014, Math.min(d, Math.min(y - r, r + 1 - y) / 4)), g = fbm(u * 40, v * 40, 40, 4), f = fbm(u * 8, v * 8, 8, 3);
    o[0] = e * (1 + id * .2 + (f - .5) * .8 + (g - .5) * .35) + (1 - e) * g * .3;
    const b = (.55 + id * .25 + g * .45) * lerp(.45, 1, e) * (.7 + f * .6); o[1] = 134 * b; o[2] = 131 * b; o[3] = 126 * b;
  });
};
G.texWood = (size, planks, rgb) => {
  const R = G.rng(planks * 7 + 1), S = Array.from({ length: planks }, () => R());
  const t = bake(size, 3, (u, v, o) => {
    const p = u * planks, c = p | 0, d = Math.min(p - c, c + 1 - p), e = planks > 1 ? smooth(.01, .06, d) : 1;
    const g = fbm(u * 64 + S[c] * 50, v * 4, 64, 4), k = fbm(u * 8 + S[c] * 9, v * 3, 8, 2), ring = Math.sin((u * 60 + k * 9) * 3) * .5 + .5;
    o[0] = e * (.6 + g * .8 + ring * .12); const b = (.5 + g * .55 + S[c] * .22 + ring * .1) * lerp(.25, 1, e);
    o[1] = rgb[0] * b; o[2] = rgb[1] * b; o[3] = rgb[2] * b;
  });
  t.map.wrapT = t.normalMap.wrapT = THREE.MirroredRepeatWrapping; return t; // grain is not periodic along the plank
};
G.texGround = size => bake(size, 7, (u, v, o) => {
  const a = fbm(u * 6, v * 6, 6, 5), b = fbm(u * 40, v * 40, 40, 4), c = smooth(.55, .75, fbm(u * 24 + 9, v * 24, 24, 3));
  o[0] = a * 1.3 + b * .8 + c * .4; const k = 150 + (a - .5) * 130 + (b - .5) * 170 + c * 26; o[1] = k * 1.02; o[2] = k; o[3] = k * .93;
});
G.texCloth = (size, rgb) => bake(size, 2, (u, v, o) => {
  const w = Math.sin(u * size * .8) * .5 + Math.sin(v * size * .8) * .5, g = fbm(u * 12, v * 12, 12, 4), f = fbm(u * 5, v * 2, 5, 3);
  o[0] = w * .16 + g * .5 + f * 1.6; const b = .72 + g * .35 + (f - .5) * .4 + w * .04; o[1] = rgb[0] * b; o[2] = rgb[1] * b; o[3] = rgb[2] * b;
});
G.texSkin = size => bake(size, 1.4, (u, v, o) => {
  const g = fbm(u * 60, v * 60, 60, 3), f = fbm(u * 7, v * 7, 7, 3), l = Math.abs(fbm(u * 16, v * 34, 16, 3) - .5);
  o[0] = g * .6 + smooth(0, .05, l) * .4; o[1] = 178 + f * 34 + (g - .5) * 16; o[2] = 122 + f * 24 + (g - .5) * 18; o[3] = 98 + f * 16 + (g - .5) * 16;
});

const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const grime = (x, w, h, n, a) => { const R = G.rng(3); for (let i = 0; i < n; i++) { x.fillStyle = `rgba(60,46,30,${R() * a})`; x.beginPath(); x.ellipse(R() * w, h * (1 - R() * R()), 4 + R() * 26, 3 + R() * 12, R() * 3, 0, 7); x.fill(); } };
// A small heraldic lion walking (passant), drawn as a silhouette.
const lion = (x, cx, cy, s, col) => {
  x.save(); x.translate(cx, cy); x.scale(s, s); x.fillStyle = x.strokeStyle = col; x.lineCap = x.lineJoin = 'round';
  x.beginPath(); x.ellipse(2, 0, 20, 8, -.05, 0, 7); x.fill();
  x.beginPath(); x.arc(-20, -9, 9, 0, 7); x.fill(); x.beginPath(); x.arc(-28, -8, 5, 0, 7); x.fill();
  x.lineWidth = 5.5; for (const [a, b, c, d, e, f] of [[-14, 3, -24, 6, -32, -1], [-11, 4, -14, 14, -18, 21], [14, 4, 10, 14, 14, 21], [19, 2, 25, 11, 22, 21]]) { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(c, d, e, f); x.stroke(); }
  x.lineWidth = 3.4; x.beginPath(); x.moveTo(20, -3); x.bezierCurveTo(36, -2, 34, -22, 22, -20); x.bezierCurveTo(16, -19, 18, -26, 26, -27); x.stroke(); x.restore();
};
const GOLD = '#d8a52c', RED = '#a01c1c';
G.flagWales = () => canvasTex(512, 384, (x, w, h) => {
  for (let i = 0; i < 4; i++) { const a = i % 2, b = i >> 1, g = (a + b) % 2 === 0; x.fillStyle = g ? GOLD : RED; x.fillRect(a * w / 2, b * h / 2, w / 2, h / 2); lion(x, (a + .53) * w / 2, (b + .52) * h / 2, 3.1, g ? RED : GOLD); }
  grime(x, w, h, 60, .12);
});
G.flagEngland = () => canvasTex(256, 192, (x, w, h) => { x.fillStyle = '#ddd5c2'; x.fillRect(0, 0, w, h); x.fillStyle = '#a3201d'; x.fillRect(w * .42, 0, w * .16, h); x.fillRect(0, h * .4, w, h * .2); grime(x, w, h, 60, .18); });
// Tabards wrap once round the body; the front is at u = .25 and the back at u = .75.
G.tabard = wales => canvasTex(512, 256, (x, w, h) => {
  if (wales) { for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? RED : GOLD; x.fillRect(i * w / 4, j * h * .5, w / 4 + 1, h * .5); } }
  else { x.fillStyle = '#cfc6b0'; x.fillRect(0, 0, w, h); x.fillStyle = '#9b1f1b'; for (const u of [.25, .75]) { x.fillRect(w * u - 17, 0, 34, h); x.fillRect(w * u - 78, h * .24, 156, 34); } }
  const R = G.rng(8); for (let i = 0; i < 40; i++) { const a = R() * w; x.fillStyle = `rgba(30,22,14,${.05 + R() * .16})`; x.fillRect(a, h * .45, 2 + R() * 8, h); }
  x.fillStyle = '#3a2718'; x.fillRect(0, h * .5, w, 13); grime(x, w, h, 130, .22);
});
G.softDot = () => canvasTex(128, 128, (x, w) => {
  const R = G.rng(2); for (let i = 0; i < 46; i++) { const a = R() * 7, d = R() * 30, r = 12 + R() * 20, cx = 64 + Math.cos(a) * d, cy = 64 + Math.sin(a) * d, g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,.17)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }
});
}
