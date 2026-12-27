// ฟิสิกส์ ด่าน และบอท ไม่แตะ DOM เลย จึงรันทดสอบใน Node ได้
export const R = 1.5;            // รัศมีกระด้ง
export const LV = { easy: { hit: 1.08, sp: .55 }, hard: { hit: 1.18, sp: .75 } };   // รัศมีที่ใช้ชน (เล็กกว่าภาพ ให้อภัยผู้เล่น) กับความเร็วทุเรียน
const TAU = Math.PI * 2;
const DRAG = 0.9, FORCE = 6.2, CRAWL = 3.6, GAP = 0.74;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const wrap = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };

// จุดบนเส้นกลางคลอง: x, z, ความสูง, ความกว้าง, มีขอบกั้นไหม, กระแสน้ำ (+ ไปข้างหน้า)
const P = [
  [0, 10, 0, 13, 1, 0], [0, 0, 0, 13, 1, 0], [0, -14, 0, 12, 1, 0], [0, -27, 0, 8.5, 1, 0],
  [3, -39, 0, 8, 1, 0], [10, -50, 0, 7.5, 0, 0], [18, -61, 0, 7.5, 0, 0], [20, -73, 0, 8, 0, 0], [14, -85, 0, 8.5, 0, 0],
  [6, -96, 0, 10, 1, 0], [4, -107, 1, 9.5, 0, -1], [4, -121, 4, 9.5, 0, -1.4], [4, -136, 7, 9.5, 0, -1], [4, -147, 7.5, 11, 1, 0],
  [-3, -158, 7.5, 7.5, 0, 0], [-14, -166, 7.5, 7.5, 0, 0], [-25, -174, 7.5, 13, 0, 0], [-29, -186, 7.5, 13, 0, 0], [-26, -199, 7.5, 7.5, 0, 0],
  [-18, -210, 7.5, 10, 1, 0], [-8, -220, 6.5, 8.5, 0, 1.5], [0, -232, 3.5, 8.5, 0, 2.1], [4, -246, .5, 9, 0, 1.5], [4, -258, 0, 12, 1, 0],
  [4, -270, 0, 13, 1, 0], [4, -286, 0, 13, 1, 0],
];

export const track = (() => {
  const T = [], N = 14;
  const cr = (a, b, c, d, u) => .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]];
    for (let k = 0; k < N; k++) {
      const u = k / N, lin = j => b[j] + (c[j] - b[j]) * u;
      T.push({ x: cr(a[0], b[0], c[0], d[0], u), z: cr(a[1], b[1], c[1], d[1], u), y: lin(2), h: lin(3) / 2, wall: b[4] && c[4] ? 1 : 0, flow: lin(5) });
    }
  }
  let s = 0;
  T.forEach((p, i) => {
    const q = T[Math.min(T.length - 1, i + 1)], o = T[Math.max(0, i - 1)], l = Math.hypot(q.x - o.x, q.z - o.z);
    p.tx = (q.x - o.x) / l; p.tz = (q.z - o.z) / l;
    if (i) s += Math.hypot(p.x - o.x, p.z - o.z);
    p.s = s;
  });
  return T;
})();
export const LEN = track.at(-1).s;
const atZ = z => track.reduce((b, p, i) => Math.abs(p.z - z) < Math.abs(track[b].z - z) ? i : b, 0);
export const idxAtS = s => { let lo = 0, hi = track.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; track[m].s < s ? lo = m + 1 : hi = m; } return lo; };
export const cps = [0, -36, -96, -147, -210].map(atZ);
export const FINISH = atZ(-272);

// สิ่งกีดขวางทุกชิ้นเป็นฟังก์ชันของเวลาอย่างเดียว ทุกเครื่องจึงวาดตรงกันโดยไม่ต้องส่งตำแหน่ง
export const obstacles = [
  { k: 'roll', z: -55, amp: 2.9, per: 5.4, ph: 0, r: .9 },
  { k: 'roll', z: -67, amp: 3.1, per: 4.8, ph: 2, r: .9, hard: 1 },
  { k: 'roll', z: -79, amp: 3.3, per: 4.2, ph: 4, r: 1 },
  { k: 'arc', z: -114, r: 4.5, span: 3.4, sp: .8, ph: 0 },
  { k: 'arc', z: -131, r: 4.5, span: 3.4, sp: -.8, ph: 2 },
  { k: 'spin', z: -180, len: 3.3, sp: .85, ph: .4 },
  { k: 'peg', z: -195, lat: -3.2, r: .8 },
  { k: 'peg', z: -162, lat: 3.1, r: .8, hard: 1 },
  { k: 'roll', z: -224, amp: 3.2, per: 4.4, ph: 1, r: .95 },
  { k: 'roll', z: -234, amp: 3.2, per: 4.4, ph: 3.2, r: .95, hard: 1 },
  { k: 'roll', z: -244, amp: 3.4, per: 3.9, ph: 5, r: 1 },
].map(o => { const p = track[atZ(o.z)]; return { ...o, x: p.x, z: p.z, y: p.y, nx: -p.tz, nz: p.tx, s: p.s }; });

export const levelObs = easy => easy ? obstacles.filter(o => !o.hard).map(o => o.k === 'arc' ? { ...o, span: 2.9 } : o.k === 'spin' ? { ...o, len: 2.7 } : o) : obstacles;

export function rollPos(o, t) {
  const l = o.k === 'peg' ? o.lat : o.amp * Math.sin(TAU * t / o.per + o.ph);
  return [o.x + o.nx * l, o.z + o.nz * l];
}
// ระยะจากจุดถึงผิวสิ่งกีดขวาง และทิศจากจุดไปหามัน
function reach(o, t, x, z) {
  let cx, cz, r;
  if (o.k === 'roll' || o.k === 'peg') { [cx, cz] = rollPos(o, t); r = o.r; }
  else {
    const dx = x - o.x, dz = z - o.z, a = o.ph + o.sp * t; r = .42;
    if (o.k === 'arc') {
      const rel = wrap(Math.atan2(dz, dx) - a), b = a + clamp(rel, -o.span / 2, o.span / 2);
      cx = o.x + Math.cos(b) * o.r; cz = o.z + Math.sin(b) * o.r;
    } else {
      const c = Math.cos(a), s = Math.sin(a), u = clamp(dx * c + dz * s, -o.len, o.len);
      cx = o.x + c * u; cz = o.z + s * u; r = .5;
    }
  }
  const d = Math.hypot(cx - x, cz - z);
  return [d - r, (cx - x) / (d || 1), (cz - z) / (d || 1)];
}

export class Sim {
  constructor(n, easy = false) {
    this.n = n; this.easy = easy; this.lv = easy ? LV.easy : LV.hard; this.obs = levelObs(easy);
    this.t = 0; this.clock = 0; this.phase = 'count'; this.wait = 3; this.grace = 0;
    this.cp = 0; this.falls = 0; this.events = [];
    this.an = Array.from({ length: n }, (_, i) => ({
      a: wrap(Math.PI / 2 + (i - (n - 1) / 2) * 1.05), gas: 1, lock: 0, on: 0, min: 0, aim: null, dir: 0, f: 0,
      used: 0, blame: 0, cx: 0, cz: 0, bot: false,
    }));
    this.place(0);
  }
  place(cp) { this.idx = cps[cp] + (cp ? 0 : 12); const p = track[this.idx]; this.x = p.x; this.z = p.z; this.vx = this.vz = 0; }
  ot() { return this.t * this.lv.sp; }
  input(i, m) {
    const p = this.an[i]; if (!p || !m) return;
    p.aim = Number.isFinite(m.a) ? wrap(m.a) : null;
    p.dir = Math.sign(m.d) || 0;
    if (m.f && !p.f) p.min = .16;        // แตะสั้น ๆ ก็ต้องได้ปู๊ดหนึ่งที
    p.f = m.f ? 1 : 0;
  }
  locate() {
    let b = this.idx, bd = 1e9;
    for (let i = Math.max(0, this.idx - 16); i <= Math.min(track.length - 1, this.idx + 16); i++) {
      const p = track[i], d = (p.x - this.x) ** 2 + (p.z - this.z) ** 2;
      if (d < bd) { bd = d; b = i; }
    }
    this.idx = b; return track[b];
  }
  step(dt) {
    this.t += dt;
    if (this.phase === 'count') { if ((this.wait -= dt) <= 0) { this.phase = 'run'; this.events.push({ k: 'go' }); } }
    if (this.phase === 'run' || this.phase === 'dead') this.clock += dt;
    if (this.phase === 'dead' && (this.wait -= dt) <= 0) { this.place(this.cp); this.phase = 'run'; this.grace = 1.2; }
    this.grace = Math.max(0, this.grace - dt);

    const scale = FORCE / Math.sqrt(this.n), run = this.phase === 'run';
    let fx = 0, fz = 0;
    this.an.forEach((p, i) => {
      if (p.bot) this.think(p, i);
      const stepA = CRAWL * dt;
      if (p.aim !== null) p.a = wrap(p.a + clamp(wrap(p.aim - p.a), -stepA, stepA));
      else if (p.dir) p.a = wrap(p.a + p.dir * stepA);
      p.lock = Math.max(0, p.lock - dt); p.min = Math.max(0, p.min - dt);
      p.on = (p.f || p.min > 0) && !p.lock && p.gas > 0 && run ? 1 : 0;
      if (p.on) {
        p.gas -= dt * .42; p.used += dt;
        const ux = -Math.cos(p.a) * scale, uz = -Math.sin(p.a) * scale;
        fx += ux; fz += uz; p.cx += ux * dt; p.cz += uz * dt;
        if (p.gas <= 0) { p.gas = 0; p.lock = 1.5; this.events.push({ k: 'empty', i }); }
      } else p.gas = Math.min(1, p.gas + dt * .5);
      const d = Math.exp(-dt / 1.1); p.cx *= d; p.cz *= d;
    });
    // ตัวเบียดกันบนขอบ ดันเพื่อนให้ขยับได้
    for (let r = 0; r < 2; r++) for (let i = 0; i < this.n; i++) for (let j = i + 1; j < this.n; j++) {
      const A = this.an[i], B = this.an[j], d = wrap(B.a - A.a);
      if (Math.abs(d) < GAP) { const push = (GAP - Math.abs(d)) / 2 * (d < 0 ? -1 : 1); A.a = wrap(A.a - push); B.a = wrap(B.a + push); }
    }
    if (!run) return;

    let p = track[this.idx];
    this.vx += (fx - DRAG * (this.vx - p.flow * p.tx)) * dt;
    this.vz += (fz - DRAG * (this.vz - p.flow * p.tz)) * dt;
    this.x += this.vx * dt; this.z += this.vz * dt;
    p = this.locate();
    const nx = -p.tz, nz = p.tx, lat = (this.x - p.x) * nx + (this.z - p.z) * nz, side = Math.sign(lat);
    if (p.wall || this.easy) {
      const over = Math.abs(lat) - (p.h - R - .1);
      if (over > 0) {
        this.x -= nx * side * over; this.z -= nz * side * over;
        const vn = (this.vx * nx + this.vz * nz) * side;
        if (vn > 0) { this.vx -= nx * side * vn * 1.5; this.vz -= nz * side * vn * 1.5; if (vn > 1.5) this.events.push({ k: 'bump' }); }
      }
    } else if (Math.abs(lat) > p.h + .15) return this.die('fall', nx * side, nz * side);
    if (p.s < 5) { const v = this.vx * p.tx + this.vz * p.tz; if (v < 0) { this.vx -= p.tx * v; this.vz -= p.tz * v; } this.x += p.tx * (5 - p.s) * dt * 4; this.z += p.tz * (5 - p.s) * dt * 4; }
    if (!this.grace) for (const o of this.obs) {
      if (Math.abs(o.x - this.x) + Math.abs(o.z - this.z) > 16) continue;
      const [d, dx, dz] = reach(o, this.ot(), this.x, this.z);
      if (d < this.lv.hit) return this.die('spike', dx, dz);
    }
    if (this.cp < cps.length - 1 && this.idx >= cps[this.cp + 1]) { this.cp++; this.events.push({ k: 'cp', i: this.cp }); }
    if (this.idx >= FINISH) { this.phase = 'win'; this.events.push({ k: 'win' }); }
  }
  die(why, dx, dz) {
    let who = -1, best = .45;                        // ใครปู๊ดดันไปทางนั้นมากสุดช่วงท้าย คนนั้นคือตัวการ
    this.an.forEach((p, i) => { const v = p.cx * dx + p.cz * dz; if (v > best) { best = v; who = i; } });
    if (who >= 0) this.an[who].blame++;
    this.falls++; this.phase = 'dead'; this.wait = 1.9;
    this.an.forEach(p => { p.on = 0; p.cx = p.cz = 0; p.gas = Math.max(p.gas, .8); p.lock = 0; });
    this.events.push({ k: 'dead', why, who });
  }
  // ลองหลายแผนในหัว (เร็วแค่ไหน ไปนานเท่าไร ชิดข้างไหน) แล้วเลือกแผนที่รอดนานสุดและไปได้ไกลสุด
  plan() {
    const here = track[this.idx], k = this.lv.sp, HIT = this.lv.hit, nx = -here.tz, nz = here.tx;
    const lat0 = (this.x - here.x) * nx + (this.z - here.z) * nz, v0 = this.vx * here.tx + this.vz * here.tz;
    const near = this.obs.filter(o => Math.abs(o.s - here.s) < 18), DT = .15;
    let best = null, top = -1e9;
    for (const v of [3.8, 2.4, 0, -2.2]) for (const T of v ? [.75, 1.5, 3] : [3]) for (const side of [0, -1, 1]) {
      let s = here.s, u = v0, lat = lat0, t = 0, room = 9;
      for (; t < 3; t += DT) {
        u += ((t < T ? v : 0) - u) * .16; s = clamp(s + u * DT, 5, LEN);
        const p = track[idxAtS(s)], goal = side * Math.max(0, p.h - 1.9);
        lat += clamp(goal - lat, -1.1 * DT, 1.1 * DT);
        const x = p.x - p.tz * lat, z = p.z + p.tx * lat, tt = this.ot() + (t + DT) * k;
        let m = 9; for (const o of near) m = Math.min(m, reach(o, tt, x, z)[0] - HIT);
        room = Math.min(room, m); if (m < .12) break;
      }
      const score = Math.min(t, 3) * 20 + (s - here.s) + Math.min(room, .5) * 5 - Math.abs(side) * .4;
      if (score > top) { top = score; best = { v, side }; }
    }
    this.goal = best;
  }
  think(p) {
    if (!this.goal || this.t > (this.replan || 0)) { this.plan(); this.replan = this.t + .12; }
    const { v, side } = this.goal, here = track[this.idx], q = track[idxAtS(clamp(here.s + (v > 0 ? 2.5 : v < 0 ? -2 : 0), 0, LEN))];
    const lat = side * Math.max(0, q.h - 1.9), ex = q.x - q.tz * lat - this.x, ez = q.z + q.tx * lat - this.z, l = Math.hypot(ex, ez) || 1;
    const sp = v ? Math.abs(v) : Math.min(1.8, l * 1.3), ax = (ex / l * sp - here.flow * here.tx) * 1.5 - (this.vx - here.flow * here.tx) * 1.2 , az = (ez / l * sp - here.flow * here.tz) * 1.5 - (this.vz - here.flow * here.tz) * 1.2, m = Math.hypot(ax, az);
    p.dir = 0; p.aim = wrap(Math.atan2(-az, -ax));
    p.f = m > .6 && Math.abs(wrap(p.aim - p.a)) < .6 ? 1 : 0;
  }
  // ภาพรวมที่ส่งให้เครื่องเพื่อน
  pack() {
    const r = v => Math.round(v * 1000) / 1000;
    return [r(this.t), r(this.clock), this.phase, r(this.x), r(this.z), this.idx, this.cp, this.falls, r(Math.max(0, this.wait)), r(this.grace),
      this.an.map(p => [r(p.a), r(p.gas), p.on, p.lock > 0 ? 1 : 0])];
  }
  summary() { return this.an.map(p => ({ used: Math.round(p.used * 10) / 10, blame: p.blame })); }
}
