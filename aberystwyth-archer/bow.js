// First-person longbow, hands and arrows, plus the wicker arrow basket.
{
const G = window.G, { lerp, smooth, clamp } = G;
const V = (x, y, z) => new THREE.Vector3(x, y, z), Z = V(0, 0, 1), Y = V(0, 1, 0);

// One arrow, tip toward +z, nock at z = 0. `thick` fattens it for viewing at range.
G.arrowGeo = (thick = 1, len = .78, band = '#2f6b45', fl = '#cfcabd') => {
  const g = [], put = (geo, c) => g.push(G.tint(geo, c));
  const sh = new THREE.CylinderGeometry(.0044 * thick, .0048 * thick, len, 8); sh.rotateX(Math.PI / 2); sh.translate(0, 0, len / 2); put(sh, '#c99f6e');
  const hd = new THREE.CylinderGeometry(.0006, .0062 * thick, .075, 6); hd.rotateX(Math.PI / 2); hd.translate(0, 0, len + .035); put(hd, '#5a5d62');
  const so = new THREE.CylinderGeometry(.0058 * thick, .0054 * thick, .03, 8); so.rotateX(Math.PI / 2); so.translate(0, 0, len - .012); put(so, '#6b6e73');
  for (const [z, l] of [[.215, .022], [.034, .01]]) { const b = new THREE.CylinderGeometry(.0054 * thick, .0054 * thick, l, 8); b.rotateX(Math.PI / 2); b.translate(0, 0, z); put(b, band); }
  for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) { // barred goose-feather vanes, built in stripes
    const z0 = .042 + i * .018, z1 = z0 + .0182, h = z => .0225 * Math.sin(Math.pow(clamp((z - .04) / .166, 0, 1), .62) * Math.PI * .97 + .03) * thick, w = new THREE.BufferGeometry();
    w.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, .004, z0, 0, .004, z1, 0, .004 + h(z1), z1 - .008, 0, .004, z0, 0, .004 + h(z1), z1 - .008, 0, .004 + h(z0), z0 - .008]), 3)); w.computeVertexNormals(); w.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(12), 2)); w.rotateZ(k * 2.094 + .4); put(w, i % 2 ? fl : '#8d8b88'); }
  return G.merge(g);
};

G.basket = () => {
  const o = new THREE.Group(), wick = new THREE.MeshStandardMaterial({ color: '#b08a55', roughness: .85 }), wick2 = new THREE.MeshStandardMaterial({ color: '#8c6a3e', roughness: .9 }), H = .56, rad = y => .17 + .07 * Math.sin(y / H * 1.9), a = [], b = [];
  const strand = (y, ph, out) => { const p = []; for (let i = 0; i < 72; i++) { const t = i / 72 * Math.PI * 2, r = rad(y) + Math.sin(t * 12 + ph) * .011; p.push(V(Math.cos(t) * r, y, Math.sin(t) * r)); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 96, .0085, 5, true); out.push(g); };
  for (let i = 0; i < 24; i++) strand(.02 + i * .0215, i % 2 ? Math.PI : 0, i % 5 === 4 ? b : a);
  for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2 + .13, p = []; for (let k = 0; k <= 5; k++) { const y = k / 5 * H; p.push(V(Math.cos(t) * rad(y), y, Math.sin(t) * rad(y))); } b.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 8, .0075, 5)); }
  { const p = []; for (let i = 0; i < 60; i++) { const t = i / 60 * Math.PI * 2; p.push(V(Math.cos(t) * (rad(H) + .008), H + .018 + Math.sin(t * 10) * .016, Math.sin(t) * (rad(H) + .008))); } a.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 120, .017, 7, true)); }
  const inside = new THREE.Mesh(new THREE.CylinderGeometry(.2, .16, H, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#2a1d10', side: THREE.BackSide, roughness: 1 })); inside.position.y = H / 2;
  const m1 = new THREE.Mesh(G.merge(a), wick), m2 = new THREE.Mesh(G.merge(b), wick2); m1.castShadow = m2.castShadow = m1.receiveShadow = m2.receiveShadow = true; o.add(m1, m2, inside);
  const R = G.rng(9), bands = ['#a8322a', '#2f4f8c', '#a8322a', '#2f6b45'], mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), gs = [];
  for (let i = 0; i < 26; i++) { const g = G.arrowGeo(1.7, .86, bands[i % 4], i % 3 ? '#ddd8cc' : '#b9b9bd'), t = R() * 6.28, r = Math.sqrt(R()) * .13; g.rotateX(Math.PI / 2 + (R() - .5) * .2); g.rotateY(R() * 6); g.rotateZ((R() - .5) * .2); g.translate(Math.cos(t) * r, .99 + R() * .07, Math.sin(t) * r); gs.push(g); }
  const ar = new THREE.Mesh(G.merge(gs), mat); ar.castShadow = true; o.add(ar); return o;
};

G.buildBow = (aspect, env) => {
  const B = {}, scene = B.scene = new THREE.Scene(), cam = B.cam = new THREE.PerspectiveCamera(56, aspect, .01, 10); scene.environment = env;
  const key = B.key = new THREE.DirectionalLight('#ffe6c4', 2.4), fill = B.fill = new THREE.HemisphereLight('#a9b8c8', '#5b4a38', 1.5); key.position.set(-2.4, 2.6, .7); scene.add(key, fill);
  const wood = new THREE.MeshStandardMaterial({ ...G.texWood(512, 1, [205, 160, 108]), roughness: .5 }), skin = new THREE.MeshStandardMaterial({ ...G.texSkin(512), roughness: .62 }), leather = new THREE.MeshStandardMaterial({ ...G.texCloth(256, [98, 62, 38]), roughness: .7 }), linen = new THREE.MeshStandardMaterial({ ...G.texCloth(256, [226, 218, 198]), roughness: 1, side: THREE.DoubleSide }), twine = new THREE.MeshStandardMaterial({ color: '#dccfae', roughness: .8 }), wrap = new THREE.MeshStandardMaterial({ color: '#5b3823', roughness: .8 });
  const rig = B.rig = new THREE.Group(); scene.add(rig);

  // stave: a tube rebuilt as the bow bends
  const RN = 44, SN = 12, sg = new THREE.BufferGeometry(), pos = new Float32Array((RN + 1) * (SN + 1) * 3), uv = new Float32Array((RN + 1) * (SN + 1) * 2), idx = [];
  for (let i = 0; i <= RN; i++) for (let j = 0; j <= SN; j++) { const k = i * (SN + 1) + j; uv[k * 2] = j / SN; uv[k * 2 + 1] = i / RN * 3; if (i < RN && j < SN) idx.push(k, k + SN + 1, k + 1, k + 1, k + SN + 1, k + SN + 2); }
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); sg.setIndex(idx); const stave = new THREE.Mesh(sg, wood); stave.frustumCulled = false; rig.add(stave);
  const tips = [V(), V()], bend = d => {
    const L = .92 - .1 * d, curve = .15 + .25 * d;
    for (let i = 0; i <= RN; i++) { const s = i / RN * 2 - 1, a = Math.abs(s), y = s * L, z = curve * Math.pow(a, 2.1), dz = curve * 2.1 * Math.pow(a, 1.1) * Math.sign(s) / L, n = Math.hypot(1, dz), r = lerp(.0172, .0066, Math.pow(a, 1.25));
      for (let j = 0; j <= SN; j++) { const t = j / SN * Math.PI * 2, cx = Math.cos(t) * r, cz = Math.sin(t) * r * (Math.sin(t) > 0 ? 1.12 : .8), k = (i * (SN + 1) + j) * 3; pos[k] = cx; pos[k + 1] = y - cz * dz / n; pos[k + 2] = z + cz / n; } }
    sg.attributes.position.needsUpdate = true; sg.computeVertexNormals(); tips[0].set(0, -L * .985, curve * .97); tips[1].set(0, L * .985, curve * .97);
  };
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(.0205, .0205, .12, 16), wrap); grip.position.z = .002; rig.add(grip);
  for (let i = 0; i < 9; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.0208, .0016, 5, 20), wrap); t.rotation.x = Math.PI / 2; t.position.y = -.056 + i * .014; rig.add(t); }
  for (const s of [0, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(.0085, .05, 8), new THREE.MeshStandardMaterial({ color: '#d9cfb8', roughness: .4 })); h.name = 'horn'; rig.add(h); tips[s].horn = h; if (!s) h.rotation.x = Math.PI; }
  const str = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.0019, .0019, 1, 6), twine); rig.add(m); return m; }), dir = V();
  const between = (m, a, b) => { dir.subVectors(b, a); m.scale.y = dir.length(); m.position.addVectors(a, b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(Y, dir.normalize()); };

  // --- hands
  const tube = (pts, r, mat, par, seg = 18) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), g = new THREE.TubeGeometry(c, seg, r, 10), p = g.attributes.position, n = seg + 1; // pinch the tube slightly between the knuckles
    for (let i = 0; i < n; i++) { const t = i / seg, o = c.getPointAt(t), k = 1 + .09 * Math.cos(t * 6.28 * 2.4) - .16 * smooth(.8, 1, t); for (let j = 0; j < 11; j++) { const q = i * 11 + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * k, o.y + (p.getY(q) - o.y) * k, o.z + (p.getZ(q) - o.z) * k); } } g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); par.add(m);
    for (const e of [0, 1]) { const s = new THREE.Mesh(new THREE.SphereGeometry(r * (e ? .9 : 1.04), 12, 9), mat); s.position.copy(c.getPointAt(e)); par.add(s); } return c; };
  const nail = new THREE.MeshStandardMaterial({ color: '#d9ab93', roughness: .35 });
  const arm = (par, a, b, r0) => { // forearm from wrist a toward b, with linen cuff and laced leather bracer
    const g = new THREE.Group(), d = b.clone().sub(a), L = d.length(); g.position.copy(a); g.quaternion.setFromUnitVectors(Y, d.normalize()); par.add(g);
    const lathe = (pts, mat, sx = 1.18) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 28), mat); m.scale.z = 1 / sx; g.add(m); return m; };
    lathe([[r0 * .98, -.035], [r0 * .94, .0], [r0, .04], [r0 * 1.05, .07]], skin);
    const cuff = lathe([[r0 * 1.04, .012], [r0 * 1.32, .016], [r0 * 1.46, .035], [r0 * 1.4, .06], [r0 * 1.3, .085], [r0 * 1.2, .1]], linen), p = cuff.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const t = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .055 * Math.sin(t * 11) + .03 * Math.sin(t * 5 + 1); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } cuff.geometry.computeVertexNormals();
    lathe([[r0 * 1.2, .088], [r0 * 1.31, .086], [r0 * 1.33, .095], [r0 * 1.36, .16], [r0 * 1.5, .25], [r0 * 1.56, .3], [r0 * 1.6, .302]], leather); lathe([[r0 * 1.62, .29], [r0 * 1.85, .31], [r0 * 2.1, .4], [r0 * 2.3, L]], linen);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const y = .115 + i * .029, r = r0 * (1.345 + i * .034) + .0006, m = new THREE.Mesh(new THREE.CylinderGeometry(.0013, .0013, .02, 5), wrap), n = V(-.25, 1, .1).applyQuaternion(g.quaternion.clone().invert()); n.y = 0; n.normalize(); m.position.set(n.x * r, y, n.z * r / 1.18); m.quaternion.setFromUnitVectors(Y, V(n.z, s * 1.1, -n.x).normalize()); g.add(m); }
  };
  const L = new THREE.Group(); rig.add(L);
  { // left hand: palm behind the grip, fingers wrapping round the front of the stave
    const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), skin); palm.scale.set(.027, .047, .034); palm.position.set(-.019, -.002, .032); palm.rotation.z = .1; L.add(palm);
    const back = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), skin); back.scale.set(.017, .042, .036); back.position.set(-.034, 0, .012); back.rotation.y = -.25; L.add(back);
    for (let i = 0; i < 4; i++) { const y = .031 - i * .0205, r = .0305, k = [1, 1.04, 1, .86][i], pts = []; for (let a = 0; a <= 6; a++) { const t = Math.PI * (1.02 + a / 6 * .98 * k); pts.push([Math.cos(t) * r * (a === 0 ? 1.18 : 1) - (a ? 0 : .003), y - a * .0012, Math.sin(t) * r + (a === 0 ? .012 : 0)]); } tube(pts, [.0098, .0102, .0098, .0084][i], skin, L); }
    tube([[-.012, .022, .052], [.008, .034, .044], [.024, .036, .026], [.029, .037, .006]], .0112, skin, L);
    const n = new THREE.Mesh(new THREE.SphereGeometry(.0074, 10, 8), nail); n.scale.set(.45, .8, 1.15); n.position.set(.0375, .0385, .009); L.add(n);
    arm(L, V(-.03, -.016, .068), V(-.15, -.16, .52), .0275);
  }
  const Rh = B.right = new THREE.Group(); rig.add(Rh);
  { // right hand: three fingers hooked on the string, built with the string at the origin
    const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), skin); palm.scale.set(.021, .044, .044); palm.position.set(.024, -.008, .056); palm.rotation.y = .3; Rh.add(palm);
    [.0205, -.0165, -.036, -.054].forEach((y, i) => { const c = i === 3; tube([[.03, y * .8 - .004, .03], [.026, y, .004], [.012, y, -.0125], [-.004, y, -.0115], c ? [-.004, y, .012] : [-.0105, y, .002]], [.0092, .0098, .0092, .008][i], skin, Rh); });
    tube([[.012, .016, .07], [-.006, .016, .05], [-.012, .004, .032], [-.01, -.008, .02]], .0106, skin, Rh);
    arm(Rh, V(.032, -.012, .1), V(.2, -.13, .5), .0275);
  }
  const arrow = B.arrow = new THREE.Mesh(G.arrowGeo(1, .8), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .05, side: THREE.DoubleSide })); arrow.rotation.y = Math.PI; rig.add(arrow);
  B.bend = -1; const nock = V(), offs = V(.24, -.5, .3);

  // draw 0..1, load 0..1 (1 = arrow nocked), rest 0..1 (1 = lowered pose), t seconds, sway {x,y}
  B.update = (draw, load, rest, t, sway, twang) => {
    const e = draw * draw * (3 - 2 * draw), pull = lerp(.15, .56, draw) + twang * Math.sin(t * 95) * .02;
    if (Math.abs(B.bend - draw) > .001 || twang) { bend(draw); B.bend = draw; }
    nock.set(.0, .012, pull); between(str[0], tips[0], nock); between(str[1], nock, tips[1]); for (const p of tips) p.horn.position.copy(p);
    const k = smooth(.12, .85, load); arrow.visible = load > .12; arrow.position.set(lerp(.1, -.004, k), lerp(-.3, .012, k), lerp(.5, pull, k)); arrow.rotation.set(lerp(-.6, 0, k), Math.PI + lerp(.3, -.052 * lerp(1, .4, draw), k), 0);
    const h = load >= 1 ? 1 : k; Rh.position.set(nock.x + offs.x * (1 - h), nock.y + offs.y * (1 - h), pull + offs.z * (1 - h)); Rh.rotation.x = (1 - h) * .7;
    const bob = Math.sin(t * 1.5) * .004; // at rest the bow lies across the view, as in the reference clip
    rig.position.set(lerp(lerp(.035, .135, e), -.07, rest) + sway.x, lerp(lerp(-.135, -.165, e), -.17, rest) + bob + sway.y, lerp(lerp(-.62, -.66, e), -.6, rest));
    rig.rotation.set(lerp(lerp(.1, .012, e), .5, rest), lerp(lerp(.1, .035, e), .16, rest), lerp(lerp(-.62, -.3, e), -1.12, rest));
  };
  return B;
};
}
