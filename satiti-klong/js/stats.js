// เครื่องคำนวณสถิติ: รับอาร์เรย์ตัวเลข คืนผลลัพธ์ตัวเลขล้วน ไม่ยุ่งกับหน้าจอ
import { lgamma, normCdf, normSf, normInv, z2p, chi2Sf, fSf, t2p, tCrit, tukeySf, tukeyCrit, fCrit } from './dist.js';

export const sum = a => { let s = 0; for (const x of a) s += x; return s; };
export const mean = a => sum(a) / a.length;
export const ss = a => { const m = mean(a); let s = 0; for (const x of a) s += (x - m) ** 2; return s; };
export const variance = a => ss(a) / (a.length - 1);
export const sd = a => Math.sqrt(variance(a));
const asc = a => [...a].sort((x, y) => x - y);
const err = m => { throw new Error(m); };

// เปอร์เซ็นไทล์แบบ HAVERAGE ซึ่งเป็นค่าเริ่มต้นของโปรแกรมสถิติสายสังคมศาสตร์
export function percentile(a, p) {
  const s = asc(a), n = s.length, k = (n + 1) * p / 100, i = Math.floor(k), g = k - i;
  if (i < 1) return s[0];
  if (i >= n) return s[n - 1];
  return s[i - 1] + g * (s[i] - s[i - 1]);
}
export const median = a => percentile(a, 50);
export function hinges(a) {
  const s = asc(a), n = s.length, d = (Math.floor((n + 1) / 2) + 1) / 2;
  const at = k => (s[Math.floor(k) - 1] + s[Math.ceil(k) - 1]) / 2;
  return [at(d), at(n + 1 - d)];
}

export function describe(a) {
  const n = a.length;
  if (!n) return { n: 0 };
  const s = asc(a), m = mean(a), S2 = ss(a);
  let m3 = 0, m4 = 0;
  for (const x of a) { const d = x - m; m3 += d ** 3; m4 += d ** 4; }
  const v = n > 1 ? S2 / (n - 1) : NaN, sdv = Math.sqrt(v);
  const freq = new Map(); let mode = s[0], top = 0;
  for (const x of s) { const c = (freq.get(x) || 0) + 1; freq.set(x, c); if (c > top) { top = c; mode = x; } }
  const g = 0.05 * n, k = Math.floor(g); let tm = 0;
  for (let i = k; i < n - k; i++) tm += s[i] * (i === k || i === n - k - 1 ? 1 - (g - k) : 1);
  return {
    n, mean: m, se: sdv / Math.sqrt(n), sd: sdv, variance: v, min: s[0], max: s[n - 1], range: s[n - 1] - s[0], sum: sum(a),
    median: median(a), mode, multiMode: [...freq.values()].filter(c => c === top).length > 1,
    q1: percentile(a, 25), q3: percentile(a, 75), iqr: percentile(a, 75) - percentile(a, 25), trimmed: tm / (0.9 * n),
    skew: n > 2 && v > 0 ? n * m3 / ((n - 1) * (n - 2) * sdv ** 3) : NaN,
    seSkew: n > 2 ? Math.sqrt(6 * n * (n - 1) / ((n - 2) * (n + 1) * (n + 3))) : NaN,
    kurt: n > 3 && v > 0 ? (n * (n + 1) * m4 - 3 * S2 * S2 * (n - 1)) / ((n - 1) * (n - 2) * (n - 3) * v * v) : NaN,
    seKurt: n > 3 ? Math.sqrt(4 * (n * n - 1) * (6 * n * (n - 1) / ((n - 2) * (n + 1) * (n + 3))) / ((n - 3) * (n + 5))) : NaN,
  };
}
export function meanCI(a, level = 0.95) {
  const n = a.length, m = mean(a), h = n > 1 ? tCrit(1 - level, n - 1) * sd(a) / Math.sqrt(n) : NaN;
  return [m - h, m + h];
}

// ---------- การแจกแจงปกติ ----------
const poly = (c, x) => c.reduceRight((s, k) => s * x + k, 0);
export function shapiro(a) {
  const n = a.length, x = asc(a);
  if (n < 3 || n > 5000 || x[0] === x[n - 1]) return { W: NaN, p: NaN, n };
  const h = Math.floor(n / 2), w = new Array(h);
  if (n === 3) w[0] = Math.SQRT1_2;
  else {
    const m = []; for (let i = 1; i <= h; i++) m.push(normInv((i - 0.375) / (n + 0.25)));
    const s2 = 2 * sum(m.map(v => v * v)), s = Math.sqrt(s2), r = 1 / Math.sqrt(n);
    const a1 = poly([0, 0.221157, -0.147981, -2.07119, 4.434685, -2.706056], r) - m[0] / s;
    w[0] = a1;
    let from = 1, f;
    if (n > 5) {
      const a2 = -m[1] / s + poly([0, 0.042981, -0.293762, -1.752461, 5.682633, -3.582633], r);
      w[1] = a2; from = 2;
      f = Math.sqrt((s2 - 2 * m[0] ** 2 - 2 * m[1] ** 2) / (1 - 2 * a1 * a1 - 2 * a2 * a2));
    } else f = Math.sqrt((s2 - 2 * m[0] ** 2) / (1 - 2 * a1 * a1));
    for (let i = from; i < h; i++) w[i] = -m[i] / f;
  }
  let b = 0; for (let i = 0; i < h; i++) b += w[i] * (x[n - 1 - i] - x[i]);
  const W = Math.min(1, b * b / ss(a));
  if (n === 3) return { W, n, p: Math.max(0, 6 / Math.PI * (Math.asin(Math.sqrt(W)) - Math.asin(Math.sqrt(0.75)))) };
  let y = Math.log(1 - W), mu, sg;
  if (n <= 11) {
    const g = poly([-2.273, 0.459], n);
    if (y >= g) return { W, n, p: 0 };
    y = -Math.log(g - y); mu = poly([0.544, -0.39978, 0.025054, -6.714e-4], n); sg = Math.exp(poly([1.3822, -0.77857, 0.062767, -0.0020322], n));
  } else {
    const l = Math.log(n);
    mu = poly([-1.5861, -0.31082, -0.083751, 0.0038915], l); sg = Math.exp(poly([-0.4803, -0.082676, 0.0030302], l));
  }
  return { W, n, p: normSf((y - mu) / sg) };
}
// Kolmogorov-Smirnov พร้อมการแก้ของ Lilliefors (Dallal-Wilkinson, Stephens) ตัดที่ .200
export function lilliefors(a) {
  const n = a.length, x = asc(a), m = mean(a), s = sd(a);
  if (n < 5 || !(s > 0)) return { D: NaN, p: NaN, n };
  let D = 0;
  x.forEach((v, i) => { const F = normCdf((v - m) / s); D = Math.max(D, (i + 1) / n - F, F - i / n); });
  let Kd = D, nd = n;
  if (n > 100) { Kd = D * (n / 100) ** 0.49; nd = 100; }
  let p = Math.exp(-7.01256 * Kd * Kd * (nd + 2.78019) + 2.99587 * Kd * Math.sqrt(nd + 2.78019) - 0.122119 + 0.974598 / Math.sqrt(nd) + 1.67997 / nd);
  if (p > 0.1) {
    const K = (Math.sqrt(n) - 0.01 + 0.85 / Math.sqrt(n)) * D;
    p = K <= 0.302 ? 1 : K <= 0.5 ? 2.76773 - 19.828315 * K + 80.709644 * K ** 2 - 138.55152 * K ** 3 + 81.218052 * K ** 4
      : K <= 0.9 ? -4.901232 + 40.662806 * K - 97.490286 * K ** 2 + 94.029866 * K ** 3 - 32.355711 * K ** 4
        : K <= 1.31 ? 6.198765 - 19.558097 * K + 23.186922 * K ** 2 - 12.234627 * K ** 3 + 2.423045 * K ** 4 : 0;
  }
  return { D, n, p: Math.min(p, 0.2), capped: p >= 0.2 };
}

// ---------- เมทริกซ์ ----------
export function invert(A) {
  const n = A.length, M = A.map((r, i) => [...r, ...r.map((_, j) => +(i === j))]), scale = A.map((r, i) => Math.abs(r[i]) || 1);
  for (let c = 0; c < n; c++) {
    let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
    if (Math.abs(M[p][c]) < 1e-11 * scale[c]) return null;
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c]; for (let j = 0; j < 2 * n; j++) M[c][j] /= d;
    for (let i = 0; i < n; i++) if (i !== c && M[i][c]) { const f = M[i][c]; for (let j = 0; j < 2 * n; j++) M[i][j] -= f * M[c][j]; }
  }
  return M.map(r => r.slice(n));
}
export const transpose = A => A[0].map((_, j) => A.map(r => r[j]));
export const mul = (A, B) => { const T = transpose(B); return A.map(r => T.map(c => { let s = 0; for (let i = 0; i < r.length; i++) s += r[i] * c[i]; return s; })); };
function logDet(A) {
  const M = A.map(r => [...r]), n = M.length; let s = 0;
  for (let c = 0; c < n; c++) {
    let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
    [M[c], M[p]] = [M[p], M[c]];
    if (Math.abs(M[c][c]) < 1e-300) return -Infinity;
    s += Math.log(Math.abs(M[c][c]));
    for (let i = c + 1; i < n; i++) { const f = M[i][c] / M[c][c]; for (let j = c; j < n; j++) M[i][j] -= f * M[c][j]; }
  }
  return s;
}
// ค่าไอเกนของเมทริกซ์สมมาตร (Jacobi) เรียงจากมากไปน้อย
export function eigSym(A) {
  const n = A.length, a = A.map(r => [...r]), V = A.map((_, i) => A.map((_, j) => +(i === j)));
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] ** 2;
    if (off < 1e-24) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = V[k][p], y = V[k][q]; V[k][p] = c * x - s * y; V[k][q] = s * x + c * y; }
    }
  }
  const o = a.map((_, i) => i).sort((i, j) => a[j][j] - a[i][i]);
  return { values: o.map(i => a[i][i]), vectors: V.map(r => o.map(i => r[i])) };
}

// ---------- t-test ----------
export function tOne(a, mu = 0) {
  const n = a.length; if (n < 2) err('ต้องมีข้อมูลอย่างน้อย 2 ค่า');
  const d = mean(a) - mu, s = sd(a), se = s / Math.sqrt(n), df = n - 1, t = d / se, h = tCrit(0.05, df) * se;
  if (!(s > 0)) err('ทุกค่าเท่ากันหมด จึงคำนวณ t ไม่ได้');
  return { n, mean: mean(a), sd: s, se, t, df, p: t2p(t, df), diff: d, ci: [d - h, d + h], d: d / s };
}
export function levene(groups) {
  const z = groups.map(g => { const m = mean(g); return g.map(x => Math.abs(x - m)); });
  const r = anova(z); return { F: r.F, df1: r.dfB, df2: r.dfW, p: r.p };
}
export function tInd(a, b) {
  const n1 = a.length, n2 = b.length;
  if (n1 < 2 || n2 < 2) err('แต่ละกลุ่มต้องมีข้อมูลอย่างน้อย 2 ค่า');
  const v1 = variance(a), v2 = variance(b), diff = mean(a) - mean(b);
  if (!(v1 + v2 > 0)) err('ค่าในแต่ละกลุ่มเท่ากันหมด จึงคำนวณ t ไม่ได้');
  const mk = (se, df) => { const t = diff / se, h = tCrit(0.05, df) * se; return { t, df, p: t2p(t, df), diff, se, ci: [diff - h, diff + h] }; };
  const sp = Math.sqrt(((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2)), A = v1 / n1, B = v2 / n2, d = diff / sp;
  return {
    levene: levene([a, b]), equal: mk(sp * Math.sqrt(1 / n1 + 1 / n2), n1 + n2 - 2),
    welch: mk(Math.sqrt(A + B), (A + B) ** 2 / (A * A / (n1 - 1) + B * B / (n2 - 1))), d, g: d * (1 - 3 / (4 * (n1 + n2 - 2) - 1)),
  };
}
export function tPaired(a, b) {
  const r = tOne(a.map((x, i) => x - b[i])), c = pearson(a, b);
  return { ...r, r: c.r, rp: c.p };
}

// ---------- ANOVA ----------
export function anova(groups) {
  const all = groups.flat(), N = all.length, k = groups.length, gm = mean(all);
  if (k < 2) err('ต้องมีอย่างน้อย 2 กลุ่ม');
  if (N - k < 1) err('ข้อมูลน้อยเกินไปสำหรับจำนวนกลุ่มนี้');
  const ssB = sum(groups.map(g => g.length * (mean(g) - gm) ** 2)), ssW = sum(groups.map(ss)), dfB = k - 1, dfW = N - k, msB = ssB / dfB, msW = ssW / dfW, F = msB / msW;
  return { ssB, ssW, ssT: ssB + ssW, dfB, dfW, msB, msW, F, p: fSf(F, dfB, dfW), eta2: ssB / (ssB + ssW), omega2: Math.max(0, (ssB - dfB * msW) / (ssB + ssW + msW)), N, k };
}
export function welchAnova(groups) {
  const k = groups.length, w = groups.map(g => g.length / variance(g)), W = sum(w), mw = sum(groups.map((g, i) => w[i] * mean(g))) / W;
  const A = sum(groups.map((g, i) => w[i] * (mean(g) - mw) ** 2)) / (k - 1), L = sum(groups.map((g, i) => (1 - w[i] / W) ** 2 / (g.length - 1)));
  const F = A / (1 + 2 * (k - 2) / (k * k - 1) * L), df2 = (k * k - 1) / (3 * L);
  return { F, df1: k - 1, df2, p: fSf(F, k - 1, df2) };
}
// method: tukey | lsd | bonferroni | scheffe | games
export function postHoc(groups, method) {
  const a = anova(groups), k = groups.length, m = k * (k - 1) / 2, out = [];
  const crit = method === 'tukey' ? tukeyCrit(0.05, k, a.dfW) / Math.SQRT2 : method === 'scheffe' ? Math.sqrt((k - 1) * fCrit(0.05, k - 1, a.dfW)) : method === 'bonferroni' ? tCrit(0.05 / m, a.dfW) : tCrit(0.05, a.dfW);
  const cache = {};
  for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) {
    if (i === j) continue;
    if (i > j) { const r = cache[j + ',' + i]; out.push({ i, j, diff: -r.diff, se: r.se, p: r.p, ci: [-r.ci[1], -r.ci[0]] }); continue; }
    const gi = groups[i], gj = groups[j], diff = mean(gi) - mean(gj);
    let se, p, h;
    if (method === 'games') {
      const A = variance(gi) / gi.length, B = variance(gj) / gj.length, df = (A + B) ** 2 / (A * A / (gi.length - 1) + B * B / (gj.length - 1));
      se = Math.sqrt(A + B); p = tukeySf(Math.abs(diff) / se * Math.SQRT2, k, df); h = tukeyCrit(0.05, k, df) / Math.SQRT2 * se;
    } else {
      se = Math.sqrt(a.msW * (1 / gi.length + 1 / gj.length)); const t = Math.abs(diff) / se; h = crit * se;
      p = method === 'tukey' ? tukeySf(t * Math.SQRT2, k, a.dfW) : method === 'scheffe' ? fSf(t * t / (k - 1), k - 1, a.dfW) : method === 'bonferroni' ? Math.min(1, m * t2p(t, a.dfW)) : t2p(t, a.dfW);
    }
    const r = { i, j, diff, se, p, ci: [diff - h, diff + h] }; cache[i + ',' + j] = r; out.push(r);
  }
  return out;
}
// GLM Type III: factors = [{name, codes:[index ของระดับ], k}], covs = [{name, x}]
export function glm(y, factors, covs = []) {
  const n = y.length, blocks = [];
  const eff = f => { const c = []; for (let l = 0; l < f.k - 1; l++) c.push(f.codes.map(v => (v === l ? 1 : v === f.k - 1 ? -1 : 0))); return c; };
  covs.forEach(c => blocks.push({ name: c.name, cols: [c.x], cov: true }));
  const E = factors.map(eff), q = factors.length;
  const masks = []; for (let m = 1; m < 1 << q; m++) masks.push(m);
  const bits = m => m.toString(2).split('1').length - 1;
  masks.sort((a, b) => bits(a) - bits(b) || a - b);
  for (const m of masks) {
    const idx = [...Array(q).keys()].filter(i => m >> i & 1);
    let cols = [new Array(n).fill(1)];
    for (const i of idx) cols = cols.flatMap(c => E[i].map(e => e.map((v, r) => v * c[r])));
    blocks.push({ name: idx.map(i => factors[i].name).join(' × '), cols, order: idx.length, idx });
  }
  const fit = bl => {
    const X = [new Array(n).fill(1), ...bl.flatMap(b => b.cols)], XtX = X.map(a => X.map(b => { let s = 0; for (let i = 0; i < n; i++) s += a[i] * b[i]; return s; }));
    const inv = invert(XtX); if (!inv) return null;
    const Xy = X.map(a => { let s = 0; for (let i = 0; i < n; i++) s += a[i] * y[i]; return s; }), b = inv.map(r => sum(r.map((v, i) => v * Xy[i])));
    let rss = 0; const res = []; for (let i = 0; i < n; i++) { let p = 0; for (let j = 0; j < b.length; j++) p += b[j] * X[j][i]; res.push(y[i] - p); rss += (y[i] - p) ** 2; }
    return { rss, b, inv, p: b.length, res };
  };
  const full = fit(blocks);
  if (!full) err('บางช่องของการจับคู่กลุ่มไม่มีข้อมูล หรือตัวแปรซ้ำซ้อนกัน จึงประมาณค่าไม่ได้ ลองรวมกลุ่มที่เล็กมากก่อน');
  const dfE = n - full.p; if (dfE < 1) err('ข้อมูลน้อยเกินไปสำหรับโมเดลนี้');
  const msE = full.rss / dfE, ssT = ss(y);
  const row = (name, S, df) => { const F = S / df / msE; return { name, ss: S, df, ms: S / df, F, p: fSf(F, df, dfE), pes: S / (S + full.rss) }; };
  const terms = blocks.map(b => ({ ...row(b.name, fit(blocks.filter(x => x !== b)).rss - full.rss, b.cols.length), order: b.order, cov: !!b.cov }));
  return { terms, model: row('model', ssT - full.rss, full.p - 1), intercept: row('intercept', full.b[0] ** 2 / full.inv[0][0], 1), ssE: full.rss, dfE, msE, ssT, n, r2: 1 - full.rss / ssT, adjR2: 1 - (full.rss / dfE) / (ssT / (n - 1)), resid: full.res };
}
// วัดซ้ำ: cols = [ครั้งที่ 1, ครั้งที่ 2, ...] แต่ละตัวยาวเท่ากัน
export function rmAnova(cols) {
  const k = cols.length, n = cols[0].length; if (k < 2 || n < 2) err('ต้องมีอย่างน้อย 2 ครั้ง และ 2 ราย');
  const all = cols.flat(), gm = mean(all), ssA = n * sum(cols.map(c => (mean(c) - gm) ** 2));
  const subj = cols[0].map((_, i) => mean(cols.map(c => c[i]))), ssS = k * sum(subj.map(m => (m - gm) ** 2)), ssE = ss(all) - ssA - ssS;
  const df1 = k - 1, df2 = (k - 1) * (n - 1), F = (ssA / df1) / (ssE / df2);
  const S = cols.map(a => cols.map(b => cov(a, b))), C = []; // orthonormal contrasts (Helmert)
  for (let i = 1; i < k; i++) { const v = new Array(k).fill(0); for (let j = 0; j < i; j++) v[j] = 1; v[i] = -i; const l = Math.sqrt(i * i + i); C.push(v.map(x => x / l)); }
  const T = mul(mul(C, S), transpose(C)), p = k - 1, tr = sum(T.map((r, i) => r[i])), tr2 = sum(T.flat().map(x => x * x));
  const gg = Math.min(1, tr * tr / (p * tr2)), hf = Math.min(1, (n * p * gg - 2) / (p * (n - 1 - p * gg)));
  let mauchly = null;
  if (k > 2 && n > p) {
    const lw = logDet(T) - p * Math.log(tr / p), d = n - 1, rho = 1 - (2 * p * p + p + 2) / (6 * p * d), f = p * (p + 1) / 2 - 1, z = -d * rho * lw;
    const w2 = (p + 2) * (p - 1) * (p - 2) * (2 * p ** 3 + 6 * p * p + 3 * p + 2) / (288 * (d * p * rho) ** 2), P1 = chi2Sf(z, f);
    mauchly = { W: Math.exp(lw), chi2: z, df: f, p: P1 + w2 * (chi2Sf(z, f + 4) - P1) };
  }
  const row = e => ({ df1: df1 * e, df2: df2 * e, p: fSf(F, df1 * e, df2 * e) });
  return { ssA, ssE, ssS, df1, df2, F, p: fSf(F, df1, df2), gg, hf, lb: 1 / p, rows: { none: row(1), gg: row(gg), hf: row(hf) }, pes: ssA / (ssA + ssE), mauchly, n, k };
}

// ---------- สหสัมพันธ์ ----------
export function cov(a, b) { const ma = mean(a), mb = mean(b); let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - ma) * (b[i] - mb); return s / (a.length - 1); }
export function pearson(a, b) {
  const n = a.length; if (n < 3) return { r: NaN, p: NaN, n };
  const r = Math.max(-1, Math.min(1, cov(a, b) / Math.sqrt(variance(a) * variance(b))));
  return { r, n, p: Math.abs(r) === 1 ? 0 : t2p(r * Math.sqrt((n - 2) / (1 - r * r)), n - 2) };
}
export function ranks(a) {
  const o = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]), r = new Array(a.length), ties = [];
  for (let i = 0; i < o.length;) { let j = i; while (j < o.length && o[j][0] === o[i][0]) j++; for (let k = i; k < j; k++) r[o[k][1]] = (i + j + 1) / 2; if (j - i > 1) ties.push(j - i); i = j; }
  return { r, ties };
}
export const spearman = (a, b) => pearson(ranks(a).r, ranks(b).r);
export function kendall(a, b) {
  const n = a.length; if (n < 3) return { r: NaN, p: NaN, n };
  let S = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) S += Math.sign(a[i] - a[j]) * Math.sign(b[i] - b[j]);
  const T = ranks(a).ties, U = ranks(b).ties, n0 = n * (n - 1) / 2, f = (t, g) => sum(t.map(g));
  const n1 = f(T, t => t * (t - 1) / 2), n2 = f(U, t => t * (t - 1) / 2);
  const v = (n * (n - 1) * (2 * n + 5) - f(T, t => t * (t - 1) * (2 * t + 5)) - f(U, t => t * (t - 1) * (2 * t + 5))) / 18
    + f(T, t => t * (t - 1)) * f(U, t => t * (t - 1)) / (2 * n * (n - 1)) + (n > 2 ? f(T, t => t * (t - 1) * (t - 2)) * f(U, t => t * (t - 1) * (t - 2)) / (9 * n * (n - 1) * (n - 2)) : 0);
  return { r: S / Math.sqrt((n0 - n1) * (n0 - n2)), n, p: z2p(S / Math.sqrt(v)) };
}
export function partial(a, b, ctrl) {
  const V = [a, b, ...ctrl], n = a.length, R = V.map(x => V.map(y => pearson(x, y).r)), P = invert(R);
  if (!P) err('ตัวแปรควบคุมซ้ำซ้อนกัน จึงคำนวณไม่ได้');
  const r = -P[0][1] / Math.sqrt(P[0][0] * P[1][1]), df = n - 2 - ctrl.length;
  return { r, df, p: t2p(r * Math.sqrt(df / (1 - r * r)), df) };
}

// ---------- ถดถอย ----------
export function ols(y, X) { // X = [คอลัมน์...]
  const n = y.length, k = X.length, df = n - k - 1; if (df < 1) err('จำนวนตัวอย่างต้องมากกว่าจำนวนตัวแปรอิสระอย่างน้อย 2');
  const my = mean(y), ssT = ss(y), sx = X.map(sd), sy = sd(y);
  if (!(sy > 0)) err('ตัวแปรตามมีค่าเดียวทั้งหมด');
  if (sx.some(s => !(s > 0))) err('มีตัวแปรอิสระที่มีค่าเดียวทั้งหมด ให้นำออกก่อน');
  const mx = X.map(mean), R = X.map((a, i) => X.map((b, j) => (i === j ? 1 : pearson(a, b).r))), ry = X.map(a => pearson(a, y).r), Ri = invert(R);
  if (!Ri) err('ตัวแปรอิสระซ้ำซ้อนกันสมบูรณ์ (เช่น ใส่ทั้งคะแนนรวมและข้อย่อย) ให้นำบางตัวออก');
  const beta = Ri.map(r => sum(r.map((v, i) => v * ry[i]))), b = beta.map((v, i) => v * sy / sx[i]), b0 = my - sum(b.map((v, i) => v * mx[i]));
  const pred = y.map((_, i) => b0 + sum(b.map((v, j) => v * X[j][i]))), res = y.map((v, i) => v - pred[i]), ssE = sum(res.map(e => e * e)), ssR = ssT - ssE, mse = ssE / df;
  const tc = tCrit(0.05, df), one = (B, se) => { const t = B / se; return { B, se, t, p: t2p(t, df), ci: [B - tc * se, B + tc * se] }; };
  const Sinv = Ri.map((r, i) => r.map((v, j) => v / (sx[i] * sx[j] * (n - 1))));
  let q = 1 / n; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) q += mx[i] * mx[j] * Sinv[i][j];
  let dw = 0; for (let i = 1; i < n; i++) dw += (res[i] - res[i - 1]) ** 2;
  const F = (ssR / k) / mse, r2 = ssR / ssT;
  return { n, k, df, R: Math.sqrt(r2), r2, adjR2: 1 - (1 - r2) * (n - 1) / df, see: Math.sqrt(mse), ssR, ssE, ssT, msR: ssR / k, mse, F, p: fSf(F, k, df), dw: dw / ssE,
    coef: [one(b0, Math.sqrt(mse * q)), ...b.map((v, i) => ({ ...one(v, Math.sqrt(mse * Sinv[i][i])), beta: beta[i], tol: 1 / Ri[i][i], vif: Ri[i][i] }))], pred, res };
}
// method: stepwise | backward คืนลำดับขั้น แต่ละขั้นคือรายการตัวแปรในสมการ
export function selectVars(y, X, method, pin = 0.05, pout = 0.1) {
  let cur = method === 'backward' ? X.map((_, i) => i) : []; const steps = method === 'backward' ? [{ vars: [...cur] }] : [];
  for (let guard = 0; guard < 4 * X.length + 4; guard++) {
    let changed = false;
    if (cur.length) {
      const f = ols(y, cur.map(i => X[i])); let w = -1, wp = pout;
      cur.forEach((v, i) => { const p = f.coef[i + 1].p; if (p >= wp) { wp = p; w = i; } });
      if (w >= 0) { const [o] = cur.splice(w, 1); steps.push({ vars: [...cur], removed: o }); changed = true; }
    }
    if (!changed && method === 'stepwise') {
      let best = -1, bp = pin;
      for (let i = 0; i < X.length; i++) if (!cur.includes(i)) { let p; try { const f = ols(y, [...cur, i].map(j => X[j])); p = f.coef[cur.length + 1].p; } catch { continue; } if (p < bp) { bp = p; best = i; } }
      if (best >= 0) { cur.push(best); steps.push({ vars: [...cur], entered: best }); changed = true; }
    }
    if (!changed) break;
  }
  return steps;
}
export function logistic(y, X) { // y เป็น 0/1
  const n = y.length, D = [new Array(n).fill(1), ...X], k = D.length, n1 = sum(y);
  if (!n1 || n1 === n) err('ตัวแปรตามต้องมีทั้งสองค่า');
  if (n <= k) err('ข้อมูลน้อยเกินไปสำหรับจำนวนตัวแปรนี้');
  const LL = P => { let s = 0; for (let i = 0; i < n; i++) s += y[i] ? Math.log(P[i]) : Math.log1p(-P[i]); return s; };
  const prob = b => y.map((_, i) => { let e = 0; for (let j = 0; j < k; j++) e += b[j] * D[j][i]; return Math.min(1 - 1e-15, Math.max(1e-15, 1 / (1 + Math.exp(-e)))); });
  let b = new Array(k).fill(0), P = prob(b), ll = LL(P), V, it = 0, ok = false;
  for (it = 1; it <= 50; it++) {
    const H = D.map(a => D.map(c => { let s = 0; for (let i = 0; i < n; i++) s += a[i] * c[i] * P[i] * (1 - P[i]); return s; })); V = invert(H);
    if (!V) break;
    const g = D.map(a => { let s = 0; for (let i = 0; i < n; i++) s += a[i] * (y[i] - P[i]); return s; }), step = V.map(r => sum(r.map((v, i) => v * g[i])));
    b = b.map((v, i) => v + step[i]); P = prob(b); const l2 = LL(P); if (Math.abs(l2 - ll) < 1e-11) { ll = l2; ok = true; break; } ll = l2;
  }
  if (!V || !ok || ll > -1e-6) err('โมเดลไม่ลู่เข้า: ตัวแปรอิสระอาจแยกสองกลุ่มได้สมบูรณ์ หรือซ้ำซ้อนกัน ลองตัดตัวแปรบางตัวออก');
  const H = D.map(a => D.map(c => { let s = 0; for (let i = 0; i < n; i++) s += a[i] * c[i] * P[i] * (1 - P[i]); return s; })); V = invert(H);
  const p1 = n1 / n, ll0 = n1 * Math.log(p1) + (n - n1) * Math.log(1 - p1), G = 2 * (ll - ll0), cs = 1 - Math.exp(-G / n);
  const coef = b.map((B, i) => { const se = Math.sqrt(V[i][i]), w = (B / se) ** 2; return { B, se, wald: w, p: chi2Sf(w, 1), or: Math.exp(B), ci: [Math.exp(B - 1.959963984540054 * se), Math.exp(B + 1.959963984540054 * se)] }; });
  const t = [[0, 0], [0, 0]]; y.forEach((v, i) => t[v][+(P[i] >= 0.5)]++);
  // Hosmer-Lemeshow: แบ่ง 10 กลุ่ม ไม่แยกค่าซ้ำ
  const o = P.map((p, i) => [p, y[i]]).sort((a, c) => a[0] - c[0]), gs = []; let cur = [], left = n, gl = 10;
  for (let i = 0; i < n; i++) { cur.push(o[i]); if (i === n - 1 || (cur.length >= Math.round(left / gl) && o[i + 1][0] - o[i][0] > 1e-12)) { gs.push(cur); left -= cur.length; gl = Math.max(1, gl - 1); cur = []; } }
  let hl = 0; for (const g of gs) { const e = sum(g.map(x => x[0])), ob = sum(g.map(x => x[1])), m = g.length; hl += (ob - e) ** 2 / (e * (1 - e / m)); }
  return { n, n1, coef, ll2: -2 * ll, ll20: -2 * ll0, chi2: G, df: k - 1, p: chi2Sf(G, k - 1), coxSnell: cs, nagelkerke: cs / (1 - Math.exp(2 * ll0 / n)), table: t, acc: (t[0][0] + t[1][1]) / n, iter: it, hl: gs.length > 2 ? { chi2: hl, df: gs.length - 2, p: chi2Sf(hl, gs.length - 2) } : null, P };
}

// ---------- ไคสแควร์ ----------
export function crosstab(a, b) { // a, b = index ของระดับ
  const r = Math.max(...a) + 1, c = Math.max(...b) + 1, O = Array.from({ length: r }, () => new Array(c).fill(0)); a.forEach((v, i) => O[v][b[i]]++); return O;
}
const lchoose = (n, k) => lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1);
export function chi2Table(O, rowScore, colScore) {
  const R = O.map(sum), C = transpose(O).map(sum), N = sum(R), E = O.map((r, i) => r.map((_, j) => R[i] * C[j] / N)), df = (R.length - 1) * (C.length - 1);
  if (df < 1) err('แต่ละตัวแปรต้องมีอย่างน้อย 2 กลุ่ม');
  let x = 0, g = 0, low = 0, minE = Infinity;
  O.forEach((r, i) => r.forEach((o, j) => { const e = E[i][j]; x += (o - e) ** 2 / e; if (o) g += 2 * o * Math.log(o / e); if (e < 5) low++; minE = Math.min(minE, e); }));
  const out = { N, R, C, E, chi2: x, df, p: chi2Sf(x, df), lr: g, lrp: chi2Sf(g, df), low, cells: R.length * C.length, minE, phi: Math.sqrt(x / N), v: Math.sqrt(x / (N * Math.min(R.length - 1, C.length - 1))), cc: Math.sqrt(x / (x + N)),
    adj: O.map((r, i) => r.map((o, j) => (o - E[i][j]) / Math.sqrt(E[i][j] * (1 - R[i] / N) * (1 - C[j] / N)))) };
  if (rowScore && colScore) { const u = [], w = []; O.forEach((r, i) => r.forEach((o, j) => { for (let q = 0; q < o; q++) { u.push(rowScore[i]); w.push(colScore[j]); } })); const rr = pearson(u, w).r; out.lbl = (N - 1) * rr * rr; out.lblp = chi2Sf(out.lbl, 1); }
  if (R.length === 2 && C.length === 2) {
    const [[a, b], [c, d]] = O, y = N * Math.max(0, Math.abs(a * d - b * c) - N / 2) ** 2 / (R[0] * R[1] * C[0] * C[1]);
    out.yates = y; out.yatesp = chi2Sf(y, 1);
    const pr = k => Math.exp(lchoose(R[0], k) + lchoose(R[1], C[0] - k) - lchoose(N, C[0])), p0 = pr(a); let p2 = 0, le = 0, ge = 0;
    for (let k = Math.max(0, C[0] - R[1]); k <= Math.min(R[0], C[0]); k++) { const q = pr(k); if (q <= p0 * (1 + 1e-7)) p2 += q; if (k <= a) le += q; if (k >= a) ge += q; }
    out.fisher2 = Math.min(1, p2); out.fisher1 = Math.min(1, le, ge);
    if (a && b && c && d) { const or = a * d / (b * c), s = Math.sqrt(1 / a + 1 / b + 1 / c + 1 / d); out.or = or; out.orci = [Math.exp(Math.log(or) - 1.959963984540054 * s), Math.exp(Math.log(or) + 1.959963984540054 * s)]; }
  }
  return out;
}
export function chi2Gof(O, prop) { const N = sum(O), s = sum(prop), E = prop.map(p => N * p / s), x = sum(O.map((o, i) => (o - E[i]) ** 2 / E[i])); return { E, chi2: x, df: O.length - 1, p: chi2Sf(x, O.length - 1), low: E.filter(e => e < 5).length }; }

// ---------- ไม่อิงพารามิเตอร์ ----------
const tieSum = t => sum(t.map(v => v ** 3 - v));
export function mannWhitney(a, b) {
  const n1 = a.length, n2 = b.length, N = n1 + n2; if (!n1 || !n2) err('ต้องมีข้อมูลทั้งสองกลุ่ม');
  const { r, ties } = ranks([...a, ...b]), R1 = sum(r.slice(0, n1)), R2 = sum(r.slice(n1)), U1 = R1 - n1 * (n1 + 1) / 2, U = Math.min(U1, n1 * n2 - U1);
  const s = Math.sqrt(n1 * n2 / 12 * (N + 1 - tieSum(ties) / (N * (N - 1)))), z = (U - n1 * n2 / 2) / s;
  let exact = null;
  if (n1 * n2 <= 400 && !ties.length) { // นับจำนวนวิธีด้วย DP
    const mx = n1 * n2, f = Array.from({ length: n1 + 1 }, () => new Float64Array(mx + 1)); f[0][0] = 1;
    for (let j = 1; j <= N; j++) for (let i = Math.min(j, n1); i >= 1; i--) for (let u = mx; u >= 0; u--) { const q = u - (j - i); if (q >= 0) f[i][u] += f[i - 1][q]; }
    let c = 0; for (let u = 0; u <= U; u++) c += f[n1][u]; exact = Math.min(1, 2 * c / Math.exp(lchoose(N, n1)));
  }
  return { n1, n2, R1, R2, mr1: R1 / n1, mr2: R2 / n2, U, W: n1 <= n2 ? R1 : R2, z, p: z2p(z), exact, r: Math.abs(z) / Math.sqrt(N) };
}
export function wilcoxon(a, b) { // ผลต่าง b - a
  const d = b.map((x, i) => x - a[i]), nz = d.filter(x => x !== 0), n = nz.length; if (!n) err('ทุกคู่มีค่าเท่ากัน จึงทดสอบไม่ได้');
  const { r, ties } = ranks(nz.map(Math.abs)); let P = 0, M = 0, np = 0, nm = 0; nz.forEach((x, i) => { if (x > 0) { P += r[i]; np++; } else { M += r[i]; nm++; } });
  const T = Math.min(P, M), s = Math.sqrt(n * (n + 1) * (2 * n + 1) / 24 - tieSum(ties) / 48), z = (T - n * (n + 1) / 4) / s;
  return { n: d.length, np, nm, n0: d.length - n, P, M, z, p: z2p(z), r: Math.abs(z) / Math.sqrt(n), plus: P >= M };
}
export function kruskal(groups) {
  const all = groups.flat(), N = all.length, k = groups.length, { r, ties } = ranks(all); let p = 0; const mr = [], ns = groups.map(g => g.length); let H = 0;
  for (const g of groups) { const S = sum(r.slice(p, p + g.length)); mr.push(S / g.length); H += S * S / g.length; p += g.length; }
  const C = 1 - tieSum(ties) / (N ** 3 - N); H = (12 / (N * (N + 1)) * H - 3 * (N + 1)) / C; const m = k * (k - 1) / 2, pairs = [];
  for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) { const se = Math.sqrt((N * (N + 1) / 12 - tieSum(ties) / (12 * (N - 1))) * (1 / ns[i] + 1 / ns[j])), z = (mr[i] - mr[j]) / se, q = z2p(z); pairs.push({ i, j, diff: mr[i] - mr[j], se, z, p: q, adj: Math.min(1, q * m) }); }
  return { H, df: k - 1, p: chi2Sf(H, k - 1), mr, ns, pairs, N, eps2: H / (N - 1) };
}
export function friedman(cols) {
  const k = cols.length, n = cols[0].length, S = new Array(k).fill(0); let T = 0;
  for (let i = 0; i < n; i++) { const { r, ties } = ranks(cols.map(c => c[i])); r.forEach((v, j) => { S[j] += v; }); T += tieSum(ties); }
  const num = 12 * sum(S.map(v => v * v)) / (n * k * (k + 1)) - 3 * n * (k + 1), x = num / (1 - T / (n * k * (k * k - 1)));
  return { chi2: x, df: k - 1, p: chi2Sf(x, k - 1), mr: S.map(v => v / n), n, W: x / (n * (k - 1)) };
}

// ---------- ความเชื่อมั่นและองค์ประกอบ ----------
export function cronbach(items) {
  const k = items.length, n = items[0].length; if (k < 2) err('ต้องเลือกอย่างน้อย 2 ข้อ'); if (n < 2) err('ข้อมูลครบทุกข้อมีไม่ถึง 2 ราย');
  const v = items.map(variance), tot = items[0].map((_, i) => sum(items.map(c => c[i]))), vt = variance(tot), al = (kk, sv, t) => kk / (kk - 1) * (1 - sv / t), sv = sum(v);
  const flat = v.findIndex(x => !(x > 0)); if (flat >= 0) pearson(items[flat], items[flat ? 0 : 1]); // ข้อที่ตอบเหมือนกันทุกคน ให้แจ้งข้อผิดพลาดเดียวกับสหสัมพันธ์
  const m0 = items.map(mean), s0 = v.map(Math.sqrt), rb = (variance(tot.map((_, i) => sum(items.map((c, j) => (c[i] - m0[j]) / s0[j])))) - k) / (k * (k - 1)); // ค่าเฉลี่ยสหสัมพันธ์ทุกคู่ จากความแปรปรวนของผลรวมคะแนนมาตรฐาน
  return { n, k, alpha: al(k, sv, vt), std: k * rb / (1 + (k - 1) * rb), meanR: rb, total: { mean: mean(tot), variance: vt, sd: Math.sqrt(vt) },
    items: items.map((a, i) => { const rest = tot.map((t, q) => t - a[q]), vr = variance(rest); return { mean: mean(a), sd: Math.sqrt(v[i]), delMean: mean(rest), delVar: vr, citc: pearson(a, rest).r, delAlpha: k > 2 ? al(k - 1, sv - v[i], vr) : NaN }; }) };
}
export function varimax(L) {
  const p = L.length, m = L[0].length, h = L.map(r => Math.sqrt(sum(r.map(x => x * x))) || 1), A = L.map((r, i) => r.map(x => x / h[i])); if (m < 2) return L;
  for (let it = 0; it < 500; it++) {
    let mx = 0;
    for (let a = 0; a < m; a++) for (let b = a + 1; b < m; b++) {
      let sA = 0, sB = 0, sC = 0, sD = 0; for (const r of A) { const u = r[a] ** 2 - r[b] ** 2, v = 2 * r[a] * r[b]; sA += u; sB += v; sC += u * u - v * v; sD += 2 * u * v; }
      const th = Math.atan2(sD - 2 * sA * sB / p, sC - (sA * sA - sB * sB) / p) / 4; mx = Math.max(mx, Math.abs(th)); const c = Math.cos(th), s = Math.sin(th);
      for (const r of A) { const x = r[a], y = r[b]; r[a] = c * x + s * y; r[b] = -s * x + c * y; }
    }
    if (mx < 1e-9) break;
  }
  return A.map((r, i) => r.map(x => x * h[i]));
}
// method: pca | paf, nf: 0 = ใช้ค่าไอเกนมากกว่า 1
export function factor(items, { method = 'pca', nf = 0, rotate = true } = {}) {
  const k = items.length, n = items[0].length; if (k < 3) err('ต้องเลือกอย่างน้อย 3 ข้อ'); if (n <= k) err('จำนวนตัวอย่างต้องมากกว่าจำนวนข้อ');
  if (items.some(c => !(variance(c) > 0))) err('มีข้อที่ทุกคนตอบเหมือนกันหมด ให้นำออกก่อน');
  const R = items.map((a, i) => items.map((b, j) => (i === j ? 1 : pearson(a, b).r))), Ri = invert(R); if (!Ri) err('บางข้อซ้ำกันสมบูรณ์ จึงวิเคราะห์ไม่ได้');
  let r2 = 0, q2 = 0; const msa = R.map((_, i) => { let r = 0, q = 0; for (let j = 0; j < k; j++) if (i !== j) { r += R[i][j] ** 2; q += Ri[i][j] ** 2 / (Ri[i][i] * Ri[j][j]); } r2 += r; q2 += q; return r / (r + q); });
  const chi = -(n - 1 - (2 * k + 5) / 6) * logDet(R), df = k * (k - 1) / 2, e0 = eigSym(R), m = nf || Math.max(1, e0.values.filter(v => v > 1).length); if (m >= k) err('จำนวนองค์ประกอบต้องน้อยกว่าจำนวนข้อ');
  const load = e => e.vectors.map(r => r.slice(0, m).map((v, j) => v * Math.sqrt(Math.max(0, e.values[j])))), h2of = L => L.map(r => sum(r.map(x => x * x)));
  let L, init = R.map(() => 1), h2, iter = 0;
  if (method === 'pca') { L = load(e0); h2 = h2of(L); } else {
    init = Ri.map((r, i) => 1 - 1 / r[i]); h2 = [...init];
    for (iter = 1; iter <= 1000; iter++) { const e = eigSym(R.map((r, i) => r.map((v, j) => (i === j ? h2[i] : v)))); L = load(e); const nh = h2of(L), d = Math.max(...nh.map((v, i) => Math.abs(v - h2[i]))); h2 = nh; if (h2.some(v => v > 1)) err('การสกัดแบบ PAF ไม่ลู่เข้า (communality เกิน 1) ลองลดจำนวนองค์ประกอบ หรือใช้ PCA'); if (d < 1e-6) break; }
  }
  const flip = A => { const s = A[0].map((_, j) => (sum(A.map(r => r[j])) < 0 ? -1 : 1)); return A.map(r => r.map((v, j) => v * s[j])); }, ssl = A => A[0].map((_, j) => sum(A.map(r => r[j] ** 2)));
  L = flip(L); let Lr = null; if (rotate && m > 1) { Lr = flip(varimax(L)); const o = ssl(Lr).map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).map(x => x[1]); Lr = Lr.map(r => o.map(i => r[i])); }
  return { n, k, m, R, kmo: r2 / (r2 + q2), msa, bartlett: { chi2: chi, df, p: chi2Sf(chi, df) }, eig: e0.values, init, h2, load: L, rotated: Lr, ss: ssl(L), ssRot: Lr && ssl(Lr), iter };
}
