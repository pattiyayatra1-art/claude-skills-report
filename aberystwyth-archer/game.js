// Rules, input, camera and screens.
{
const G = window.G, { lerp, clamp, smooth } = G, $ = id => document.getElementById(id), R = Math.random, rr = (a, b) => a + R() * (b - a);
const GRAV = 9.81, MAXA = 24, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const WAVES = [
  { name: 'บันไดชุดแรก', tip: 'ผลักบันไดให้ล้ม หรือยิงคนแบกก่อนถึงกำแพง', q: [['sq', 0], ['sq', 11]] },
  { name: 'พลธนูอังกฤษ', tip: 'หลบหลังใบเสมา หรือย่อตัวเมื่อเห็นลูกธนูสวนมา', q: [['ar', 0, 4], ['sq', 6], ['sq', 17]] },
  { name: 'ปืนใหญ่มาถึง', tip: 'ยิงถังดินปืนข้างปืนใหญ่ เล็งสูงกว่าเป้าเพราะอยู่ไกล', q: [['gun', 0, -16], ['ar', 4, 3], ['sq', 9], ['sq', 22]] },
  { name: 'อัศวินขึ้นกำแพง', tip: 'เกราะหนา ต้องง้างสุดสาย หรือยิงที่ศีรษะ', q: [['kn', 0], ['ar', 5, 5], ['kn', 13], ['sq', 24]] },
  { name: 'ปืนชื่อ Messenger', tip: 'ปืนยักษ์ทนกว่ากระบอกอื่น ทำลายก่อนกำแพงพัง', q: [['big', 0, 18], ['gun', 6, -24], ['ar', 8, 4], ['sq', 12], ['kn', 22], ['sq', 32]] },
  { name: 'คืนสุดท้าย', tip: 'ยันไว้จนกว่าทัพของโอเวนจะมาถึง', q: [['sq', 0], ['kn', 6], ['ar', 9, 6], ['gun', 12, 6], ['sq', 19], ['kn', 27], ['sq', 34]] }
];
const endless = n => { const q = [], k = n - WAVES.length; for (let i = 0; i < 3 + Math.min(4, k); i++) q.push([i % 2 ? 'kn' : 'sq', i * Math.max(5, 9 - k)]); q.push(['ar', 4, 4 + Math.min(6, k)]); q.push([k % 2 ? 'big' : 'gun', 8, rr(-26, 26)]); if (k > 2) q.push(['gun', 15, rr(-26, 26)]); return { name: 'ปี 1408 ระลอก ' + (k + 1), tip: 'ทัพอังกฤษกลับมาพร้อมปืนใหญ่และกำลังมากกว่าเดิม', q }; };

const S = G.S = { mode: 'load', wave: 0, score: 0, kills: 0, heads: 0, shots: 0, hits: 0, hp: 100, castle: 100, arrows: MAXA, t: 0, best: 0 };
try { S.best = +localStorage.getItem('aber-best') || 0; } catch {}
const P = G.P = { x: 0, z: 1.7, eye: 1.62, yaw: 0, pitch: -.06, vx: 0, vz: 0, bob: 0, draw: 0, drawing: false, load: 1, rest: 1, held: 0, shake: 0, twang: 0, duck: false, hurtT: 9 };
const inp = { f: 0, b: 0, l: 0, r: 0, duck: 0, sx: 0, sy: 0 };
let ren, scene, cam, W, B, fx, foes, pals, snd, arrows, arrowMesh, ladders = [], guns = [], balls = [], queue = [], wt = 0, gap = 0, hi, lockOK = true, touch = false, warnT = 0, reliefT = 0, last = 0, refillT = 0;

// ---------- arrows
const shootArrow = (x, y, z, vx, vy, vz, team, pow = 1) => { const a = arrows.list[arrows.i = (arrows.i + 1) % arrows.list.length]; Object.assign(a, { st: 1, x, y, z, vx, vy, vz, team, pow, t: 0, x0: x, z0: z, on: null, whiz: false }); return a; };
const ballistic = (dx, dy, dz, v) => { const d = Math.hypot(dx, dz), v2 = v * v, D = v2 * v2 - GRAV * (GRAV * d * d + 2 * dy * v2), th = D < 0 ? Math.PI / 4 : Math.atan((v2 - Math.sqrt(D)) / (GRAV * d)); const c = Math.cos(th) * v; return [dx / d * c, Math.sin(th) * v, dz / d * c, th]; };
const segDist = (a, b, px, py, pz) => { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = dx * dx + dy * dy + dz * dz || 1, t = clamp(((px - a.x) * dx + (py - a.y) * dy + (pz - a.z) * dz) / l, 0, 1); return [Math.hypot(a.x + dx * t - px, a.y + dy * t - py, a.z + dz * t - pz), t]; };
const pan = (x, z) => { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz) || 1; return clamp((dx * Math.cos(P.yaw) - dz * Math.sin(P.yaw)) / d, -1, 1) * .8; };
const vol = (x, z) => 1 / (1 + Math.hypot(x - P.x, z - P.z) / 26);

const hitFoe = (a, p, q) => {
  for (const s of foes.list) { if (s.dead) continue; const mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2; if (Math.abs(s.x - mx) > 3 || Math.abs(s.z - mz) > 3) continue;
    const hy = s.y + 1.66 * s.sc, [dh, th] = segDist(p, q, s.x, hy, s.z + .05); let head = dh < .2, ok = head, t = th;
    if (!ok) for (const h of [.35, .7, 1.05, 1.36]) { const [d, tt] = segDist(p, q, s.x, s.y + h * s.sc, s.z); if (d < .3) { ok = true; t = tt; break; } }
    if (!ok) continue; if (a.team === 'pal' && R() < .55) return false;
    a.x = lerp(p.x, q.x, t); a.y = lerp(p.y, q.y, t); a.z = lerp(p.z, q.z, t); a.st = 3; a.on = s; a.rel = null;
    const mine = a.team === 'me', dist = Math.hypot(a.x - a.x0, a.z - a.z0), dmg = mine ? (head ? 4 : a.pow > .85 ? 2 : 1) : 1;
    s.hp -= dmg; fx.burst(5, () => ({ x: a.x, y: a.y, z: a.z, vx: rr(-1, 1), vy: rr(0, 1.6), vz: rr(-1.4, .4), s0: .07, s1: .22, l: .35, al: .6, c: s.kind === 'knight' && !head ? '#c9b48a' : '#6d1713' }));
    if (mine) { S.hits++; snd.hit(clamp(vol(a.x, a.z) * 1.6, .25, 1), pan(a.x, a.z), head || s.kind === 'knight'); mark(head, s.hp <= 0); }
    if (s.hp <= 0) { kill(s, a); if (mine) { S.kills++; if (head) S.heads++; const pts = (s.kind === 'knight' ? 200 : 100) + (head ? 100 : 0) + Math.round(dist) * (dist > 30 ? 2 : 0); score(pts, head ? `ยิงศีรษะ ${Math.round(dist)} ม.` : dist > 45 ? `ระยะไกล ${Math.round(dist)} ม.` : ''); } }
    return true; }
  return false;
};
const hitGun = (a, p, q) => { for (const g of guns) { if (g.dead) continue; for (const k of g.kegs) { const [d, t] = segDist(p, q, k[0], k[1], k[2]); if (d < .62) { a.st = 0; g.hp--; const x = lerp(p.x, q.x, t); fx.sparks(x, k[1], k[2], 16, 6); fx.smoke(x, k[1], k[2], .5, 4, '#55504a'); S.hits++; mark(true, g.hp <= 0); if (g.hp <= 0) blowGun(g); else say(`โดนถังดินปืน เหลืออีก ${g.hp} ดอก`, 1.6); return true; } } } return false; };

const stepArrows = dt => {
  const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n;
  for (const a of arrows.list) { if (a.st !== 1) { if (a.st) { a.t += dt; if (a.t > 40 || (a.st === 3 && !foes.list.includes(a.on))) a.st = 0; } continue; }
    for (let i = 0; i < n && a.st === 1; i++) { a.t += h; const p = { x: a.x, y: a.y, z: a.z }; a.vy -= GRAV * h; a.x += a.vx * h; a.y += a.vy * h; a.z += a.vz * h;
      const pl = G.PAR / 2; if ((p.z - pl) * (a.z - pl) < 0) { const t = (pl - p.z) / (a.z - p.z), x = lerp(p.x, a.x, t), y = lerp(p.y, a.y, t); if (W.blocked(x, y)) { a.x = x; a.y = y; a.z = a.vz > 0 ? 0 : G.PAR; stick(a, '#a9a7a2'); break; } }
      if (a.team === 'foe') { if (S.mode === 'play' || S.mode === 'relief') { const ey = G.WALK + P.eye; let hit = false; for (const y of [ey, ey - .4, ey - .85]) if (y > G.WALK + .15 && segDist(p, a, P.x, y, P.z)[0] < .3) hit = true; if (hit) { a.st = 0; hurt(13, a.x0, a.z0); break; } if (!a.whiz && a.z > P.z - 1.5 && Math.hypot(a.x - P.x, a.y - ey) < 2.2) { a.whiz = true; snd.whiz(pan(a.x, a.z)); } } }
      else if (hitFoe(a, p, a) || hitGun(a, p, a)) break;
      const onWalk = a.z > .6 && a.z < 4.2 && Math.abs(a.x) < 17 && p.y > G.WALK - .3, f = onWalk ? G.WALK + .04 : a.z > 16 || a.z < -260 ? -30 : G.ground(a.x, a.z); if (a.y < f) { a.y = f; stick(a, '#6f5d45'); }
      for (const tx of [-22, 22, 38]) if (Math.hypot(a.x - tx, a.z - 2.4) < 5.6 && a.y < 14 && a.team !== 'pal') { stick(a, '#a9a7a2'); break; }
      if (a.t > 9) a.st = 0; } }
};
const stick = (a, c) => { a.st = 2; a.t = 0; if (a.team !== 'pal') { fx.smoke(a.x, a.y, a.z, .12, 3, c); snd.thud(clamp(vol(a.x, a.z), 0, .9), pan(a.x, a.z)); } };
const drawArrows = () => { const q = arrows.q, m = arrows.m, s = arrows.s, p = arrows.p, d = arrows.d; let n = 0;
  for (const a of arrows.list) { if (!a.st) continue; d.set(a.vx, a.vy, a.vz).normalize(); q.setFromUnitVectors(arrows.Z, d); p.set(a.x, a.y, a.z); if (a.st > 1) p.addScaledVector(d, .1); m.compose(p, q, s);
    if (a.st === 3) { if (!a.rel) a.rel = a.on.M.clone().invert().multiply(m); m.multiplyMatrices(a.on.M, a.rel); } arrowMesh.setMatrixAt(n++, m); } arrowMesh.count = n; arrowMesh.instanceMatrix.needsUpdate = true; };

// ---------- enemies
const foe = (kind, x, z, o = {}) => foes.add({ kind, x, z, y: G.ground(x, z), hp: kind === 'knight' ? 4 : 2, gear: kind === 'archer' ? 'bow' : kind === 'knight' ? 'sword' : kind === 'crew' ? '' : R() < .5 ? 'bill' : 'sword', shield: kind === 'knight' || (kind === 'foot' && R() < .25), st: 'run', pose: 'run', ...o });
const kill = (s, a) => { if (s.dead) return; s.dead = true; s.pose = 'dead'; s.v = 0; s.dt = 0; s.vy = s.st === 'climb' ? 0 : 1.2; s.vx = a ? clamp(a.vx * .03, -1, 1) : rr(-1, 1); s.vz = s.st === 'climb' ? -1.6 : a ? clamp(a.vz * .035, -2, 2) : rr(-1, 1); s.dir = s.vz > 0 ? 1 : -1; if (Math.cos(s.yaw) < 0) s.dir *= -1; s.y0 = s.tilt; s.roll = rr(-.3, .3); snd.shout(clamp(vol(s.x, s.z) * 1.2, .08, .8), pan(s.x, s.z)); };
const gapXs = () => [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => (i + .5) * G.PERIOD).filter(x => !ladders.some(l => Math.abs(l.x - x) < 1.5));
const squad = kn => { const xs = gapXs(), x = xs[R() * xs.length | 0] ?? 0, L = { x, z: -84, y: 0, th: -1.5, st: 'carry', t: 0, raises: 2, men: [], g: mkLadder(), fade: 1 }; scene.add(L.g); ladders.push(L); for (let i = 0; i < 6; i++) { const s = foe(kn && i > 1 ? 'knight' : 'foot', x + rr(-3, 3), -86 - i * 1.6); if (s) { s.L = L; L.men.push(s); } } };
const mkLadder = () => { const g = [], H = 10.7; for (const x of [-.24, .24]) { const r = new THREE.CylinderGeometry(.035, .045, H, 6); r.translate(x, H / 2, 0); g.push(r); } for (let i = 0; i < 27; i++) { const r = new THREE.CylinderGeometry(.021, .021, .5, 5); r.rotateZ(Math.PI / 2); r.translate(0, .3 + i * .39, 0); g.push(r); } const m = new THREE.Mesh(G.merge(g), W.mat.wood); m.castShadow = true; return m; };
const go = (s, tx, tz, sp, dt) => { const dx = tx - s.x, dz = tz - s.z, d = Math.hypot(dx, dz), m = Math.min(d, sp * dt); if (d > .04) { s.x += dx / d * m; s.z += dz / d * m; } s.v = lerp(s.v || 0, d > .12 ? sp : 0, .2); if (d > .3) turn(s, Math.atan2(dx, dz), dt); return d; };
const turn = (s, a, dt) => { let d = (a - s.yaw) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; s.yaw += d * Math.min(1, dt * 7); };
const LEAN = .372, TOPL = 10.45;
const stepLadders = dt => { for (const L of ladders) { L.t += dt; const men = L.men.filter(s => !s.dead); L.n = men.length;
    if (L.st === 'carry') { const slow = L.z > -16.5 && L.z < -5.5 ? .62 : 1; if (men.length) L.z += (men.length > 1 ? 3.5 : 1.7) * slow * dt; else { L.st = 'gone'; L.t = 0; } L.y = G.ground(L.x, L.z) + 1.42 * (men.length ? 1 : 0); L.back = G.ground(L.x, L.z - 9.5) + 1.42; L.th = -Math.PI / 2 + Math.atan2(L.back - L.y, 9.5) * (men.length ? 1 : 0); if (L.z >= -3.95) { L.z = -3.95; L.st = 'raise'; L.t = 0; L.th0 = L.th; } }
    else if (L.st === 'raise') { if (!men.length) { L.st = 'fall'; L.w = 0; } const k = clamp(L.t / 2.6, 0, 1); L.y = lerp(L.y, G.ground(L.x, L.z), .1); L.th = lerp(L.th0, LEAN, k * k * (3 - 2 * k)); if (k >= 1) { L.st = 'up'; L.t = 0; snd.thud(.9, pan(L.x, 0)); if (Math.abs(P.x - L.x) < 12) say('บันไดพาดกำแพงแล้ว', 1.4); } }
    else if (L.st === 'up') { L.y = G.ground(L.x, L.z); if (!men.length && L.t > 4) { L.st = 'fall'; L.w = 0; } }
    else if (L.st === 'fall') { L.w = (L.w || 0) + (1.1 + Math.abs(L.th)) * 1.9 * dt; L.th -= L.w * dt; if (L.th < -1.52) { L.th = -1.52; L.st = 'down'; L.t = 0; L.raises--; fx.smoke(L.x, .4, -9, 1, 12, '#8b7a60'); snd.crash(.35, pan(L.x, -9)); } }
    else if (L.st === 'down') { if (L.t > 5) { if (L.raises > 0 && men.length > 1) { L.st = 'raise'; L.t = 0; L.th0 = L.th; } else { L.st = 'gone'; L.t = 0; men.forEach(s => { s.st = 'flee'; }); } } }
    else if (L.st === 'gone' && L.t > 5) { L.fade -= dt * .5; L.y -= dt * .4; }
    L.g.position.set(L.x, L.y, L.z); L.g.rotation.x = L.th; }
  for (const L of ladders.filter(l => l.fade <= 0)) { scene.remove(L.g); L.g.geometry.dispose(); } ladders = ladders.filter(l => l.fade > 0); };
const pushLadder = L => { L.st = 'fall'; L.w = .5; snd.crash(.25, 0); let n = 0; for (const s of L.men) if (!s.dead && s.st === 'climb') { kill(s); n++; S.kills++; } score(150 + n * 100, n ? `ผลักบันได ร่วง ${n} คน` : 'ผลักบันได'); P.shake = .25; };

const stepFoes = dt => { const playing = S.mode === 'play';
  for (const s of foes.list) { s.t += dt;
    if (s.dead) { s.dt += dt; const floor = s.y > G.WALK - .7 && s.z > .5 && s.z < 4.2 ? G.WALK : G.ground(s.x, s.z); if (s.y > floor + .13 || s.vy > 0) { s.vy -= GRAV * dt; s.y += s.vy * dt; s.x += s.vx * dt; s.z += s.vz * dt; if (s.z > -.2 && s.y < G.WALK - .5) s.z = -.3; if (s.y < floor + .12) { s.y = floor + .12; s.vy = 0; fx.smoke(s.x, s.y, s.z, .35, 3, '#83725a'); } } const k = clamp(s.dt / .55, 0, 1); s.tilt = lerp(s.y0 || 0, 1.5 * s.dir, k * k); if (s.dt > 14) s.y -= dt * .25; continue; }
    if (s.st === 'flee') { s.pose = 'run'; go(s, s.x + Math.sign(s.x || 1) * .3, -140, 4.4, dt); s.y = G.ground(s.x, s.z); if (s.z < -96) s.gone = true; continue; }
    if (s.L) { const L = s.L, live = L.men.filter(m => !m.dead), i = live.indexOf(s);
      if (s.st === 'top') { s.y = G.WALK; const d = Math.abs(P.x - s.x), side = Math.sign(s.x - P.x) || 1; if (s.hop < 1) { s.hop += dt * 2; s.z = lerp(.2, 1.7, s.hop); s.y = G.WALK + Math.sin(clamp(s.hop, 0, 1) * Math.PI) * .5 + (1 - clamp(s.hop, 0, 1)) * .7; s.tilt = 0; s.pose = 'run'; continue; }
        if (d > 1.2) { s.pose = 'run'; go(s, P.x + side * 1.05, clamp(P.z, 1.2, 3), 2.5, dt); s.act = 0; s.cd = .35; } else { s.v = 0; s.pose = 'fight'; turn(s, Math.atan2(P.x - s.x, P.z - s.z), dt); s.cd -= dt; if (s.cd < 0) { s.act += dt * 1.9; if (s.act > .5 && !s.did) { s.did = true; if (playing && d < 1.6) hurt(s.kind === 'knight' ? 20 : 14, s.x, s.z); } if (s.act >= 1) { s.act = 0; s.did = false; s.cd = .7; } } }
        if (playing) S.castle -= dt * .5; continue; }
      if (s.st === 'climb') { if (L.st !== 'up') { kill(s); continue; } s.pose = 'climb'; s.v = 1; const ahead = L.men.find(m => m !== s && !m.dead && m.st === 'climb' && m.k > s.k && m.k - s.k < .2); if (!ahead) s.k += dt * (s.kind === 'knight' ? .085 : .11); const h = s.k * TOPL; s.x = L.x; s.y = L.y + Math.cos(LEAN) * h - .3; s.z = L.z + Math.sin(LEAN) * h - .36; s.yaw = 0; s.tilt = LEAN * .7; if (s.k >= .985) { s.st = 'top'; s.hop = 0; s.cd = .4; s.tilt = 0; s.act = 0; if (playing) say('ข้าศึกขึ้นกำแพง', 1.6, true); } continue; }
      if (L.st === 'carry') { const side = i % 2 ? .36 : -.36; s.pose = i < 4 ? 'carry' : 'run'; go(s, L.x + (i < 4 ? side : side * 4.4), L.z - .9 - (i < 4 ? i * 2.3 : (i - 3) * 2.6), 4.6, dt); if (i < 4) turn(s, 0, dt * 3); }
      else if (L.st === 'raise') { s.pose = i < 3 ? 'work' : 'idle'; go(s, L.x + (i % 2 ? .7 : -.7) * (1 + (i >> 1) * .5), L.z - .6 - (i >> 1) * 1.1, 3, dt); turn(s, 0, dt); }
      else if (L.st === 'up') { const busy = live.some(m => m.st === 'climb' && m.k < .24); s.pose = 'run'; const d = go(s, L.x + (busy || live.find(m => m.st !== 'climb' && m.st !== 'top') !== s ? (i % 2 ? .8 : -.8) * (1 + (i >> 1) * .4) : 0), L.z - .5 - (busy ? (i >> 1) * .9 : 0), 3, dt); if (!s.v || s.v < .2) s.pose = 'idle'; if (!busy && d < .5 && Math.abs(s.x - L.x) < .5) { s.st = 'climb'; s.k = .03; } }
      else { s.pose = 'idle'; go(s, s.x, Math.min(s.z, -5), 2.4, dt); turn(s, 0, dt); }
      s.y = G.ground(s.x, s.z); continue; }
    if (s.kind === 'archer') { s.y = G.ground(s.x, s.z); if (go(s, s.tx, s.tz, 3.6, dt) > .3) { s.pose = 'run'; s.cd = rr(.4, 2.4); continue; } s.v = 0; turn(s, Math.atan2(P.x - s.x, P.z - s.z), dt); s.cd -= dt; s.pose = 'aim'; const atMe = s.tgt !== 1;
      if (s.cd < 0) { s.act = Math.min(1, s.act + dt * .85); s.pitch = -.16; if (s.act >= 1 && s.cd < -1.5) { s.act = 0; s.cd = rr(2.4, 5); const e = .5 + Math.hypot(s.x - P.x, s.z - P.z) * .009, y0 = s.y + 1.45, t = atMe ? [P.x + P.vx * .5, G.WALK + P.eye - .15, P.z] : [rr(-14, 14), 10, 1]; const b = ballistic(t[0] + rr(-e, e) - s.x, t[1] + rr(-e, e) * .7 - y0, t[2] - s.z - .4, 41); shootArrow(s.x, y0, s.z + .4, b[0], b[1], b[2], 'foe'); s.tgt = R() < .3 ? 1 : 0; } } else s.act = Math.max(0, s.act - dt * 3); continue; }
    if (s.kind === 'crew') { const g = s.gun; s.y = G.ground(s.x, s.z); if (g.dead) { s.st = 'flee'; continue; } const o = [[-1.25, -1.6], [1.15, -.9], [-1.1, .5]][s.slot]; if (go(s, g.x + o[0], g.z + o[1], 3.4, dt) > .3) { s.pose = 'run'; continue; } s.v = 0; s.pose = g.t < 2.4 ? (s.slot ? 'idle' : 'cheer') : 'work'; turn(s, s.slot === 1 ? -1.2 : 1.1, dt); }
  }
  foes.list = foes.list.filter(s => !s.gone && !(s.dead && s.dt > 17));
};

// ---------- bombards
const mkGun = (x, big) => { const z = -84 - (big ? 3 : 0), y = G.ground(x, z), g = new THREE.Group(), k = big ? 1.45 : 1, m = W.mat, A = (geo, mat) => { const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; g.add(o); return o; }, p = [[0, -1.5], [.3, -1.48], [.32, -.7], [.25, -.68], [.25, -.6], [.42, -.58], [.4, .2], [.41, 1.2], [.47, 1.22], [.47, 1.36], [.27, 1.36], [.25, .7], [0, .7]].map(a => new THREE.Vector2(a[0] * k, a[1] * k)), b = new THREE.LatheGeometry(p, 22); b.rotateX(Math.PI / 2 - .16);
  A(b, big ? m.bronze : m.iron).position.y = 1.0 * k; for (let i = 0; i < 6; i++) { const t = new THREE.TorusGeometry(.42 * k, .035 * k, 6, 20), o = A(t, m.iron), d = (-.45 + i * .3) * k; o.rotation.x = -.16; o.position.set(0, 1.0 * k + d * .16, d); }
  A(G.merge([G.box(1.3 * k, .34, 3.6 * k, 0, .3 * k, -.2, 1.4), G.box(1.7 * k, .24, .3, 0, .1, 1 * k, 1.4), G.box(1.7 * k, .24, .3, 0, .1, -1.4 * k, 1.4), G.box(.24, .5 * k, 1.8 * k, -.56 * k, .62 * k, .1, 1.4), G.box(.24, .5 * k, 1.8 * k, .56 * k, .62 * k, .1, 1.4)]), m.wood);
  const sh = []; for (const s of [-1, 1]) { const q = G.box(1.7, 2.5, .13, 0, 0, 0, 1.6); q.rotateX(.22); q.rotateY(s * .22); q.translate(s * 1.62 * k, 1.2, 1.5 * k); sh.push(q); } A(G.merge(sh), m.dark);
  const kx = 3.1 * k, kegs = [[kx, .42, -.1], [kx + .72, .42, .1], [kx + .34, 1.16, 0]]; for (const q of kegs) { const c = new THREE.LatheGeometry([[0, -.4], [.27, -.4], [.36, 0], [.27, .4], [0, .4]].map(a => new THREE.Vector2(...a)), 16); A(c, m.wood).position.set(...q); for (const h of [-.2, .2]) { const o = A(new THREE.TorusGeometry(.33, .025, 6, 18), m.iron); o.rotation.x = Math.PI / 2; o.position.set(q[0], q[1] + h, q[2]); } }
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(.9, .6), new THREE.MeshStandardMaterial({ color: '#c42a20', side: THREE.DoubleSide, roughness: 1 })); fl.position.set(kx + .9, 3.1, -.5); g.add(fl); A(new THREE.CylinderGeometry(.03, .04, 3.4, 6), m.dark).position.set(kx + .44, 1.7, -.5);
  g.position.set(x, y, z); scene.add(g); const o = { x, y, z, k, big, g, kegs: kegs.map(q => [x + q[0], y + q[1], z + q[2]]), hp: big ? 4 : 2, t: rr(10, 13), dead: false, crews: 2, name: big ? 'Messenger' : 'ปืนใหญ่' }; guns.push(o); crew(o); };
const crew = g => { g.crews--; for (let i = 0; i < 3; i++) foe('crew', g.x + rr(-4, 4), g.z - 12 - i * 2, { gun: g, slot: i }); };
const blowGun = g => { g.dead = true; fx.boom(g.x + 2, g.y + 1, g.z, 2.6); fx.boom(g.x, g.y + 1.4, g.z, 2); fx.rubble(g.x, g.y + 1, g.z, 16, .3); fx.smoke(g.x, g.y + 3, g.z, 3.5, 26, '#3a3530'); snd.boom(1.1, pan(g.x, g.z)); P.shake = .7; let n = 0; for (const s of foes.list) if (!s.dead && Math.hypot(s.x - g.x, s.z - g.z) < 8) { kill(s); s.vy = rr(4, 8); s.vz = rr(-3, 3); s.vx = rr(-4, 4); n++; S.kills++; } g.g.rotation.set(.1, .3, .34); g.g.position.y -= .2; g.g.children.forEach((c, i) => { if (i > 9 + 0) c.visible = false; }); score(g.big ? 1500 : 800, g.big ? 'Messenger ระเบิดคาแท่น' : 'ทำลายปืนใหญ่'); };
const stepGuns = dt => { for (const g of guns) { if (g.dead) { if (R() < dt * 5) fx.smoke(g.x + rr(-1, 1), g.y + 1, g.z, 1.1, 1, '#2f2b28'); continue; } const men = foes.list.filter(s => s.gun === g && !s.dead); if (!men.length) { g.idle = (g.idle || 0) + dt; if (g.idle > 11 && g.crews > 0) { g.idle = 0; crew(g); } continue; }
    if (!men.some(s => Math.hypot(s.x - g.x, s.z - g.z) < 4)) continue; g.t -= dt * (men.length > 1 ? 1 : .6); if (g.t < 2.4) { if (R() < dt * 26) fx.sparks(g.x, g.y + 1.5 * g.k, g.z - 1 * g.k, 1, 2); if (!g.warned) { g.warned = true; say(`${g.name} กำลังจะยิง หลบให้ห่างใบเสมา`, 2.2, true); } }
    if (g.t <= 0) { g.t = g.big ? 12 : 14; g.warned = false; const y = g.y + 1.2 * g.k, z = g.z + 1.6 * g.k, near = W.merlons.filter(m => m.alive && Math.abs(m.x - P.x) < 7), m = near.length && R() < .62 ? near[R() * near.length | 0] : null, t = m ? [m.x, G.SILL + .7, 0, m] : [rr(-15, 15), rr(4, 8.4), -.1, null], b = ballistic(t[0] - g.x, t[1] - y, t[2] - z, 74); balls.push({ x: g.x, y, z, vx: b[0], vy: b[1], vz: b[2], m: t[3], big: g.big, mesh: mkBall(g.big) }); fx.boom(g.x, y, z + .4, 1.1 * g.k); fx.smoke(g.x, y, z + 1, 1.6 * g.k, 24, '#cfcac0', 9); snd.boom(g.big ? 1 : .75, pan(g.x, g.z), .24); P.shake = Math.max(P.shake, .2); } } };
const mkBall = big => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(big ? .36 : .25, 1), W.mat.stone); m.castShadow = true; scene.add(m); return m; };
const stepBalls = dt => { for (const b of balls) { b.vy -= GRAV * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.mesh.position.set(b.x, b.y, b.z); if (R() < dt * 50) fx.put({ x: b.x, y: b.y, z: b.z, s0: .4, s1: 1.4, l: .9, al: .3, c: '#c8c3ba' });
    if (b.z > -.15) { b.done = true; scene.remove(b.mesh); const m = b.m && b.m.alive ? b.m : null; if (m) { m.alive = false; m.mesh.visible = false; } fx.rubble(b.x, b.y, .3, m ? 26 : 14, m ? .3 : .22, m ? 4 : -5); fx.smoke(b.x, b.y, .2, 1.5, 22, '#b3aca0', m ? 3 : -4); snd.crash(clamp(vol(b.x, 0) * 1.4, .3, 1), pan(b.x, 0)); S.castle -= b.big ? 9 : 5; const d = Math.hypot(b.x - P.x, P.z * .7); if (m && d < 2.7) hurt(Math.round(12 + 34 * (1 - d / 2.7)), b.x, -4); P.shake = Math.max(P.shake, d < 6 ? .95 : .4); } } balls = balls.filter(b => !b.done); };

// ---------- allies
const pal = (x, y, z) => pals.add({ kind: 'pal', x, y, z, yaw: Math.PI, gear: 'bow', pose: 'aim', cd: rr(1, 6), hp: 9, home: true });
const setPals = () => { pals.clear(); for (const [cx, cz, r, y] of [[-22, 2.4, 4.3, 14], [22, 2.4, 4.3, 14], [38, 2.4, 4.3, 14], [-4, 20, 4.1, 21], [12, 20, 4.1, 21]]) for (const a of [-.62, 0, .62]) pal(cx + Math.sin(a) * r, y, cz - Math.cos(a) * r); };
const stepPals = dt => { for (const s of pals.list) { if (!s.home) { s.pose = 'run'; go(s, s.tx, s.tz, 6.2, dt); s.y = G.ground(s.x, s.z); if (s.v < .4) s.pose = 'cheer'; continue; } if (S.mode === 'relief') { s.pose = 'cheer'; continue; } s.cd -= dt; if (s.cd < 0) { s.act = Math.min(1, s.act + dt); if (!s.tg || s.tg.dead) { const L = foes.list.filter(f => !f.dead && f.z < -4 && f.z > -70); s.tg = L[R() * L.length | 0]; if (!s.tg) { s.act = 0; s.cd = 1.5; continue; } } const f = s.tg; turn(s, Math.atan2(f.x - s.x, f.z - s.z), dt); s.pitch = .1; if (s.act >= 1 && s.cd < -1.7) { const e = 1.1, b = ballistic(f.x + rr(-e, e) - s.x, f.y + 1.1 - s.y - 1.45, f.z + rr(-e, e) + (f.v || 0) * 1 - s.z, 52); shootArrow(s.x, s.y + 1.45, s.z - .4, b[0], b[1], b[2], 'pal', .6); s.act = 0; s.cd = rr(4, 8); s.tg = null; } } } };

// ---------- player
const hurt = (n, fx0, fz) => { if (S.mode !== 'play') return; S.hp -= n; P.hurtT = 0; P.shake = Math.max(P.shake, .45); snd.hurt(); const a = Math.atan2(fx0 - P.x, -(fz - P.z)) + P.yaw; $('hurt').style.setProperty('--a', a + 'rad'); $('hurt').classList.remove('on'); void $('hurt').offsetWidth; $('hurt').classList.add('on'); if (S.hp <= 0) lose('hp'); };
const near = () => { const L = ladders.find(l => l.st === 'up' && Math.abs(l.x - P.x) < 1.35 && P.z < 2.1), s = foes.list.find(f => !f.dead && f.st === 'top' && Math.hypot(f.x - P.x, f.z - P.z) < 1.9); return { L, s }; };
const shove = () => { if (S.mode !== 'play') return; const { L, s } = near(); if (s) { s.hp--; s.x += Math.sign(s.x - P.x || 1) * 1.3; s.act = 0; s.cd = 1.1; snd.thud(1, 0); fx.smoke(s.x, s.y + 1, s.z, .3, 4); if (s.hp <= 0) { kill(s); S.kills++; score(120, 'ผลักตก'); } else P.shake = .15; } else if (L) pushLadder(L); };
const nockable = () => S.mode === 'play' && P.load >= 1 && S.arrows > 0;
const press = () => { if (S.mode !== 'play') return; if (S.arrows <= 0) { say('ลูกธนูหมด เดินไปหยิบที่ตะกร้า', 1.6, true); return; } P.drawing = true; };
const release = () => { if (!P.drawing) return; P.drawing = false; if (P.draw < .16 || P.load < 1) { return; } const k = P.draw, c = Math.cos(P.pitch), up = .021, sp = 20 + 45 * k, wob = P.held > 2.6 ? Math.min(.02, (P.held - 2.6) * .008) : 0, a = P.yaw + rr(-wob, wob), b = P.pitch + up + rr(-wob, wob), cb = Math.cos(b), dx = -Math.sin(a) * cb, dy = Math.sin(b), dz = -Math.cos(a) * cb, y = G.WALK + P.eye;
  const ar = shootArrow(P.x + dx * .3 + Math.cos(P.yaw) * .04, y + dy * .3 - .05, P.z + dz * .3, dx * sp, dy * sp, dz * sp, 'me', k); ar.x0 = P.x; ar.z0 = P.z; S.arrows--; S.shots++; P.load = 0; P.draw = 0; P.held = 0; P.twang = 1; P.shake = Math.max(P.shake, .06); snd.loose(k); hud(); };

const stepPlayer = dt => {
  const act = S.mode === 'play' || S.mode === 'relief', sp = P.drawing ? 1.7 : P.duck ? 1.9 : 3.6; P.duck = !!inp.duck; let ix = clamp(inp.r - inp.l + inp.sx, -1, 1), iz = clamp(inp.b - inp.f + inp.sy, -1, 1); if (!act) ix = iz = 0; const c = Math.cos(P.yaw), s = Math.sin(P.yaw), wx = (ix * c + iz * s) * sp, wz = (iz * c - ix * s) * sp; P.vx = lerp(P.vx, wx, 1 - Math.exp(-dt * 11)); P.vz = lerp(P.vz, wz, 1 - Math.exp(-dt * 11));
  let nx = P.x + P.vx * dt, nz = P.z + P.vz * dt; const open = x => Math.abs(x) < 16.6 && !W.merlons.some(m => m.alive && Math.abs(x - m.x) < G.MER + .17), deep = P.z < .98;
  if (deep && !open(nx)) nx = P.x; nx = clamp(nx, -G.HALF, G.HALF); nz = clamp(nz, open(nx) ? .3 : 1, 3.55); P.x = nx; P.z = nz;
  P.eye = lerp(P.eye, P.duck ? .62 : 1.62, 1 - Math.exp(-dt * 12)); const mv = Math.hypot(P.vx, P.vz); P.bob += mv * dt * 2.6;
  if (P.load < 1) { const o = P.load; P.load = Math.min(1, P.load + (S.arrows > 0 ? dt / .72 : 0)); if (o < .8 && P.load >= .8) snd.nock(); }
  if (P.drawing && P.load >= 1) { const o = P.draw; P.draw = Math.min(1, P.draw + dt / .82); if ((o * 6 | 0) !== (P.draw * 6 | 0)) snd.creak(); if (P.draw >= 1) P.held += dt; } else { P.draw = Math.max(0, P.draw - dt * 5); P.held = 0; }
  P.rest = lerp(P.rest, S.mode !== 'play' || (!P.drawing && P.idle > 2.6) ? 1 : 0, 1 - Math.exp(-dt * 6)); P.idle = P.drawing || P.load < 1 ? 0 : (P.idle || 0) + dt; P.twang = Math.max(0, P.twang - dt * 3); P.shake = Math.max(0, P.shake - dt * 1.5); P.hurtT += dt;
  if (act) { if (P.hurtT > 7) S.hp = Math.min(100, S.hp + dt * 3); const bk = W.baskets.find(b => Math.hypot(b.x - P.x, b.z - P.z) < 1.6); if (bk && S.arrows < MAXA && !P.drawing) { refillT += dt; if (refillT > .11) { refillT = 0; S.arrows++; snd.nock(); hud(); } } }
  const sh = calm ? 0 : P.shake * P.shake * .06, by = Math.sin(P.bob * 2) * .022 * Math.min(1, mv / 3), fov = lerp(1, .74, smooth(.1, 1, P.draw)) * (cam.aspect < .8 ? 88 : 72), tired = P.held > 2.6 ? Math.min(.012, (P.held - 2.6) * .005) : 0;
  cam.position.set(P.x, G.WALK + P.eye + by, P.z); cam.rotation.set(P.pitch + rr(-sh, sh) + Math.sin(S.t * 7) * tired, P.yaw + rr(-sh, sh) + Math.cos(S.t * 5.3) * tired, rr(-sh, sh) * .5 - ix * .008); if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
  B.update(P.draw, P.load, P.rest, S.t, { x: Math.cos(P.bob) * .006 * Math.min(1, mv / 3) - P.lx * .6, y: Math.sin(P.bob * 2) * .005 * Math.min(1, mv / 3) + P.ly * .6 }, P.twang); P.lx *= .86; P.ly *= .86;
};
P.lx = P.ly = 0;
const look = (dx, dy) => { const k = (cam ? cam.fov / 72 : 1) * .0021; P.yaw -= dx * k; P.pitch = clamp(P.pitch - dy * k, -1.25, 1.1); P.lx = clamp(P.lx + dx * .00012, -.03, .03); P.ly = clamp(P.ly + dy * .00012, -.03, .03); };

// ---------- HUD and screens
let sayT = 0, hot = '';
const text = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
const say = (s, t = 2, bad) => { const e = $('say'); e.textContent = s; e.className = 'on' + (bad ? ' bad' : ''); sayT = t; };
const score = (n, why) => { S.score += n; const d = document.createElement('div'); d.textContent = `+${n}${why ? '  ' + why : ''}`; $('feed').prepend(d); while ($('feed').children.length > 4) $('feed').lastChild.remove(); setTimeout(() => d.remove(), 2600); hud(); };
const mark = (big, dead) => { const e = $('mark'); e.className = ''; void e.offsetWidth; e.className = 'on' + (big ? ' big' : '') + (dead ? ' dead' : ''); };
const hud = () => { $('hp').style.setProperty('--v', clamp(S.hp, 0, 100) / 100); $('cas').style.setProperty('--v', clamp(S.castle, 0, 100) / 100); text('hpn', Math.max(0, Math.ceil(S.hp)) + ''); text('can', Math.max(0, Math.ceil(S.castle)) + ''); text('arr', S.arrows + ''); $('quiver').classList.toggle('low', S.arrows < 6); text('pts', S.score.toLocaleString('en-US')); };
const waveOf = n => n < WAVES.length ? WAVES[n] : S.end ||= endless(n);
const beginWave = n => { S.wave = n; S.end = null; const w = waveOf(n); W.setHour(n, false); queue = w.q.map(q => [...q]); wt = 0; gap = 0; text('wv', n < WAVES.length ? `ระลอก ${n + 1} จาก ${WAVES.length}` : 'ปี 1408'); text('wn', w.name); $('card').querySelector('b').textContent = w.name; $('card').querySelector('span').textContent = w.tip; $('card').className = 'on'; setTimeout(() => { $('card').className = ''; }, 5200); snd.horn(true); for (let i = 0; i < 6; i++) setTimeout(() => S.mode === 'play' && snd.drum(), 1500 + i * 520); };
const spawn = q => { const k = q[0]; if (k === 'sq') squad(false); else if (k === 'kn') squad(true); else if (k === 'ar') for (let i = 0; i < q[2]; i++) { const x = (i - (q[2] - 1) / 2) * 6 + rr(-2, 2); foe('archer', x, -84 - R() * 6, { tx: x, tz: rr(-46, -32), cd: 1, act: 0 }); } else mkGun(q[2], k === 'big'); };
const stepWave = dt => { if (S.mode !== 'play') return; wt += dt; while (queue.length && queue[0][1] <= wt) spawn(queue.shift()); queue.sort((a, b) => a[1] - b[1]); const alive = foes.list.filter(s => !s.dead && s.st !== 'flee').length; text('left', alive ? `ข้าศึก ${alive}` : ''); if (!queue.length && !alive && wt > 3) { gap += dt; if (gap > 1.2 && !S.clear) { S.clear = true; score(500 + S.wave * 100, 'ยันระลอกนี้ได้'); if (S.wave === WAVES.length - 1) { relief(); return; } S.hp = Math.min(100, S.hp + 35); S.castle = Math.min(100, S.castle + 10); W.merlons.filter(m => !m.alive).slice(0, 2).forEach(m => { m.alive = true; m.mesh.visible = true; }); say('ข้าศึกถอย เติมลูกธนูให้เต็มก่อนระลอกหน้า', 4); hud(); } if (gap > 7) { S.clear = false; guns.filter(g => g.dead || true).forEach(g => scene.remove(g.g)); guns = []; beginWave(S.wave + 1); } } if (S.castle <= 0) lose('castle'); };
const relief = () => { S.mode = 'relief'; reliefT = 0; text('left', ''); text('wn', 'โอเวนมาถึงแล้ว'); P.drawing = false; S.clear = false; W.setHour(0, false); snd.horn(false); say('ทัพของโอเวน กลินดูร์ มาถึงแล้ว', 6); for (const s of foes.list) if (!s.dead) { s.L = null; s.st = 'flee'; } for (let i = 0; i < 24; i++) pals.add({ kind: 'pal', x: 50 + (i % 6) * 2.6, z: -26 - (i / 6 | 0) * 4 - R() * 2, y: 0, gear: i % 3 ? 'bill' : 'sword', shield: i % 3 === 0, pose: 'run', tx: -16 + (i % 6) * 7 + rr(-2, 2), tz: -30 - (i / 6 | 0) * 6, home: false, hp: 9 }); for (let i = 0; i < 8; i++) foe('foot', rr(-20, 24), rr(-52, -40), { st: 'flee' }); };
const board = () => { const n = S.score > S.best; if (n) { S.best = S.score; try { localStorage.setItem('aber-best', S.best); } catch {} } $('res').innerHTML = [['คะแนน', S.score.toLocaleString('en-US')], ['ล้มข้าศึก', S.kills], ['ยิงศีรษะ', S.heads], ['แม่นยำ', S.shots ? Math.round(S.hits / S.shots * 100) + '%' : '0%'], [n ? 'สถิติใหม่' : 'สถิติเดิม', S.best.toLocaleString('en-US')]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); };
const show = m => { document.body.dataset.mode = m; };
const lose = why => { if (S.mode !== 'play') return; S.mode = 'over'; P.drawing = false; unlock(); board(); text('oh', why === 'hp' ? 'คุณล้มลงบนกำแพง' : 'กำแพงแตกแล้ว'); text('op', S.wave >= WAVES.length ? 'ในประวัติศาสตร์ ปราสาทอเบอริสต์วิธก็เสียให้ทัพอังกฤษในการล้อมครั้งที่สอง ปี 1408 เช่นกัน' : 'กองรักษาการณ์ยังต้องการนักธนูอีกคน ลองยันระลอกนี้ใหม่อีกครั้ง'); $('again').textContent = 'สู้ระลอกนี้ใหม่'; $('again').dataset.act = 'retry'; show('over'); };
const win = () => { S.mode = 'over'; S.won = true; unlock(); board(); text('oh', 'ปราสาทยังเป็นของเวลส์'); text('op', 'ปี 1407 โอเวน กลินดูร์ นำกำลังสดเข้าปราสาทได้และล้มข้อตกลงยอมแพ้ ทัพของเจ้าชายเฮนรีจึงยึดที่นี่ไม่สำเร็จ แต่ปีถัดมาอังกฤษจะกลับมาล้อมอีกครั้ง'); $('again').textContent = 'สู้ต่อในปี 1408'; $('again').dataset.act = 'endless'; show('over'); };
const clearField = () => { foes.clear(); ladders.forEach(l => scene.remove(l.g)); ladders = []; guns.forEach(g => scene.remove(g.g)); guns = []; balls.forEach(b => scene.remove(b.mesh)); balls = []; arrows.list.forEach(a => { a.st = 0; }); setPals(); S.clear = false; };
const start = (n, keep) => { clearField(); if (!keep) Object.assign(S, { score: 0, kills: 0, heads: 0, shots: 0, hits: 0, won: false }); W.repair(); Object.assign(S, { hp: 100, castle: 100, arrows: MAXA }); Object.assign(P, { x: 1.3, z: 1.5, yaw: 0, pitch: -.1, draw: 0, drawing: false, load: 1, rest: 1, idle: 0, hurtT: 9, shake: 0 }); inp.duck = 0; S.mode = 'play'; S.save = { score: S.score, kills: S.kills, heads: S.heads, shots: S.shots, hits: S.hits }; show('play'); hud(); beginWave(n); snap(); };
const pause = () => { if (S.mode !== 'play' && S.mode !== 'relief') return; S.was = S.mode; S.mode = 'pause'; P.drawing = false; unlock(); show('pause'); };
const resume = () => { if (S.mode !== 'pause') return; S.mode = S.was; show('play'); lock(); last = performance.now(); };
const snap = () => window.claude?.hot?.snapshot?.(() => ({ wave: S.wave, save: S.save }));

// ---------- input
// Browsers refuse a new lock for about a second after Esc; that is not a reason to give up on it.
const noLock = () => { if (S.everLocked) say('คลิกหนึ่งครั้งเพื่อกลับมาเล็ง', 2.5); else lockOK = false; };
const lock = () => { if (touch || !lockOK) return; try { const p = ren.domElement.requestPointerLock(); if (p && p.catch) p.catch(noLock); } catch { noLock(); } };
const unlock = () => { if (document.pointerLockElement) document.exitPointerLock(); };
const bind = () => {
  const c = ren.domElement, K = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'duck', ShiftRight: 'duck', KeyC: 'duck' };
  addEventListener('keydown', e => { if (S.mode === 'play' || S.mode === 'relief') { if (K[e.code]) { inp[K[e.code]] = 1; e.preventDefault(); } else if (e.code === 'KeyE' || e.code === 'KeyF') { if (!e.repeat) shove(); } else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) press(); } else if (e.code === 'Escape' || e.code === 'KeyP') pause(); } else if (S.mode === 'pause' && (e.code === 'KeyP')) resume(); if (e.code === 'KeyM' && S.mode !== 'load') sound(); });
  addEventListener('keyup', e => { if (K[e.code]) inp[K[e.code]] = 0; if (e.code === 'Space') release(); });
  addEventListener('blur', () => { for (const k of ['f', 'b', 'l', 'r', 'duck']) inp[k] = 0; if (S.mode === 'play' && !touch) pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) S.locked = S.everLocked = true; else if (S.locked) { S.locked = false; pause(); } }); document.addEventListener('pointerlockerror', noLock);
  addEventListener('mousemove', e => { if (touch || (S.mode !== 'play' && S.mode !== 'relief')) return; if (document.pointerLockElement) look(clamp(e.movementX, -250, 250), clamp(e.movementY, -250, 250)); else if (!lockOK) { P.yaw = -(e.clientX / innerWidth - .5) * 2.5; P.pitch = clamp(-(e.clientY / innerHeight - .5) * 1.7, -1.2, 1); } });
  addEventListener('mousedown', e => { if (touch || e.target !== c) return; if (e.button === 0) { if (!document.pointerLockElement && lockOK) { lock(); return; } press(); } else if (e.button === 2) P.drawing = false; }); addEventListener('mouseup', e => { if (!touch && e.button === 0) release(); }); addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('touchstart', () => { if (!touch) { touch = true; document.body.classList.add('touch'); } }, { passive: true });
  const T = {}, stick = $('stick'), knob = $('knob'); const down = e => { if (e.pointerType === 'mouse') return; e.preventDefault(); const id = e.currentTarget.id, left = id !== 'fire' && e.clientX < innerWidth * .42; if (id === 'fire') press(); T[e.pointerId] = { k: id === 'fire' ? 'fire' : left ? 'mv' : 'look', x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; if (left) { stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; stick.classList.add('on'); } try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} };
  const move = e => { const t = T[e.pointerId]; if (!t) return; if (t.k === 'mv') { const dx = e.clientX - t.x0, dy = e.clientY - t.y0, d = Math.hypot(dx, dy) || 1, m = Math.min(d, 46); inp.sx = dx / d * m / 46; inp.sy = dy / d * m / 46; knob.style.transform = `translate(${dx / d * m}px,${dy / d * m}px)`; } else { look((e.clientX - t.x) * 2.3, (e.clientY - t.y) * 2.3); t.x = e.clientX; t.y = e.clientY; } };
  const up = e => { const t = T[e.pointerId]; if (!t) return; delete T[e.pointerId]; if (t.k === 'mv') { inp.sx = inp.sy = 0; stick.classList.remove('on'); knob.style.transform = ''; } if (t.k === 'fire') release(); };
  for (const el of [c, $('fire')]) { el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }
  $('duck').addEventListener('click', () => { inp.duck = inp.duck ? 0 : 1; $('duck').setAttribute('aria-pressed', !!inp.duck); }); $('shove').addEventListener('click', shove);
  const sound = () => { snd.mute(!snd.on); for (const b of document.querySelectorAll('.snd')) b.textContent = snd.on ? 'ปิดเสียง' : 'เปิดเสียง'; };
  const A = { play: () => start(0), retry: () => { Object.assign(S, S.save); start(S.wave, true); }, endless: () => start(WAVES.length, true), restart: () => start(0), resume, pause, sound };
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; snd.start(); snd.click(); A[b.dataset.act](); if (['play', 'retry', 'endless', 'restart'].includes(b.dataset.act)) { lock(); b.blur(); } });
  addEventListener('resize', size);
};
const size = () => { const w = innerWidth, h = innerHeight; ren.setSize(w, h); cam.aspect = B.cam.aspect = w / h; B.cam.fov = w < h ? 66 : 56; cam.updateProjectionMatrix(); B.cam.updateProjectionMatrix(); fx.m.uniforms.h.value = h * ren.getPixelRatio(); };

// ---------- frame
const env = dt => { for (const f of W.fires) { if (f.torch) { if (R() < dt * 26) fx.put({ x: f.x + rr(-.03, .03), y: f.y, z: f.z, vy: 1, s0: .2, s1: .05, l: .42, al: .85, c: R() < .5 ? '#ff9a3a' : '#ffc765', g: 1 }); continue; } if (R() < dt * 5) fx.put({ x: f.x + rr(-2, 2), y: f.y, z: f.z + rr(-2, 2), vy: 3, s0: 2.6, s1: .8, l: .9, al: .8, c: R() < .5 ? '#ff7a22' : '#ffb04a', g: 1 }); if (R() < dt * 2.2) fx.put({ x: f.x, y: f.y + 2, z: f.z, vx: 1.2, vy: 3.2, s0: 3.4, s1: 15, l: 8.5, al: .5, c: '#39343a', drag: .12 }); } };
G.step = dt => { S.t += dt; W.update(dt); env(dt); fx.m.uniforms.fc.value.copy(scene.fog.color); fx.m.uniforms.fd.value = scene.fog.density; fx.m.uniforms.li.value = clamp(W.amb.intensity * .55 + W.sun.intensity * .12, .25, 1); fx.update(dt);
  if (S.mode !== 'menu') { stepWave(dt); stepLadders(dt); stepFoes(dt); stepGuns(dt); stepBalls(dt); stepPals(dt); stepArrows(dt); }
  if (S.mode === 'relief') { reliefT += dt; if (reliefT > 12) win(); }
  foes.draw(dt); pals.draw(dt); drawArrows();
  if (S.mode === 'menu') { const a = S.t * .05; P.x = 5.5 + Math.sin(a) * .15; P.z = 2.7; P.yaw = -.5 + Math.sin(a * 1.3) * .05; P.pitch = -.2; P.rest = 1; }
  stepPlayer(dt); B.key.color.copy(W.sun.color); B.key.intensity = .5 + W.sun.intensity * .62; B.fill.intensity = .35 + W.amb.intensity * .75; B.fill.color.copy(W.amb.color);
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').className = '';
  if (S.mode === 'play') { hud(); const { L, s } = near(), bk = W.baskets.some(b => Math.hypot(b.x - P.x, b.z - P.z) < 1.6), t = s ? 'ผลักข้าศึก' : L ? 'ผลักบันได' : bk && S.arrows < MAXA ? 'กำลังหยิบลูกธนู' : ''; if (t !== hot) { hot = t; text('hotT', t); $('hot').className = t ? (s || L ? 'on key' : 'on') : ''; $('shove').classList.toggle('on', !!(s || L)); } const k = P.draw; $('cross').style.setProperty('--d', k); $('cross').classList.toggle('full', k >= 1); const f = 50 / Math.tan(cam.fov * Math.PI / 360), v2 = (20 + 45 * k) ** 2; [40, 60, 85].forEach((d, i) => { const e = $('r' + i), a = GRAV * d / (2 * v2) - .021; e.style.top = Math.tan(a) * f + 'vh'; e.style.opacity = k > .9 ? .85 : 0; }); } };
G.render = () => { ren.autoClear = true; ren.render(scene, cam); ren.autoClear = false; ren.clearDepth(); ren.render(B.scene, B.cam); };
let slow = 0, pr = 1;
const frame = now => { if (G.manual) return; requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; if (S.mode === 'pause') return; const dt = clamp(raw, .001, .05); G.step(dt); G.render(); if (raw > .03 && raw < .5) slow++; else slow = Math.max(0, slow - .5); if (slow > 70 && pr > .7) { pr = Math.max(.7, pr - .25); ren.setPixelRatio(pr); size(); slow = 0; } };

G.boot = async () => {
  const step = async (s, k) => { text('ld', s); $('bar').style.setProperty('--v', k); await new Promise(r => setTimeout(r, 16)); };
  hi = !(matchMedia('(pointer:coarse)').matches || G.low); await step('เตรียมสนามรบ', .05);
  ren = G.ren = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); pr = Math.min(devicePixelRatio || 1, hi ? 1.75 : 1.5); ren.setPixelRatio(pr); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.02; $('view').append(ren.domElement);
  scene = G.scene = new THREE.Scene(); cam = G.cam = new THREE.PerspectiveCamera(72, 1, .08, 1400); cam.rotation.order = 'YXZ'; W = G.W = await G.buildWorld(scene, hi, step);
  const pm = new THREE.PMREMGenerator(ren), es = new THREE.Scene(), sk = W.sky.clone(); es.add(sk); const envT = pm.fromScene(es, .03, .1, 1200).texture; scene.environment = envT; scene.environmentIntensity = .32;
  await step('เหลาคันธนู', .82); B = G.B = G.buildBow(1, envT); B.scene.environmentIntensity = .4;
  await step('ระดมพล', .92); fx = G.fx = new G.Fx(scene, hi ? 1100 : 600); foes = G.foes = new G.Army(scene, 90, false); pals = new G.Army(scene, 48, true); snd = G.snd = new G.Sound();
  arrowMesh = new THREE.InstancedMesh(G.arrowGeo(2.6, .84).translate(0, 0, -.84), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), 200); arrowMesh.frustumCulled = false; arrowMesh.castShadow = true; scene.add(arrowMesh); arrows = { i: 0, list: Array.from({ length: 200 }, () => ({ st: 0 })), q: new THREE.Quaternion(), m: new THREE.Matrix4(), s: new THREE.Vector3(1, 1, 1), p: new THREE.Vector3(), d: new THREE.Vector3(), Z: new THREE.Vector3(0, 0, 1) };
  setPals(); bind(); size(); S.mode = 'menu'; G.step(.016); G.render(); await step('พร้อมรบ', 1); text('best', S.best ? 'สถิติของคุณ ' + S.best.toLocaleString('en-US') : ''); show('menu'); last = performance.now(); requestAnimationFrame(frame);
  const h = window.claude?.hot, back = d => { if (d && d.wave > 0) { const b = $('cont'); b.hidden = false; b.textContent = `เล่นต่อจากระลอก ${d.wave + 1}`; b.onclick = () => { Object.assign(S, d.save); snd.start(); start(d.wave, true); lock(); }; } }; if (h?.ready) h.ready(back); else back(h?.data);
};
Object.assign(G, { start, press, release, shove, spawn, pause, resume, beginWave, relief, ballistic, WAVES, inp });
G.live = () => ({ ladders, guns, balls, queue, arrows: arrows.list, foes: foes.list, pals: pals.list }); // read by the tests
}
