// การแจกแจงความน่าจะเป็น: normal, t, F, chi-square, studentized range
const LG = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];

export function lgamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
  x -= 1;
  let a = 0.99999999999980993;
  LG.forEach((c, i) => { a += c / (x + i + 1); });
  const t = x + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

// regularized upper incomplete gamma Q(a,x)
export function gammaQ(a, x) {
  if (!(x > 0)) return 1;
  const pre = Math.exp(-x + a * Math.log(x) - lgamma(a));
  if (x < a + 1) {
    let term = 1 / a, sum = term;
    for (let n = 1; n < 5000; n++) { term *= x / (a + n); sum += term; if (term < sum * 1e-17) break; }
    return 1 - sum * pre;
  }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
  for (let i = 1; i < 5000; i++) {
    const an = -i * (i - a); b += 2;
    d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300;
    c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d; const del = d * c; h *= del;
    if (Math.abs(del - 1) < 1e-16) break;
  }
  return pre * h;
}

// regularized incomplete beta I_x(a,b)
export function betaI(a, b, x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const pre = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log1p(-x));
  const cf = (a, b, x) => {
    let c = 1, d = 1 - (a + b) * x / (a + 1);
    if (Math.abs(d) < 1e-300) d = 1e-300;
    d = 1 / d; let h = d;
    for (let m = 1; m < 5000; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((a - 1 + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < 1e-300) d = 1e-300;
      c = 1 + aa / c; if (Math.abs(c) < 1e-300) c = 1e-300;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + 1 + m2));
      d = 1 + aa * d; if (Math.abs(d) < 1e-300) d = 1e-300;
      c = 1 + aa / c; if (Math.abs(c) < 1e-300) c = 1e-300;
      d = 1 / d; const del = d * c; h *= del;
      if (Math.abs(del - 1) < 1e-16) break;
    }
    return h;
  };
  return x < (a + 1) / (a + b + 2) ? pre * cf(a, b, x) / a : 1 - pre * cf(b, a, 1 - x) / b;
}

const phi = z => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
export function normCdf(z) {
  if (z < -5) return normSf(-z);
  if (z > 5) return 1 - normSf(z);
  let s = z, t = z;
  for (let i = 3; i < 400; i += 2) { t *= z * z / i; s += t; if (Math.abs(t) < 1e-17) break; }
  return 0.5 + s * phi(z);
}
export function normSf(z) {
  if (z <= 5) return 1 - normCdf(z);
  let f = z;
  for (let k = 60; k > 0; k--) f = z + k / f;
  return phi(z) / f;
}
export function normInv(p) {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  let lo = -38, hi = 38;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (normCdf(m) < p) lo = m; else hi = m; }
  let x = (lo + hi) / 2;
  for (let i = 0; i < 3; i++) { const d = phi(x); if (d > 1e-290) x -= (normCdf(x) - p) / d; }
  return x;
}
export const z2p = z => Math.min(1, 2 * normSf(Math.abs(z)));
export const chi2Sf = (x, df) => (df > 0 ? gammaQ(df / 2, x / 2) : NaN);
export const fSf = (f, a, b) => (!(f >= 0) ? NaN : f === Infinity ? 0 : betaI(b / 2, a / 2, b / (b + a * f)));
export const t2p = (t, df) => (!isFinite(t) ? (isNaN(t) ? NaN : 0) : betaI(df / 2, 0.5, df / (df + t * t)));
// ค่าวิกฤต t สองหาง เช่น tCrit(.05, 20) = 2.086
export function tCrit(alpha, df) {
  let lo = 0, hi = 1;
  while (t2p(hi, df) > alpha) hi *= 2;
  for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2; if (t2p(m, df) > alpha) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

// Gauss-Legendre 16 จุด
const GX = [0.0950125098376374, 0.2816035507792589, 0.4580167776572274, 0.6178762444026438, 0.755404408355003, 0.8656312023878318, 0.9445750230732326, 0.9894009349916499];
const GW = [0.1894506104550685, 0.1826034150449236, 0.1691565193950025, 0.1495959888165767, 0.1246289712555339, 0.0951585116824928, 0.0622535239386479, 0.0271524594117541];
function gauss(f, a, b, parts) {
  const h = (b - a) / parts; let s = 0;
  for (let i = 0; i < parts; i++) {
    const m = a + h * (i + 0.5);
    for (let j = 0; j < 8; j++) s += GW[j] * (f(m + GX[j] * h / 2) + f(m - GX[j] * h / 2));
  }
  return s * h / 2;
}
const rangeCdf = (w, k) => (w <= 0 ? 0 : Math.min(1, k * gauss(z => phi(z) * Math.pow(Math.max(0, normCdf(z) - normCdf(z - w)), k - 1), -8, 8 + Math.min(w, 8), 8)));
// P(Q > q) ของ studentized range
export function tukeySf(q, k, df) {
  if (!(q > 0)) return 1;
  if (df > 5000) return Math.max(0, 1 - rangeCdf(q, k));
  const c = Math.log(2) + (df / 2) * Math.log(df / 2) - lgamma(df / 2);
  const dens = s => Math.exp(c + (df - 1) * Math.log(s) - df * s * s / 2);
  const sd = 1 / Math.sqrt(2 * df), lo = Math.max(1e-9, 1 - 9 * sd), hi = 1 + 10 * sd;
  return Math.min(1, Math.max(0, 1 - gauss(s => dens(s) * rangeCdf(q * s, k), lo, hi, df < 5 ? 12 : 6)));
}
export function tukeyCrit(alpha, k, df) {
  let lo = 0, hi = 8;
  while (tukeySf(hi, k, df) > alpha && hi < 1e4) hi *= 2;
  for (let i = 0; i < 34; i++) { const m = (lo + hi) / 2; if (tukeySf(m, k, df) > alpha) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export function fCrit(alpha, a, b) {
  let lo = 0, hi = 4;
  while (fSf(hi, a, b) > alpha) hi *= 2;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (fSf(m, a, b) > alpha) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
