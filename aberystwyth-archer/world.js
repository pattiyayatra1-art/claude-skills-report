// The castle, the land in front of it, the sky and the time of day.
{
const G = window.G, { lerp, smooth, clamp, noise, fbm } = G;
// Enemy land is toward -z. The player's wall runs along x with its outer face at z = 0.
G.WALK = 9; G.SILL = 9.7; G.TOP = 11.2; G.HALF = 15.6; G.PERIOD = 2.6; G.MER = .76; G.PAR = .7;

G.ground = (x, z) => {
  let y = (fbm(x * .035 + 70, z * .035 + 70, 4096, 3) - .5) * 2.2 * smooth(-14, -34, z);
  const far = -z;
  y += smooth(20, 170, far) * 4.5 + smooth(165, 300, far) * (26 + 34 * fbm(x * .012 + 30, 9, 4096, 3));
  y -= 3.4 * smooth(6.2, 2.6, Math.abs(z + 11)) * smooth(75, 60, Math.abs(x));
  if (z > -4) y = lerp(y, 0, smooth(-4.5, -3, z));
  y -= smooth(62, 78, z + Math.abs(x) * .12) * 14;
  y -= smooth(95, 150, Math.abs(x) + z * .5) * 14 * smooth(-190, -120, z);
  return y;
};

const worldUV = (g, s) => { if (s === 3) s = 2.3; // box-projected UVs in metres
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); const [a, b] = ay > ax && ay > az ? [p.getX(i), p.getZ(i)] : ax > az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)]; uv[i * 2] = a / s; uv[i * 2 + 1] = b / s; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
};
G.box = (w, h, d, x, y, z, s = 3) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return s ? worldUV(g, s) : g; };
const cyl = (r, r2, h, x, y, z, s = 3, seg = 40, open = false) => { if (s === 3) s = 2.3; const g = new THREE.CylinderGeometry(r2, r, h, seg, 1, open), u = g.attributes.uv, C = Math.round(2 * Math.PI * r / s) || 1; for (let i = 0; i < u.count; i++) { const cap = Math.abs(g.attributes.normal.getY(i)) > .9; if (cap) u.setXY(i, g.attributes.position.getX(i) / s, g.attributes.position.getZ(i) / s); else u.setXY(i, u.getX(i) * C, (u.getY(i) * h + y - h / 2) / s); } g.translate(x, y, z); return g; };
G.merge = list => { // merge geometries that carry position/normal/uv and maybe colour
  list = list.map(g => g.index ? g.toNonIndexed() : g); let n = 0; for (const g of list) n += g.attributes.position.count;
  const out = new THREE.BufferGeometry(), names = ['position', 'normal', 'uv'].concat(list[0].attributes.color ? ['color'] : []);
  for (const k of names) { const sz = k === 'uv' ? 2 : 3, a = new Float32Array(n * sz); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, sz)); }
  return out;
};
G.tint = (g, c) => { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const ringCren = (r, y, x, z, h = 1.3, n = 14) => { const a = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, g = new THREE.BoxGeometry(2 * Math.PI * r / n * .58, h, .6); worldUV(g, 3); g.rotateY(-t + Math.PI / 2); g.translate(x + Math.cos(t) * (r - .3), y + h / 2, z + Math.sin(t) * (r - .3)); a.push(g); } return a; };

// Hour presets, one per wave.
G.HOURS = [
  { top: '#6b7d8c', hor: '#c9c2b0', sun: '#ffe0b4', si: 3.1, pos: [-70, 42, -46], amb: 1.05, fog: .0052, cloud: .55, fire: .4 },
  { top: '#566470', hor: '#a7aaa6', sun: '#fff0dc', si: 2.1, pos: [-60, 60, -30], amb: 1.25, fog: .0062, cloud: .85, fire: .4 },
  { top: '#64809c', hor: '#d0bd98', sun: '#ffd596', si: 3.5, pos: [-80, 42, 6], amb: 1.0, fog: .0044, cloud: .5, fire: .4 },
  { top: '#56658a', hor: '#dda468', sun: '#ffac5e', si: 3.7, pos: [-84, 27, 14], amb: .85, fog: .0048, cloud: .5, fire: .7 },
  { top: '#33385a', hor: '#c96a42', sun: '#ff7c3e', si: 3.1, pos: [-88, 15, 12], amb: .66, fog: .0052, cloud: .6, fire: 1 },
  { top: '#0c1424', hor: '#2c3850', sun: '#9db7ea', si: 1.5, pos: [-46, 58, -46], amb: .5, fog: .0056, cloud: .6, fire: 1.5 }
];

G.buildWorld = async (scene, hi, step) => {
  const W = { merlons: [], flags: [], fires: [], time: 0 }, R = G.rng(77);
  await step('ก่อกำแพงหินชนวน', .12);
  const T = hi ? 1024 : 512, stone = G.texStone(T); await step('ปูทางเดินบนกำแพง', .3);
  const flag = G.texFlag(512), plank = G.texWood(512, 4, [150, 112, 74]), dark = G.texWood(256, 5, [96, 74, 54]); await step('ไถทุ่งหน้าปราสาท', .42);
  const soil = G.texGround(hi ? 1024 : 512), cloth = G.texCloth(256, [214, 204, 180]);
  const M = W.mat = {
    stone: new THREE.MeshStandardMaterial({ ...stone, roughness: .92, normalScale: new THREE.Vector2(.95, .95) }),
    flag: new THREE.MeshStandardMaterial({ ...flag, roughness: .8, normalScale: new THREE.Vector2(1.1, 1.1) }),
    wood: new THREE.MeshStandardMaterial({ ...plank, roughness: .85 }), dark: new THREE.MeshStandardMaterial({ ...dark, roughness: .95 }),
    iron: new THREE.MeshStandardMaterial({ color: '#3d4046', roughness: .5, metalness: .85 }), bronze: new THREE.MeshStandardMaterial({ color: '#7d5b2c', roughness: .42, metalness: .85 }),
    cloth: new THREE.MeshStandardMaterial({ ...cloth, roughness: 1, side: THREE.DoubleSide }), straw: new THREE.MeshStandardMaterial({ map: dark.map, color: '#d8bd84', roughness: 1 }),
    black: new THREE.MeshBasicMaterial({ color: '#0b0a09' })
  };
  // Large stains and damp near the ground, so the tiling never shows from a distance.
  M.stone.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <project_vertex>', '#include <project_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 wp;float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float nn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
float a1=nn(wp*vec3(.32,.2,.32)),a2=nn(wp*vec3(1.1,.13,1.1)+9.),a3=nn(wp*.09+4.);diffuseColor.rgb*=.62+.5*a1+.22*a3;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.5,.52,.44),smoothstep(.52,.8,a2)*.75);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.6,.7,.42),smoothstep(5.,-1.5,wp.y+a1*3.)*.75);`);
  };
  const add = (geo, mat, cast = true, recv = true) => { const m = new THREE.Mesh(Array.isArray(geo) ? G.merge(geo) : geo, mat); m.castShadow = cast; m.receiveShadow = recv; scene.add(m); return m; };
  const box = G.box, WK = G.WALK;

  // --- curtain wall the player stands on
  const wall = [box(36, 13, 4.2, 0, WK - 6.5, 2.1), box(36, G.SILL - WK, G.PAR, 0, (WK + G.SILL) / 2, G.PAR / 2), box(36, .35, .5, 0, WK - .4, -.12)];
  const batter = new THREE.BoxGeometry(36, 4, 1.2); { const p = batter.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setZ(i, Math.max(p.getZ(i), .55)); batter.translate(0, .2, -.55); batter.computeVertexNormals(); worldUV(batter, 3); } wall.push(batter);
  // two D-shaped gate towers and the gate to the right, a corner tower to the left
  const tower = (x, z, r, h, n) => { wall.push(cyl(r + .5, r, 4, x, -.6, z), cyl(r, r, h, x, h / 2, z), cyl(r + .22, r + .22, .4, x, h - .5, z)); wall.push(...ringCren(r, h, x, z, 1.35, n)); };
  tower(-22, 2.4, 5.6, 14, 14); tower(22, 2.4, 5.6, 14, 14); tower(38, 2.4, 5.6, 14, 14);
  wall.push(box(8, 15.5, 6, 30, 5.2, 4)); for (let i = 0; i < 3; i++) wall.push(box(1.5, 1.2, .7, 27.5 + i * 2.5, 13.5, 1.3));
  // curtains falling back toward the sea, the diamond plan of the outer ward
  for (const s of [-1, 1]) { const x0 = s < 0 ? -26 : 42, L = 46, g = [box(L, 13, 3, L / 2, 3, 0), ...Array.from({ length: 17 }, (_, i) => box(1.5, 1.2, .7, 1.6 + i * 2.6, 10, -1.1))]; const m = G.merge(g); m.applyMatrix4(new THREE.Matrix4().makeRotationY(s < 0 ? -Math.PI + .95 : -.95)); m.translate(x0, 0, 5); wall.push(m); }
  tower(-55, 44, 5, 13, 12); tower(70, 44, 5, 13, 12);
  // inner ward: higher curtain and the great gatehouse
  wall.push(box(62, 18, 3, 4, 7, 22)); for (let i = 0; i < 23; i++) wall.push(box(1.6, 1.3, .7, -26 + i * 2.7, 16.6, 20.9));
  tower(-4, 20, 5.4, 21, 14); tower(12, 20, 5.4, 21, 14); wall.push(box(12, 23, 8, 4, 8, 23)); tower(-28, 22, 5, 18, 12); tower(36, 22, 5, 18, 12);
  add(wall, M.stone);
  await step('ก่อใบเสมา', .5);
  const walk = add(box(36, .06, 3.4, 0, WK + .02, 2.45, 2.6), M.flag, false); walk.receiveShadow = true;
  // merlons are separate so cannon can knock them down
  for (let i = -6; i <= 6; i++) { const x = i * G.PERIOD, h = G.TOP - G.SILL, g = [box(G.MER * 2, h, G.PAR, x, G.SILL + h / 2, G.PAR / 2), box(G.MER * 2 + .16, .14, G.PAR + .16, x, G.TOP + .05, G.PAR / 2)]; const m = add(g, M.stone); W.merlons.push({ x, mesh: m, alive: true }); }
  // openings: tower doors, arrow slits, gate
  const holes = [box(.1, 2, 1, -16.75, WK + 1, 2.4, 0), box(.1, 2, 1, 16.75, WK + 1, 2.4, 0), box(3.4, 4.4, .3, 30, 2, .9, 0)];
  for (const x of [-22, 22, 38]) for (const [a, y] of [[-.5, 5], [.45, 5], [0, 10.5]]) { const g = new THREE.BoxGeometry(.16, 1.5, .1); g.rotateY(-a); g.translate(x + Math.sin(a) * 5.6, y, 2.4 - Math.cos(a) * 5.6); holes.push(g); }
  for (const x of [-4, 12]) for (const y of [7, 13]) holes.push(box(.2, 1.7, .1, x, y, 14.6, 0));
  add(holes, M.black, false, false);
  const gate = [box(3.2, 4.2, .2, 30, 1.9, .72, 2)]; add(gate, M.dark);

  // things on the wall-walk
  const wood = [box(.12, 1, .12, -13, WK + .5, 4, 1)]; for (let x = -15; x <= 15; x += 3) wood.push(box(.11, 1.05, .11, x, WK + .5, 4.02, 1)); wood.push(box(32, .1, .09, 0, WK + 1, 4.02, 1), box(32, .09, .07, 0, WK + .55, 4.02, 1));
  for (const [x, z, s, r] of [[-11.8, 3.3, .8, .2], [-11.5, 3.35, .5, .5], [11.2, 3.35, .75, -.15], [2.6, 3.45, .6, .1]]) { const g = new THREE.BoxGeometry(s, s * .8, s * .8); worldUV(g, 1); g.rotateY(r); g.translate(x, WK + (s === .5 ? 1.05 - .16 : s * .4), z); wood.push(g); }
  add(wood, M.wood);
  for (const [x, z] of [[10.1, 3.4], [-2.6, 3.45]]) { const pts = [[0, 0], [.27, 0], [.31, .2], [.33, .42], [.31, .65], [.27, .85], [.24, .85], [.24, .8], [0, .8]].map(p => new THREE.Vector2(...p)), b = add(new THREE.LatheGeometry(pts, 20), M.wood); b.position.set(x, WK, z); for (const y of [.14, .7]) { const h = add(new THREE.TorusGeometry(.305, .014, 6, 24), M.iron); h.rotation.x = Math.PI / 2; h.position.set(x, WK + y, z); } }
  // wicker arrow baskets, set against the parapet as in the reference clip
  W.baskets = [-7.8, 7.8].map(x => { const g = G.basket(); g.position.set(x, WK + .04, 1.06); scene.add(g); return { x, z: 1.06, group: g }; });
  // torches
  W.torches = [-13.1, 0, 13.1].map((x, i) => { const g = G.box(.06, .8, .06, 0, 0, 0, 1), m = add(g, M.dark); m.position.set(x, WK + 1.5, .86); m.rotation.x = .3; const y = WK + 1.98, L = i === 1 ? null : new THREE.PointLight('#ff9340', 0, 11, 1.8); if (L) { L.position.set(x, y + .2, 1.4); scene.add(L); } W.fires.push({ x, y, z: 1, s: .34, torch: true }); return L; });

  await step('กางเต็นท์ทัพอังกฤษ', .62);
  // --- land
  const seg = hi ? [170, 210] : [100, 130], land = new THREE.PlaneGeometry(440, 520, ...seg); land.rotateX(-Math.PI / 2); land.translate(0, 0, -90);
  { const p = land.attributes.position, c = new Float32Array(p.count * 3), uv = land.attributes.uv, A = new THREE.Color('#5f5a33'), B = new THREE.Color('#5a4734'), C = new THREE.Color('#77683f'), D = new THREE.Color('#46503a'), k = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, G.ground(x, z)); uv.setXY(i, x / 7, z / 7); const n = fbm(x * .05 + 50, z * .05 + 50, 4096, 4), trod = Math.max(smooth(-24, -14, z), smooth(.5, .66, fbm(x * .03 + 20, z * .014 + 90, 4096, 3)) * smooth(-150, -60, z)); k.copy(A).lerp(C, smooth(.4, .65, n)).lerp(D, smooth(-140, -220, z)).lerp(B, clamp(trod * .9, 0, 1)); k.multiplyScalar(.75 + n * .6); c.set([k.r, k.g, k.b], i * 3); }
    land.setAttribute('color', new THREE.BufferAttribute(c, 3)); land.computeVertexNormals(); }
  add(land, new THREE.MeshStandardMaterial({ ...soil, vertexColors: true, roughness: 1, normalScale: new THREE.Vector2(1.2, 1.2) }), false);
  const ward = add(G.box(90, .2, 60, 4, .3, 34, 7), new THREE.MeshStandardMaterial({ map: soil.map, color: '#6b5b45', roughness: 1 }), false);
  const sea = add(new THREE.PlaneGeometry(2400, 2400, 1, 1), new THREE.MeshStandardMaterial({ color: '#3d5058', roughness: .28, metalness: .1, normalMap: soil.normalMap }), false, false); sea.rotation.x = -Math.PI / 2; sea.position.y = -7; { const u = sea.geometry.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * 160, u.getY(i) * 160); } W.sea = sea;

  // grass
  const blade = []; for (let i = 0; i < 6; i++) { const g = new THREE.BufferGeometry(), a = R() * 6.28, r = R() * .16, h = .1 + R() * .26, w = .014, cx = Math.cos(a) * r, cz = Math.sin(a) * r, l = (R() - .5) * .3; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([cx - w, 0, cz, cx + w, 0, cz, cx + l, h, cz + l * .6]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2)); blade.push(g); }
  const N = hi ? 13000 : 4000, grass = new THREE.InstancedMesh(G.merge(blade), new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }), N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), c3 = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < N; i++) { let z, x, tries = 0; do { z = -17 - Math.pow(R(), 1.4) * 90; x = (R() - .5) * (60 - z); } while (fbm(x * .16 + 9, z * .16 + 300, 4096, 3) < .52 && ++tries < 6); const s = .6 + R() * R() * 2; m4.compose(v.set(x, G.ground(x, z) - .03, z), q.setFromAxisAngle(UP, R() * 6.28), sc.set(s * 1.3, s, s * 1.3)); grass.setMatrixAt(i, m4); grass.setColorAt(i, c3.setHSL(.13 + R() * .06, .34, .1 + R() * .1)); } grass.receiveShadow = true; scene.add(grass);

  // the town outside the gate, partly burning
  const houses = [], roofs = [];
  for (let i = 0; i < 20; i++) { const left = i < 13, x = left ? -44 - R() * 62 : 62 + R() * 40, z = -42 - R() * 66, w = 5 + R() * 3, d = 6 + R() * 4, h = 2.6 + R(), y = G.ground(x, z), a = (R() - .5) * 1.2; const b = new THREE.BoxGeometry(w, h + 2, d); worldUV(b, 3); b.translate(0, h / 2 - 1, 0); const s = new THREE.Shape([new THREE.Vector2(-w / 2 - .4, 0), new THREE.Vector2(w / 2 + .4, 0), new THREE.Vector2(0, w * .62)]), r = new THREE.ExtrudeGeometry(s, { depth: d + .6, bevelEnabled: false }); r.translate(0, h, -d / 2 - .3); for (const g of [b, r]) { g.rotateY(a); g.translate(x, y, z); } worldUV(r, 2.4); houses.push(b); roofs.push(r); if (left && i % 3 === 0) W.fires.push({ x, y: y + h + 1.6, z, s: 2.6, smoke: true }); }
  add(houses, new THREE.MeshStandardMaterial({ map: soil.map, color: '#a08d70', roughness: 1 })); add(roofs, M.straw);
  // English camp
  const tents = [], poles = [];
  for (let i = 0; i < 26; i++) { const x = -75 + i * 6 + (R() - .5) * 5, z = -118 - R() * 38, r = 2 + R() * 1.3, y = G.ground(x, z), g = cyl(r, r * .92, 1.5, x, y + .7, z, 2, 14, true), c = new THREE.ConeGeometry(r * 1.12, 2.4 + R(), 14, 1, true); c.translate(x, y + 2.6, z); tents.push(g, c); }
  add(tents, M.cloth);
  // sharpened stakes and trees
  for (let i = 0; i < 46; i++) { const x = -48 + i * 2.1 + R(), z = -28 - Math.sin(i * .7) * 2 - R() * 2; if (Math.abs((x + 100) % 13 - 6) < 3.2) continue; const g = new THREE.CylinderGeometry(.02, .08, 1.9, 6); g.rotateX(-.75); g.translate(x, G.ground(x, z) + .55, z); poles.push(g); } add(poles, M.dark);
  const trunk = [], leaf = []; for (let i = 0; i < 80; i++) { const x = (R() - .5) * 330, z = -150 - R() * 110, y = G.ground(x, z), h = 3 + R() * 3.4, t = new THREE.CylinderGeometry(.12, .3, h, 5); t.translate(x, y + h / 2, z); trunk.push(t); for (let k = 0; k < 6; k++) { const l = new THREE.IcosahedronGeometry(1.2 + R() * 1.6, 1); l.scale(1, .85, 1); l.translate(x + (R() - .5) * 4, y + h - .8 + R() * 3.4, z + (R() - .5) * 2.6); leaf.push(l); } } add(trunk, M.dark, false); add(leaf, new THREE.MeshStandardMaterial({ color: '#46462a', roughness: 1 }), false);

  // banners
  const fw = G.flagWales(), fe = G.flagEngland(), banner = (x, y, z, w, h, tex, pole) => { const g = new THREE.PlaneGeometry(w, h, 14, 6); g.translate(w / 2, 0, 0); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: .95 })); m.position.set(x, y, z); m.rotation.y = -.35; m.castShadow = true; scene.add(m); const p = add(new THREE.CylinderGeometry(.05, .07, pole, 7), M.dark); p.position.set(x, y + h / 2 + .2 - pole / 2, z); W.flags.push({ g, base: g.attributes.position.array.slice(), w, ph: x }); return m; };
  banner(-22, 20, 2.4, 4.4, 3.2, fw, 7.5); banner(22, 20, 2.4, 4.4, 3.2, fw, 7.5); banner(4, 27.5, 20, 6, 4.4, fw, 9);
  for (let i = 0; i < 9; i++) { const x = -56 + i * 14, z = -112 - (i % 3) * 9; banner(x, G.ground(x, z) + 6.6, z, 2.8, 2, fe, 8); }

  // --- sky
  await step('แต่งท้องฟ้า', .72);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, dir: { value: new THREE.Vector3(0, 1, 0) }, t: { value: 0 }, cov: { value: .5 } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,hor,sun,dir;uniform float t,cov;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float e=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.55,e),.62));float s=max(dot(v,normalize(dir)),0.);
    c+=sun*(pow(s,6.)*.16+pow(s,60.)*.28+pow(s,1400.)*5.);
    vec2 p=v.xz/(e+.14)*1.1+vec2(t*.006,t*.003);float a=fb(p),b=fb(p+dir.xz*.12);float k=smoothstep(1.-cov-.22,1.-cov+.3,a)*smoothstep(.0,.2,e);
    vec3 cl=mix(mix(top,hor,.35)*.62,hor*1.06+sun*.16,clamp((a-b)*3.4+.5+pow(s,4.)*.25,0.,1.));c=mix(c,cl,k*.85);gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky); W.sky = sky;
  const sun = new THREE.DirectionalLight('#fff', 3), amb = new THREE.HemisphereLight('#aab8c8', '#5a4c3a', 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(hi ? 2048 : 1024); Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 40, bottom: -40, near: 10, far: 260 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; sun.target.position.set(0, 3, -16); scene.add(sun, sun.target, amb); scene.fog = new THREE.FogExp2('#c0b8a8', .005);
  W.sun = sun; W.amb = amb;

  const cur = {}, C = s => new THREE.Color(s); let from = null, to = null, k = 1;
  const read = p => ({ top: C(p.top), hor: C(p.hor), sun: C(p.sun), si: p.si, pos: new THREE.Vector3(...p.pos), amb: p.amb, fog: p.fog, cloud: p.cloud, fire: p.fire });
  const apply = s => { const u = sky.material.uniforms; u.top.value.copy(s.top); u.hor.value.copy(s.hor); u.sun.value.copy(s.sun); u.dir.value.copy(s.pos).normalize(); u.cov.value = s.cloud; scene.fog.color.copy(s.hor).lerp(s.top, .18); scene.fog.density = s.fog; sun.color.copy(s.sun); sun.intensity = s.si; sun.position.copy(s.pos).normalize().multiplyScalar(130).add(sun.target.position); amb.color.copy(s.top).lerp(s.hor, .5).lerp(C('#fff'), .25); amb.groundColor.set('#6a5a44').lerp(s.top, .35); amb.intensity = s.amb * 1.25; W.fireK = s.fire; sea.material.color.copy(s.top).multiplyScalar(.55); };
  const mix = (a, b, t) => ({ top: a.top.clone().lerp(b.top, t), hor: a.hor.clone().lerp(b.hor, t), sun: a.sun.clone().lerp(b.sun, t), si: lerp(a.si, b.si, t), pos: a.pos.clone().lerp(b.pos, t), amb: lerp(a.amb, b.amb, t), fog: lerp(a.fog, b.fog, t), cloud: lerp(a.cloud, b.cloud, t), fire: lerp(a.fire, b.fire, t) });
  W.setHour = (i, now) => { const n = read(G.HOURS[i % G.HOURS.length]); from = to ? mix(from, to, k) : n; to = n; k = now ? 1 : 0; if (now) apply(n); };
  W.setHour(0, true);

  W.update = dt => {
    W.time += dt; sky.material.uniforms.t.value = W.time; if (k < 1) { k = Math.min(1, k + dt / 7); apply(mix(from, to, k)); }
    sea.material.normalMap.offset.set(0, 0);
    for (const f of W.flags) { const p = f.g.attributes.position, b = f.base; for (let i = 0; i < p.count; i++) { const x = b[i * 3], a = x / f.w; p.array[i * 3 + 2] = Math.sin(x * 2.1 - W.time * 5.4 + f.ph) * .3 * a + Math.sin(x * 3.7 - W.time * 8 + b[i * 3 + 1]) * .1 * a; p.array[i * 3 + 1] = b[i * 3 + 1] - a * a * .35; } p.needsUpdate = true; }
    W.torches.forEach((L, i) => { if (L) L.intensity = W.fireK * (7 + Math.sin(W.time * 13 + i * 9) * 1.2 + Math.sin(W.time * 29 + i) * .9); });
  };
  // Does a shot crossing the parapet at (x, y) hit stone?
  W.blocked = (x, y) => Math.abs(x) < 18 && (y < G.SILL || (y < G.TOP && W.merlons.some(m => m.alive && Math.abs(x - m.x) < G.MER)));
  W.repair = () => W.merlons.forEach(m => { m.alive = true; m.mesh.visible = true; });
  return W;
};
}
