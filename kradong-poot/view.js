// ภาพ 3 มิติทั้งหมดของเกม รับสถานะจาก sim แล้ววาด ไม่ตัดสินผลอะไรเอง
import * as T from './vendor/three.module.min.js';
import { R, LV, track, levelObs, cps, FINISH, rollPos } from './sim.js';

export const KINDS = [
  { id: 'buffalo', th: 'ควาย', c: '#5a6b96', lite: '#c9d2ea' },
  { id: 'pig', th: 'หมู', c: '#ff8fa8', lite: '#ffd3dc' },
  { id: 'cat', th: 'แมวส้ม', c: '#ff8426', lite: '#ffe3c4' },
  { id: 'duck', th: 'เป็ด', c: '#ffd324', lite: '#fff0a8' },
];
const lam = (c, o) => new T.MeshLambertMaterial({ color: c, ...o });
const INK = new T.MeshBasicMaterial({ color: '#2b1a2e', side: T.BackSide });
const ball = new T.SphereGeometry(1, 18, 14), low = new T.IcosahedronGeometry(1, 1), leaf = new T.SphereGeometry(1, 7, 4), cone = new T.ConeGeometry(1, 1, 12), cyl = new T.CylinderGeometry(1, 1, 1, 14);
const V = (x, y, z) => new T.Vector3(x, y, z);

function part(g, geo, mat, pos, scale, rot, line = .035) {
  const m = new T.Mesh(geo, mat);
  m.position.set(...pos); m.scale.set(...scale); if (rot) m.rotation.set(...rot);
  if (line) {
    const o = new T.Mesh(geo, INK);
    o.scale.set(1 + line / scale[0], 1 + line / scale[1], 1 + line / scale[2]); m.add(o);
  }
  g.add(m); return m;
}

// ตัวละครหันหน้าเข้ากลางกระด้ง (-X) ก้นชี้ออกนอก (+X)
export function animal(kind) {
  const k = KINDS[kind] || KINDS[0], g = new T.Group(), b = new T.Group(), c = lam(k.c), l = lam(k.lite), dark = lam('#2b1a2e'), white = lam('#fff');
  g.add(b); g.userData.body = b;
  part(b, ball, c, [.3, .62, 0], [.52, .62, .5], [0, 0, .55]);
  for (const s of [-1, 1]) {
    part(b, ball, c, [.55, .42, s * .2], [.27, .3, .25]);                       // แก้มก้น
    part(b, ball, c, [-.18, .5, s * .42], [.36, .12, .13], [0, s * .35, .45]);  // แขนเกาะขอบ
    part(b, ball, k.id === 'duck' ? lam('#ff8426') : c, [.62, .05, s * .22], [.13, .3, .15]);
  }
  const h = new T.Group(); h.position.set(-.18, 1.3, 0); b.add(h); g.userData.head = h;
  part(h, ball, c, [0, 0, 0], [.43, .42, .45]);
  for (const s of [-1, 1]) {
    part(h, ball, white, [-.3, .17, s * .19], [.13, .16, .13], 0, .02);
    part(h, ball, dark, [-.41, .17, s * .19], [.05, .075, .06], 0, 0);
  }
  if (k.id === 'buffalo') {
    part(h, ball, l, [-.36, -.12, 0], [.22, .2, .29]);
    const horn = new T.TorusGeometry(.46, .085, 8, 18, Math.PI * .95);
    part(h, horn, lam('#fff1cf'), [.05, .72, 0], [1, 1, 1], [0, Math.PI / 2, Math.PI], 0);
    for (const s of [-1, 1]) { part(h, ball, c, [.05, .12, s * .5], [.1, .1, .2]); part(h, ball, dark, [-.57, -.1, s * .1], [.03, .04, .04], 0, 0); }
    part(b, cyl, c, [.86, .55, 0], [.04, .5, .04], [0, 0, .5], .02);
  } else if (k.id === 'pig') {
    part(h, cyl, l, [-.45, -.06, 0], [.17, .16, .19], [0, 0, Math.PI / 2]);
    for (const s of [-1, 1]) { part(h, cone, c, [.02, .42, s * .27], [.15, .32, .15], [s * .45, 0, .2]); part(h, ball, dark, [-.54, -.06, s * .07], [.025, .05, .035], 0, 0); }
    part(b, new T.TorusGeometry(.11, .04, 8, 14, 5), c, [.86, .68, 0], [1, 1, 1], [0, .5, 0], 0);
  } else if (k.id === 'cat') {
    part(h, ball, l, [-.36, -.12, 0], [.14, .13, .22]);
    part(h, ball, lam('#e8506a'), [-.5, -.06, 0], [.04, .04, .05], 0, 0);
    for (const s of [-1, 1]) { part(h, cone, c, [.02, .47, s * .25], [.17, .34, .17], [s * .2, 0, 0]); part(h, ball, lam('#c95a10'), [.12, .3, s * .2], [.2, .1, .05], 0, 0); }
    part(b, ball, c, [.98, .66, 0], [.26, .1, .1], [0, 0, .5]); part(b, ball, c, [1.16, 1.02, .05], [.1, .36, .1], [.25, 0, .1]); part(b, ball, l, [1.14, 1.34, .13], [.11, .14, .11], 0, .03);
  } else {
    part(h, ball, lam('#ff8426'), [-.45, -.08, 0], [.25, .09, .22]);
    part(h, cone, c, [.08, .5, 0], [.09, .26, .09], [0, 0, -.5]);
    part(b, cone, c, [.88, .72, 0], [.2, .42, .24], [0, 0, -1]);
  }
  return g;
}

function durianGeo() {
  const pos = [], nor = [], col = [], add = (geo, m, c) => {
    const g = (geo.index ? geo.toNonIndexed() : geo).applyMatrix4(m), n = g.attributes.position.count; g.computeVertexNormals();
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i = 0; i < n; i++) col.push(c.r, c.g, c.b);
  };
  add(new T.IcosahedronGeometry(.86, 1), new T.Matrix4(), new T.Color('#7d9a1f'));
  const N = 30, tip = new T.Color('#fff3a6'), q = new T.Quaternion(), up = V(0, 1, 0);
  for (let i = 0; i < N; i++) {
    const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = V(Math.cos(a) * r, y, Math.sin(a) * r);
    add(new T.ConeGeometry(.17, .42, 4), new T.Matrix4().compose(d.clone().multiplyScalar(.95), q.setFromUnitVectors(up, d), V(1, 1, 1)), tip);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  return g;
}

function tex(w, h, paint, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function ribbon(from, to, f, uv = .12) {          // f(p) -> [ซ้าย, ขวา] เป็นจุด xyz
  const pos = [], u = [], ix = [];
  for (let i = from; i <= to; i++) {
    const p = track[i], [a, b] = f(p); pos.push(...a, ...b); u.push(0, p.s * uv, 1, p.s * uv);
    if (i < to) { const k = (i - from) * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const at = (p, l, y) => [p.x - p.tz * l, p.y + y, p.z + p.tx * l];
const runs = test => { const o = []; let a = -1; track.forEach((p, i) => { if (test(p)) { if (a < 0) a = i; } else if (a >= 0) { o.push([a, i]); a = -1; } }); if (a >= 0) o.push([a, track.length - 1]); return o; };

export class View {
  constructor(canvas, labels) {
    this.canvas = canvas; this.labels = labels;
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    const s = this.scene = new T.Scene(); s.fog = new T.Fog('#ffd9a8', 38, 95);
    this.cam = new T.PerspectiveCamera(55, 1, .1, 160);
    s.add(new T.HemisphereLight('#fff6e0', '#d98a6a', 2.1));
    const sun = new T.DirectionalLight('#fff3d6', 2.1); sun.position.set(-6, 12, 5); s.add(sun);
    this.fx = Math.cos(-Math.PI / 2); this.fz = -1; this.y = 0; this.clock = 0; this.shake = 0;
    this.level = new T.Group(); s.add(this.level);
    this.buildRaft(); this.buildFx(); this.buildLevel(false);
  }

  buildRaft() {
    const g = this.raft = new T.Group();
    const weave = tex(128, 128, (c, w) => {
      c.fillStyle = '#e9bd6b'; c.fillRect(0, 0, w, w);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#d79f45' : '#f4d08a'; c.fillRect(i * 16 + 1, j * 16 + 1, 14, 14); }
    }, 2, 2);
    const top = new T.Mesh(new T.CircleGeometry(R * .98, 40).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ map: weave })); top.position.y = .2; g.add(top);
    part(g, new T.CylinderGeometry(R * 1.02, R * .8, .5, 40, 1, true), lam('#b8762c', { side: T.DoubleSide }), [0, .05, 0], [1, 1, 1], 0, 0);
    part(g, new T.TorusGeometry(R, .17, 12, 44).rotateX(Math.PI / 2), lam('#f2a63b'), [0, .32, 0], [1, 1, 1], 0, 0);
    const tie = new T.TorusGeometry(.2, .05, 8, 14);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, m = new T.Mesh(tie, lam('#e23d4e')); m.position.set(Math.cos(a) * R, .32, Math.sin(a) * R); m.rotation.y = -a; g.add(m); }
    const sh = this.shade = new T.Mesh(new T.CircleGeometry(R * 1.35, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#0b5f68', transparent: true, opacity: .35, depthWrite: false }));
    this.scene.add(g, sh); this.crew = [];
  }
  setCrew(list) {                                 // [{kind, name}]
    this.crew.forEach(c => { this.raft.remove(c.g); c.el.remove(); });
    this.crew = list.map(p => {
      const g = animal(p.kind); this.raft.add(g);
      const el = document.createElement('span'); el.textContent = p.name; el.style.setProperty('--c', KINDS[p.kind].c); if (p.me) el.className = 'me'; this.labels.append(el);
      return { g, el, on: 0, acc: 0 };
    });
  }

  buildFx() {
    const N = this.pn = 150;
    this.pm = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ emissive: '#5c6b00' }), N); this.pm.frustumCulled = false;
    this.ps = Array.from({ length: N }, () => ({ l: 0 })); this.pi = 0; this.scene.add(this.pm);
    this.rings = Array.from({ length: 14 }, () => { const m = new T.Mesh(new T.RingGeometry(.86, 1, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false })); m.visible = false; m.l = 0; this.scene.add(m); return m; });
    this.ri = 0; this.ra = 0;
  }
  puff(x, y, z, vx, vy, vz, size, life, color) { const p = this.ps[this.pi = (this.pi + 1) % this.pn]; Object.assign(p, { x, y, z, vx, vy, vz, size, l: life, L: life }); this.pm.setColorAt(this.pi, new T.Color(color)); this.pm.instanceColor.needsUpdate = true; }
  boom(why) {
    this.shake = .5; const { x, y, z } = this.raft.position;
    for (let i = 0; i < 34; i++) { const a = Math.random() * 6.3, v = 2 + Math.random() * 6; this.puff(x, y + .4, z, Math.cos(a) * v, 2 + Math.random() * 5, Math.sin(a) * v, .25 + Math.random() * .45, .7 + Math.random() * .5, why === 'fall' ? (i % 3 ? '#e8fbff' : '#4fc9d6') : (i % 3 ? '#ffd324' : '#ff5a3c')); }
  }
  confetti() { const { x, y, z } = this.raft.position, C = ['#ff5a7a', '#ffd324', '#ffffff', '#ff8426', '#2bb6c4']; for (let i = 0; i < 80; i++) { const a = Math.random() * 6.3, v = 1 + Math.random() * 5; this.puff(x, y + 1, z, Math.cos(a) * v, 5 + Math.random() * 6, Math.sin(a) * v, .1 + Math.random() * .12, 1.6 + Math.random(), C[i % 5]); } }

  buildLevel(easy) {
    this.easy = easy; this.level.clear();
    const L = this.level, last = track.length - 1, add = (g, m, o = 0) => { const k = new T.Mesh(g, m); k.renderOrder = o; L.add(k); return k; };
    const water = tex(256, 256, (c, w) => {
      c.fillStyle = '#22b8c0'; c.fillRect(0, 0, w, w); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 4; c.lineCap = 'round';
      for (let i = 0; i < 13; i++) { const x = (i * 97) % 230, y = (i * 61) % 236; c.beginPath(); c.moveTo(x, y + 8); c.quadraticCurveTo(x + 12, y, x + 24, y + 8); c.stroke(); }
    }, 1, 1);
    this.water = water;
    add(ribbon(0, last, p => [at(p, -p.h, 0), at(p, p.h, 0)]), new T.MeshBasicMaterial({ map: water, side: T.DoubleSide }));
    const foam = new T.MeshBasicMaterial({ color: '#f2ffff', side: T.DoubleSide }), wood = lam('#e07f3c', { side: T.DoubleSide }), wood2 = lam('#b5522c', { side: T.DoubleSide });
    for (const s of [-1, 1]) {
      add(ribbon(0, last, p => [at(p, s * (p.h - .16), .015), at(p, s * (p.h + .04), .015)]), foam);
      add(ribbon(0, last, p => [at(p, s * p.h, .02), at(p, s * (p.h + .28), .1)]), wood);
      add(ribbon(0, last, p => [at(p, s * (p.h + .28), .1), at(p, s * (p.h - .3), -1.7)]), wood2);
    }
    const streak = tex(128, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const x = 10 + i * 17, y = (i * 83) % 190; c.beginPath(); c.moveTo(x, y + 10); c.lineTo(x + (i % 2 ? 3 : -3), y + 50); c.stroke(); } });
    this.streams = [1, -1].flatMap(sg => runs(p => p.flow * sg > .3).map(([a, b]) => { const t = streak.clone(); t.needsUpdate = true; add(ribbon(a, b, p => [at(p, -p.h * .92, .03), at(p, p.h * .92, .03)]), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: T.DoubleSide }), 1); return { t, sg }; }));

    const bam = lam('#8dbb3a'), node = lam('#5f8a22'), joint = [];
    for (const [a, b] of (easy ? [[0, last]] : runs(p => p.wall))) for (const s of [-1, 1]) {
      const pts = []; for (let i = a; i <= b; i += 2) pts.push(V(...at(track[i], s * (track[i].h - .05), .35)));
      if (pts.length < 2) continue;
      add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), pts.length * 2, .24, 8), bam);
      pts.forEach((p, i) => i % 2 || joint.push(p));
    }
    const jm = new T.InstancedMesh(low, node, joint.length), M = new T.Matrix4(); joint.forEach((p, i) => jm.setMatrixAt(i, M.makeScale(.29, .29, .29).setPosition(p))); L.add(jm);

    // เกาะดินแดงกับต้นไม้ วางแบบสุ่มคงที่ ห่างจากคลองเสมอ
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, isl = [], palm = [], bush = [];
    for (let n = 0; n < 420 && isl.length < 62; n++) {
      const p = track[Math.floor(rnd() * track.length)], rad = 2 + rnd() * 4.5, side = rnd() < .5 ? -1 : 1, d = p.h + rad + 3 + rnd() * 16, [x, , z] = at(p, side * d, 0), y = p.y - 5 + rnd() * 5.5;
      if (track.some(q => (q.x - x) ** 2 + (q.z - z) ** 2 < (q.h + rad + 2) ** 2) || isl.some(q => Math.hypot(q.x - x, q.z - z) < q.rad + rad + .6)) continue;
      isl.push({ x, y, z, rad, c: rnd() });
      for (let k = 0; k < 1 + rnd() * 3; k++) { const a = rnd() * 6.3, o = rnd() * rad * .6; (rnd() < .5 ? palm : bush).push({ x: x + Math.cos(a) * o, y, z: z + Math.sin(a) * o, h: 2.2 + rnd() * 2, r: rnd() }); }
    }
    const inst = (geo, mat, n, f) => { const m = new T.InstancedMesh(geo, mat, n), o = new T.Object3D(); for (let i = 0; i < n; i++) { o.rotation.set(0, 0, 0); f(i, o, m); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } L.add(m); };
    const pick = (m, i, r, cs) => m.setColorAt(i, new T.Color(cs[Math.floor(r * cs.length)]));
    inst(new T.CylinderGeometry(1, .72, 1, 11), lam('#fff', { flatShading: true }), isl.length, (i, o, m) => { const q = isl[i]; o.position.set(q.x, q.y - 15, q.z); o.scale.set(q.rad, 30, q.rad); pick(m, i, q.c, ['#d8604a', '#e67a4c', '#c9506a']); });
    inst(new T.CylinderGeometry(1.05, 1, 1, 11), lam('#fff', { flatShading: true }), isl.length, (i, o, m) => { const q = isl[i]; o.position.set(q.x, q.y + .1, q.z); o.scale.set(q.rad, .7, q.rad); pick(m, i, q.c, ['#9ccb3b', '#7fbd3f', '#b9d448']); });
    inst(new T.CylinderGeometry(.6, 1, 1, 7), lam('#9b5a34'), palm.length + bush.length, (i, o) => { const q = [...palm, ...bush][i], h = i < palm.length ? q.h : q.h * .4; o.position.set(q.x, q.y + h / 2, q.z); o.scale.set(.17, h, .17); });
    inst(leaf, lam('#3f9a4a'), palm.length * 7, (i, o) => { const q = palm[i / 7 | 0], a = i % 7 * .9 + q.r * 6; o.position.set(q.x + Math.cos(a) * .85, q.y + q.h - .12, q.z + Math.sin(a) * .85); o.rotation.set(0, -a, -.35); o.scale.set(1, .09, .27); });
    inst(new T.IcosahedronGeometry(1, 1), lam('#fff', { flatShading: true }), bush.length * 2, (i, o, m) => { const q = bush[i >> 1], s = .8 + q.r * .7; o.position.set(q.x + (i % 2) * .7, q.y + q.h * .4 + .6 + (i % 2) * .5, q.z); o.scale.set(s, s * .85, s); pick(m, i, q.r, ['#4fa64a', '#2f8c57', '#76b63c']); });

    // ซุ้มจุดเซฟผ้าขาวม้า
    cps.slice(1).concat(FINISH).forEach((ix, n) => {
      const p = track[ix], fin = ix === FINISH, w = p.h + .5, g = new T.Group(); g.position.set(p.x, p.y, p.z); g.rotation.y = Math.atan2(-p.tx, -p.tz);
      for (const s of [-1, 1]) part(g, cyl, bam, [s * w, 1.9, 0], [.17, 5.2, .17], 0, 0);
      const cloth = tex(512, 96, (c, W, H) => {
        const [a, b] = fin ? ['#ffffff', '#2b1a2e'] : ['#e23d4e', '#fff4dc'];
        for (let i = 0; i < 32; i++) for (let j = 0; j < 6; j++) { c.fillStyle = (i + j) % 2 ? a : b; c.fillRect(i * 16, j * 16, 16, 16); }
        c.fillStyle = '#ffd324'; c.fillRect(W / 2 - 122, 8, 244, H - 16); c.fillStyle = '#2b1a2e'; c.font = '700 54px Mitr, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(fin ? 'เส้นชัย' : 'จุดเซฟ ' + (n + 1), W / 2, H / 2 + 3);
      });
      const m = new T.Mesh(new T.PlaneGeometry(w * 2, w * .375), new T.MeshBasicMaterial({ map: cloth, side: T.DoubleSide })); m.position.y = 4.3; g.add(m); L.add(g);
    });

    // ทุเรียนทุกลูกอยู่ใน InstancedMesh เดียว
    this.dur = []; const poles = [];
    levelObs(easy).forEach(o => {
      if (o.k === 'arc') for (let i = 0; i < 13; i++) this.dur.push({ o, a: (i / 12 - .5) * o.span, d: o.r, s: .46 });
      else if (o.k === 'spin') { for (let i = -5; i <= 5; i++) if (i) this.dur.push({ o, a: 0, d: i / 5 * o.len, s: Math.abs(i) === 5 ? .72 : .5 }); poles.push(o); }
      else this.dur.push({ o, s: o.r });
    });
    this.dm = new T.InstancedMesh(durianGeo(), new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), this.dur.length); this.dm.frustumCulled = false; L.add(this.dm);
    this.arms = poles.map(o => { const m = new T.Mesh(new T.CylinderGeometry(.13, .13, o.len * 2, 8).rotateZ(Math.PI / 2), wood); m.position.set(o.x, o.y + .55, o.z); L.add(m); part(L, cyl, wood2, [o.x, o.y + .2, o.z], [.42, 1.3, .42], 0, 0); return [m, o]; });
  }

  angleAt(px, py) {                                // มุมบนขอบกระด้งที่เมาส์ชี้อยู่ ลากเส้นจากกล้องไปตัดระนาบกระด้ง
    const p = new T.Vector3(px / this.w * 2 - 1, 1 - py / this.h * 2, .5).unproject(this.cam).sub(this.cam.position), o = this.cam.position, y = this.raft.position.y;
    const k = p.y < -.001 ? (y - o.y) / p.y : 200, x = o.x + p.x * k - this.raft.position.x, z = o.z + p.z * k - this.raft.position.z; return Math.hypot(x, z) < .4 ? null : Math.atan2(z, x);
  }
  resize(w, h) { this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; }

  // s: {x, z, idx, t, phase, an:[{a,on,lock}]}
  draw(s, dt, home = false) {
    dt = Math.min(dt, .05); this.clock += dt; const c = this.clock, p = track[s.idx], ease = k => 1 - Math.exp(-dt * k), dead = s.phase === 'dead';
    const raft = this.raft, far = Math.hypot(raft.position.x - s.x, raft.position.z - s.z) > 5;
    // ความสูงน้ำ ณ จุดที่กระด้งอยู่ เฉลี่ยจากจุดก่อนหลัง
    const q = track[Math.min(track.length - 1, s.idx + 1)], o = track[Math.max(0, s.idx - 1)], along = (s.x - p.x) * p.tx + (s.z - p.z) * p.tz, slope = (q.y - o.y) / Math.max(.1, q.s - o.s), y = p.y + along * slope;
    const vx = (s.x - raft.position.x) / Math.max(dt, .001), vz = (s.z - raft.position.z) / Math.max(dt, .001);
    this.sx = far ? 0 : (this.sx || 0) + (vx - (this.sx || 0)) * ease(6); this.sz = far ? 0 : (this.sz || 0) + (vz - (this.sz || 0)) * ease(6);
    raft.position.set(s.x, y + .12 + Math.sin(c * 2.3) * .05, s.z);
    raft.rotation.set(-slope * p.tz + this.sz * .025, 0, slope * p.tx - this.sx * .025);
    raft.visible = !dead; this.shade.visible = !dead; this.shade.position.set(s.x, y + .04, s.z);
    s.an.forEach((a, i) => {
      const k = this.crew[i]; if (!k) return; const { g } = k, b = g.userData.body, hd = g.userData.head;
      g.position.set(Math.cos(a.a) * R * 1.03, .22, Math.sin(a.a) * R * 1.03); g.rotation.y = -a.a;
      const on = a.on ? 1 : 0; k.on += (on - k.on) * ease(14);
      b.scale.set(1 + k.on * .1, 1 - k.on * .08 + Math.sin(c * 40) * .03 * k.on, 1 + k.on * .06); b.rotation.z = Math.sin(c * 2 + i) * .04 - k.on * .14; hd.rotation.x = a.lock ? Math.sin(c * 26) * .16 : Math.sin(c * 1.6 + i * 2) * .1;
      if (on && !dead) for (k.acc += dt * 30; k.acc > 1; k.acc--) {
        const ox = Math.cos(a.a), oz = Math.sin(a.a), j = () => (Math.random() - .5) * 1.3;
        this.puff(s.x + ox * R * 1.6, y + .75, s.z + oz * R * 1.6, ox * 5 + this.sx * .5 + j(), .3 + Math.random() * .8, oz * 5 + this.sz * .5 + j(), .2 + Math.random() * .24, .55 + Math.random() * .35, Math.random() < .7 ? '#c8f000' : '#eaff5e');
      }
    });
    // ควัน
    const M = new T.Matrix4(); this.ps.forEach((k, i) => {
      if (k.l > 0) { k.l -= dt; const f = Math.exp(-dt * 2.6); k.vx *= f; k.vz *= f; k.vy *= f; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt; const u = 1 - k.l / k.L, z = Math.max(0, k.size * (u < .5 ? .5 + u * 1.6 : 1.3 * (1 - u) * 2)); M.makeScale(z, z, z).setPosition(k.x, k.y, k.z); } else M.makeScale(0, 0, 0);
      this.pm.setMatrixAt(i, M);
    }); this.pm.instanceMatrix.needsUpdate = true;
    // วงน้ำ
    if (!dead && (this.ra += dt * (Math.hypot(this.sx, this.sz) + .5)) > 1.1) { this.ra = 0; const m = this.rings[this.ri = (this.ri + 1) % 14]; m.position.set(s.x, y + .05, s.z); m.l = 1.2; m.visible = true; }
    for (const m of this.rings) if (m.visible) { m.l -= dt; const u = 1 - m.l / 1.2, z = 1.5 + u * 1.7; m.scale.set(z, 1, z); m.material.opacity = Math.max(0, .55 * (1 - u)); if (m.l <= 0) m.visible = false; }
    // ทุเรียน
    const O = this.ob ||= new T.Object3D(), t = s.t * LV[this.easy ? 'easy' : 'hard'].sp;
    this.dur.forEach((d, i) => {
      const k = d.o; let x, z;
      if (d.d === undefined) { [x, z] = rollPos(k, t); O.rotation.set(0, 0, k.k === 'roll' ? -(Math.sin(6.283 * t / k.per + k.ph) * k.amp) / k.r : 0); }
      else { const a = k.ph + k.sp * t + d.a; x = k.x + Math.cos(a) * d.d; z = k.z + Math.sin(a) * d.d; O.rotation.set(0, -a, 0); }
      O.position.set(x, k.y + d.s * .7, z); O.scale.setScalar(d.s); O.updateMatrix(); this.dm.setMatrixAt(i, O.matrix);
    }); this.dm.instanceMatrix.needsUpdate = true;
    for (const [m, k] of this.arms) m.rotation.y = -(k.ph + k.sp * t);
    this.water.offset.y = c * -.03; for (const k of this.streams) k.t.offset.y = -c * .42 * k.sg;

    // กล้องตามหลัง หันตามคลอง
    const n = track[Math.min(track.length - 1, s.idx + 5)], e = far ? 1 : ease(2.6);
    this.fx += (n.tx - this.fx) * e; this.fz += (n.tz - this.fz) * e; const l = Math.hypot(this.fx, this.fz) || 1, fx = this.fx / l, fz = this.fz / l;
    this.y += (y - this.y) * (far ? 1 : ease(4)); if (!this.look || far) this.look = { x: s.x, z: s.z }; this.look.x += (s.x - this.look.x) * ease(9); this.look.z += (s.z - this.look.z) * ease(9);
    const { x, z } = this.look, D = home ? 6.4 : 9.6, H = home ? 3.9 : 8.6, wide = home ? 3 : 6.1, dist = Math.hypot(D, H);
    this.cam.fov = Math.max(home ? 34 : 46, Math.min(78, 114.6 * Math.atan(wide / (dist * this.cam.aspect))));
    const ahead = home ? 0 : this.cam.aspect > 1.1 ? .2 : 4.2, a = home ? Math.sin(c * .25) * .7 : 0, gx = fx * Math.cos(a) - fz * Math.sin(a), gz = fz * Math.cos(a) + fx * Math.sin(a);
    this.shake = Math.max(0, this.shake - dt); const k = this.shake * .7, j = () => (Math.random() - .5) * k;
    this.cam.position.set(x - gx * D + j(), this.y + H + j(), z - gz * D + j()); this.cam.lookAt(x + gx * ahead, this.y + (home ? 1.35 : 0), z + gz * ahead); this.cam.updateProjectionMatrix();
    this.r.render(this.scene, this.cam);
    // ป้ายชื่อ
    const v = this.tv ||= V(0, 0, 0);
    this.crew.forEach(k => { k.el.hidden = dead || home; if (k.el.hidden) return; v.set(-.1, 2.15, 0); k.g.localToWorld(v).project(this.cam); k.el.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2 * this.w).toFixed(1)}px,${((1 - v.y) / 2 * this.h).toFixed(1)}px)`; });
    this.dir = { fx, fz };
  }
}
