// Soldiers: jointed figures drawn with instancing, so a whole assault costs a handful of draw calls.
{
const G = window.G, { lerp, clamp } = G;
const LIMBS = ['torso', 'head', 'helm', 'uaL', 'uaR', 'faL', 'faR', 'thL', 'thR', 'shL', 'shR'], GEAR = ['sword', 'bill', 'bow', 'shield'];
let kit;
const build = () => {
  if (kit) return kit; const lathe = (p, seg = 14, sz = 1) => { const g = new THREE.LatheGeometry(p.map(a => new THREE.Vector2(...a)), seg); g.scale(1, 1, sz); return g; }, mv = (g, x, y, z) => (g.translate(x, y, z), g), T = G.tint;
  const limb = (r0, r1, l) => { const g = new THREE.CapsuleGeometry(1, 1, 4, 10); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = clamp(.5 - y, 0, 1), r = lerp(r0, r1, t); p.setXYZ(i, p.getX(i) * r, y > .5 ? (y - .5) * r0 : y < -.5 ? -l + (y + .5) * r1 : -t * l, p.getZ(i) * r); } g.computeVertexNormals(); return g; };
  const torso = lathe([[.245, -.33], [.235, -.24], [.2, -.06], [.165, .03], [.185, .16], [.222, .32], [.226, .42], [.2, .5], [.13, .565], [.06, .6]], 24); torso.rotateY(-Math.PI / 2); torso.scale(1, 1, .74); torso.computeVertexNormals();
  const face = [T(mv(new THREE.SphereGeometry(.098, 16, 12), 0, .135, .005), '#c08d70'), T(mv(new THREE.ConeGeometry(.02, .05, 6), 0, .125, .105), '#b57f64'), T(mv(new THREE.BoxGeometry(.03, .009, .02), .034, .152, .088), '#1b1411'), T(mv(new THREE.BoxGeometry(.03, .009, .02), -.034, .152, .088), '#1b1411')]; { const b = new THREE.SphereGeometry(.085, 12, 8, 0, 6.3, 1.7, 1.2); b.scale(1, 1.15, 1); face.push(T(mv(b, 0, .125, .018), '#5a3b26')); }
  const helm = [lathe([[.178, .172], [.12, .192], [.112, .2], [.111, .235], [.094, .275], [.055, .305], [0, .316]], 20), lathe([[.165, -.055], [.13, -.01], [.1, .04], [.103, .1]], 16)];
  const hand = r => mv(new THREE.SphereGeometry(r, 8, 6), 0, -.3, 0), white = '#ffffff';
  const fore = G.merge([T(limb(.05, .038, .27), white), T(hand(.044), '#b98468')]), shin = [T(limb(.066, .045, .42), white)]; { const b = new THREE.BoxGeometry(.09, .08, .25, 1, 1, 2); shin.push(T(mv(b, 0, -.455, .055), '#4a3524'), T(mv(limb(.074, .062, .2), 0, -.22, 0), '#4d3826')); }
  const sword = [mv(new THREE.BoxGeometry(.045, .78, .011), 0, -.5, 0), mv(new THREE.BoxGeometry(.2, .025, .03), 0, -.1, 0), mv(new THREE.CylinderGeometry(.014, .014, .16, 6), 0, -.02, 0)]; sword.forEach((g, i) => T(g, i === 2 ? '#4a3020' : '#b9bdc4'));
  const bill = [T(new THREE.CylinderGeometry(.017, .019, 2.1, 7), '#7c5b38'), T(mv(new THREE.ConeGeometry(.035, .34, 4), 0, 1.2, 0), '#a9adb4'), T(mv(new THREE.BoxGeometry(.2, .16, .012), .07, 1.0, 0), '#a9adb4')];
  const bp = []; for (let i = 0; i <= 12; i++) { const s = i / 6 - 1; bp.push(new THREE.Vector3(0, s * .86, .14 * (1 - s * s))); } const bow = [T(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bp), 16, .014, 6), '#a87c4a'), T(new THREE.CylinderGeometry(.003, .003, 1.72, 4), '#d8ccb0')];
  const hs = new THREE.Shape(); hs.moveTo(-.25, .34); hs.quadraticCurveTo(0, .38, .25, .34); hs.quadraticCurveTo(.27, -.08, 0, -.42); hs.quadraticCurveTo(-.27, -.08, -.25, .34);
  const shield = new THREE.ExtrudeGeometry(hs, { depth: .025, bevelEnabled: false, curveSegments: 8 }), sc = T(shield, '#d2c8b2'), cr = [T(mv(new THREE.BoxGeometry(.09, .72, .01), 0, 0, .031), '#9b1f1b'), T(mv(new THREE.BoxGeometry(.49, .09, .01), 0, .1, .031), '#9b1f1b')];
  return kit = { torso, head: G.merge(face), helm: G.merge(helm), ua: G.merge([T(limb(.066, .05, .29), white), T(mv(new THREE.SphereGeometry(.082, 10, 8), 0, -.02, 0), white)]), fa: fore, th: T(limb(.08, .062, .45), white), sh: G.merge(shin), sword: G.merge(sword), bill: G.merge(bill), bow: G.merge(bow), shield: G.merge([sc, ...cr]) };
};

const e = new THREE.Euler(), tmp = new THREE.Matrix4(), M = {}; for (const k of LIMBS.concat('base')) M[k] = new THREE.Matrix4(); const gm = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
const joint = (out, par, x, y, z, rx = 0, ry = 0, rz = 0) => { e.set(rx, ry, rz, 'YXZ'); tmp.makeRotationFromEuler(e).setPosition(x, y, z); return out.multiplyMatrices(par, tmp); };

G.Army = class {
  constructor(scene, max, wales) {
    const K = build(), m = (o) => new THREE.MeshStandardMaterial({ roughness: .85, vertexColors: true, ...o }), steel = { roughness: .38, metalness: .8 };
    const cloth = m(), mats = { torso: new THREE.MeshStandardMaterial({ map: G.tabard(wales), roughness: .95 }), head: m({ roughness: .7 }), helm: new THREE.MeshStandardMaterial({ color: '#8e939b', ...steel }), sword: m(steel), bill: m({ roughness: .6, metalness: .3 }), bow: m(), shield: m() };
    this.list = []; this.mesh = {}; this.max = max; this.wales = wales;
    for (const k of LIMBS.concat(GEAR)) { const b = k.replace(/[LR]$/, ''), geo = K[b] || K[k], im = new THREE.InstancedMesh(geo, mats[k] || cloth, max); im.count = 0; im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (!mats[k]) for (let i = 0; i < max; i++) im.setColorAt(i, new THREE.Color()); scene.add(im); this.mesh[k] = im; }
  }
  add(s) { if (this.list.length >= this.max) return null; const R = Math.random; Object.assign(s, { ph: R() * 6, sc: .95 + R() * .1, t: 0, dead: false, yaw: s.yaw || 0, tilt: 0, act: 0, M: new THREE.Matrix4() }); const c = s.kind === 'knight' ? ['#9da2aa', '#9da2aa'] : [['#5b4632', '#4a4f38', '#6b5a42', '#5a3a30'][R() * 4 | 0], ['#3f3a34', '#5a4a36', '#4b4238'][R() * 3 | 0]]; s.c1 = new THREE.Color(c[0]); s.c2 = new THREE.Color(c[1]); this.list.push(s); return s; }
  clear() { this.list.length = 0; }
  // pose names: run, idle, climb, carry, aim, fight, dead, cheer
  draw(dt) {
    const g = this.mesh, n = { sword: 0, bill: 0, bow: 0, shield: 0 }; let i = 0;
    for (const s of this.list) {
      const p = s.pose || 'idle', v = s.v || 0; s.ph += dt * (p === 'climb' ? 5 : v * 2.5 + (v ? 0 : 1.4)); const a = Math.sin(s.ph), c = Math.cos(s.ph);
      let y = .93, lean = 0, tl = 0, tr = 0, sl = .04, sr = .04, al = .1, ar = .1, fl = -.25, fr = -.25, zl = .14, zr = -.14, hx = 0, tw = 0;
      if (v > .1) { const k = clamp(v / 3, .4, 1.1); tl = -a * .72 * k; tr = a * .72 * k; sl = Math.max(0, c) * 1.25 * k + .1; sr = Math.max(0, -c) * 1.25 * k + .1; y += Math.abs(a) * .05 - .04; lean = .16 * k; al = a * .7 * k; ar = -a * .7 * k; fl = fr = -.9; tw = a * .12; }
      if (p === 'carry') { ar = -2.7; fr = -.5; } else if (p === 'climb') { tl = -.7 - a * .5; tr = -.7 + a * .5; sl = 1 + a * .5; sr = 1 - a * .5; al = -2.4 + a * .45; ar = -2.4 - a * .45; fl = fr = -.4; lean = .2; }
      else if (p === 'aim') { const k = s.act; al = lerp(.1, -1.5, k); fl = lerp(-.25, -.03, k); ar = lerp(.1, -1.35, k); fr = lerp(-.3, -2.1, k); zr = lerp(-.14, -.55, k); tw = lerp(0, .55, k); al += (s.pitch || 0) * k; hx = (s.pitch || 0) * .5; }
      else if (p === 'fight') { const k = Math.sin(clamp(s.act, 0, 1) * Math.PI); ar = -1.2 - k * 1.7; fr = -1.1 + k * .8; al = -.9; fl = -1.2; tl = -.3; tr = .25; sl = .3; lean = .1 + k * .15; }
      else if (p === 'cheer') { ar = -2.8 + a * .25; fr = -.3; al = -.4; } else if (p === 'work') { al = ar = -.8 + a * .25; fl = fr = -.7; lean = .3; }
      else if (p === 'dead') { al = -2.2 + s.ph % 1; ar = -.6; zl = .7; zr = -.6; tl = -.4; sl = .7; tr = .15; }
      if (s.gear === 'bill' && p !== 'dead' && p !== 'climb' && p !== 'carry' && p !== 'fight') { ar = -.9; fr = -1.2; }
      if (s.kind === 'knight' && p === 'run') { al = -.95; fl = -1.3; }
      e.set(s.tilt, s.yaw, s.roll || 0, 'YXZ'); M.base.makeRotationFromEuler(e).setPosition(s.x, s.y, s.z); M.base.scale(one.setScalar(s.sc));
      joint(M.torso, M.base, 0, y, 0, lean, tw); joint(M.head, M.torso, 0, .58, 0, -lean * .8 + hx, -tw); M.helm.copy(M.head);
      joint(M.uaL, M.torso, .228, .455, 0, al, 0, zl); joint(M.uaR, M.torso, -.228, .455, 0, ar, 0, zr); joint(M.faL, M.uaL, 0, -.29, 0, fl); joint(M.faR, M.uaR, 0, -.29, 0, fr);
      joint(M.thL, M.base, .088, y, 0, tl, 0, .03); joint(M.thR, M.base, -.088, y, 0, tr, 0, -.03); joint(M.shL, M.thL, 0, -.45, 0, sl); joint(M.shR, M.thR, 0, -.45, 0, sr);
      for (const k of LIMBS) { g[k].setMatrixAt(i, M[k]); if (g[k].instanceColor) g[k].setColorAt(i, k[0] === 't' || k[0] === 's' ? s.c2 : s.c1); } s.M.copy(M.torso);
      if (s.gear === 'sword') g.sword.setMatrixAt(n.sword++, joint(gm, M.faR, 0, -.3, .02, p === 'climb' ? .4 : -1.5)); else if (s.gear === 'bill') g.bill.setMatrixAt(n.bill++, joint(gm, M.faR, 0, -.3, .03, p === 'climb' ? 0 : p === 'dead' ? 1.4 : 2.0)); else if (s.gear === 'bow') g.bow.setMatrixAt(n.bow++, joint(gm, M.faL, 0, -.32, .0, p === 'aim' ? 1.53 : .9, 0, 0));
      if (s.shield) g.shield.setMatrixAt(n.shield++, joint(gm, M.faL, .05, -.15, .07, -1.0 + .8, .4, 0)); i++;
    }
    for (const k of LIMBS) { g[k].count = i; g[k].instanceMatrix.needsUpdate = true; if (g[k].instanceColor) g[k].instanceColor.needsUpdate = true; }
    for (const k of GEAR) { g[k].count = n[k]; g[k].instanceMatrix.needsUpdate = true; }
  }
};
}
