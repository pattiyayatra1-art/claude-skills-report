// Smoke, dust, fire, rubble and all sound. Every sound is synthesised, so nothing is downloaded.
{
const G = window.G, { lerp, clamp } = G;
G.Fx = class {
  constructor(scene, n) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ l: 0 })); const g = this.g = new THREE.BufferGeometry();
    this.a = { position: new Float32Array(n * 3), c: new Float32Array(n * 4), s: new Float32Array(n * 2) }; for (const k in this.a) g.setAttribute(k, new THREE.BufferAttribute(this.a[k], this.a[k].length / n).setUsage(THREE.DynamicDrawUsage));
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: { value: G.softDot() }, h: { value: 800 }, fc: { value: new THREE.Color() }, fd: { value: .005 }, li: { value: 1 } },
      vertexShader: 'attribute vec4 c;attribute vec2 s;varying vec4 k;varying float g,f;uniform float h,fd;void main(){k=c;g=s.y;vec4 p=modelViewMatrix*vec4(position,1.);float d=-p.z;f=1.-exp(-d*d*fd*fd);gl_Position=projectionMatrix*p;gl_PointSize=min(s.x*h*projectionMatrix[1][1]*.5/max(d,.1),900.);}',
      fragmentShader: 'uniform sampler2D t;uniform vec3 fc;uniform float li;varying vec4 k;varying float g,f;void main(){float a=texture2D(t,gl_PointCoord).a*k.a;if(a<.004)discard;vec3 c=mix(k.rgb*mix(li,1.,g),fc,f*(1.-g*.7));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-g));}' });
    const o = new THREE.Points(g, this.m); o.frustumCulled = false; o.renderOrder = 5; scene.add(o); this.col = new THREE.Color();
    this.rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#6b6b6a', roughness: 1, flatShading: true }), 90); this.rocks.castShadow = true; this.rocks.frustumCulled = false; scene.add(this.rocks); this.r = Array.from({ length: 90 }, () => ({ l: 0 })); this.ri = 0;
  }
  put(o) { this.i = (this.i + 1) % this.n; const p = this.p[this.i]; p.x = p.y = p.z = p.vx = p.vy = p.vz = 0; p.s0 = .3; p.s1 = 1; p.al = .5; p.g = 0; p.grav = 0; p.drag = 1; Object.assign(p, o); p.L = p.l; this.col.set(o.c || '#888'); p.r = this.col.r; p.gg = this.col.g; p.b = this.col.b; }
  burst(n, f) { for (let i = 0; i < n; i++) this.put(f(i)); }
  smoke(x, y, z, s = 1, n = 10, c = '#b9b4aa', push = 0) { const R = Math.random; this.burst(n, () => ({ x: x + (R() - .5) * s, y: y + (R() - .5) * s, z: z + (R() - .5) * s, vx: (R() - .5) * s * 2.2, vy: R() * s * 1.1, vz: (R() - .5) * s * 2.2 + push * R(), s0: s * .9, s1: s * (3 + R() * 2.5), l: 1.6 + R() * 2.4, al: .55, c, drag: 1.7 })); }
  sparks(x, y, z, n = 14, sp = 6) { const R = Math.random; this.burst(n, () => ({ x, y, z, vx: (R() - .5) * sp, vy: R() * sp, vz: (R() - .5) * sp, s0: .09, s1: .02, l: .4 + R() * .6, al: 1, c: '#ffb04a', g: 1, grav: 9 })); }
  boom(x, y, z, s) { const R = Math.random; this.burst(16, () => ({ x: x + (R() - .5) * s, y: y + R() * s, z: z + (R() - .5) * s, vx: (R() - .5) * s * 5, vy: R() * s * 4, vz: (R() - .5) * s * 5, s0: s * 1.5, s1: s * 3, l: .28 + R() * .35, al: .95, c: R() < .5 ? '#ff8a2a' : '#ffd27a', g: 1, drag: 4 })); this.sparks(x, y, z, 26, s * 9); this.smoke(x, y + s * .6, z, s * 1.7, 20, '#4d4740'); }
  rubble(x, y, z, n, s, pz = 0) { const R = Math.random; for (let i = 0; i < n; i++) { this.ri = (this.ri + 1) % 90; Object.assign(this.r[this.ri], { x: x + (R() - .5) * 1.4, y: y + (R() - .5), z: z + (R() - .5) * .6, vx: (R() - .5) * 7, vy: 2 + R() * 6, vz: (R() - .5) * 6 + pz, s: s * (.35 + R()), rx: R() * 6, ry: R() * 6, w: (R() - .5) * 14, l: 5 }); } }
  update(dt) {
    const { position: P, c: C, s: S } = this.a;
    this.p.forEach((p, i) => { if (p.l <= 0) { S[i * 2] = 0; C[i * 4 + 3] = 0; return; } p.l -= dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * (p.grav ? 1 : k) - p.grav * dt; p.x += (p.vx + (p.grav ? 0 : .5)) * dt; p.y += p.vy * dt; p.z += p.vz * dt; const u = clamp(1 - p.l / p.L, 0, 1); P[i * 3] = p.x; P[i * 3 + 1] = p.y; P[i * 3 + 2] = p.z; C[i * 4] = p.r; C[i * 4 + 1] = p.gg; C[i * 4 + 2] = p.b; C[i * 4 + 3] = p.al * (1 - u) * Math.min(1, u * 9 + .25); S[i * 2] = lerp(p.s0, p.s1, Math.sqrt(u)); S[i * 2 + 1] = p.g; });
    for (const k in this.a) this.g.attributes[k].needsUpdate = true;
    const m = new THREE.Matrix4(), e = new THREE.Euler(), v = new THREE.Vector3();
    this.r.forEach((r, i) => { if (r.l > 0) { r.l -= dt; const on = r.z > .6 && r.z < 4.2 && Math.abs(r.x) < 17, f = on && r.y > G.WALK - .6 ? G.WALK + r.s * .5 : G.ground(r.x, r.z) + r.s * .4; r.vy -= 14 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt; r.rx += r.w * dt; if (r.y < f) { r.y = f; r.vy *= -.25; r.vx *= .5; r.vz *= .5; r.w *= .4; } } const s = r.l > 0 ? r.s * Math.min(1, r.l) : 0; m.makeRotationFromEuler(e.set(r.rx || 0, r.ry || 0, 0)); m.scale(v.setScalar(s)); m.setPosition(r.x || 0, r.y || -50, r.z || 0); this.rocks.setMatrixAt(i, m); }); this.rocks.instanceMatrix.needsUpdate = true;
  }
};

G.Sound = class {
  constructor() { this.on = true; }
  start() {
    if (this.x) { this.x.resume().catch(() => {}); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { const x = this.x = new A(), c = x.createDynamicsCompressor(); this.out = x.createGain(); this.out.gain.value = this.on ? .8 : 0; this.out.connect(c); c.connect(x.destination); const b = this.nb = x.createBuffer(1, x.sampleRate * 2, x.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const w = this.src(true), f = x.createBiquadFilter(), g = x.createGain(), l = x.createOscillator(), lg = x.createGain(); f.type = 'bandpass'; f.frequency.value = 380; f.Q.value = .7; g.gain.value = .05; l.frequency.value = .11; lg.gain.value = .028; l.connect(lg); lg.connect(g.gain); w.connect(f); f.connect(g); g.connect(this.out); w.start(); l.start(); x.resume().catch(() => {}); } catch { this.x = null; }
  }
  mute(on) { this.on = on; if (this.x) this.out.gain.value = on ? .8 : 0; }
  src(loop) { const s = this.x.createBufferSource(); s.buffer = this.nb; s.loop = !!loop; return s; }
  noise(type, f0, f1, dur, vol, pan = 0, q = 1, at = 0, atk = .004) { const x = this.x; if (!x) return; const t = x.currentTime + at, s = this.src(true), f = x.createBiquadFilter(), g = x.createGain(), p = x.createStereoPanner(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.0008, t + dur); p.pan.value = clamp(pan, -1, 1); s.connect(f); f.connect(g); g.connect(p); p.connect(this.out); s.start(t, Math.random()); s.stop(t + dur + .05); }
  tone(type, f0, f1, dur, vol, pan = 0, at = 0, atk = .005) { const x = this.x; if (!x) return; const t = x.currentTime + at, o = x.createOscillator(), g = x.createGain(), p = x.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.0008, t + dur); p.pan.value = clamp(pan, -1, 1); o.connect(g); g.connect(p); p.connect(this.out); o.start(t); o.stop(t + dur + .05); }
  loose(k) { this.tone('triangle', 150 + k * 40, 70, .22, .4); this.tone('sawtooth', 310, 140, .07, .1); this.noise('bandpass', 2600, 700, .26, .3 * k + .1, 0, 1.2); }
  creak() { this.noise('bandpass', 500 + Math.random() * 300, 760, .12, .07, 0, 14); }
  nock() { this.noise('highpass', 3000, 1500, .05, .12); this.tone('square', 900, 500, .03, .03); }
  hit(v, p, head) { this.noise('lowpass', 900, 160, .16, .5 * v, p); if (head) { this.tone('triangle', 1900, 1500, .3, .16 * v, p); this.tone('sine', 2700, 2500, .25, .08 * v, p); } }
  thud(v, p) { this.noise('lowpass', 1400, 260, .09, .3 * v, p); }
  whiz(p) { this.noise('bandpass', 3200, 900, .3, .3, p, 3, 0, .1); }
  shout(v, p) { const f = 130 + Math.random() * 90; for (const [m, q] of [[1, .12], [2.02, .06], [5.1, .03]]) this.tone('sawtooth', f * m * 1.35, f * m * .75, .34, q * v, p, 0, .04); }
  boom(v, p, d = 0) { this.tone('sine', 78, 26, 1.5, 1.1 * v, p, d); this.noise('lowpass', 900, 50, 1.9, 1.1 * v, p, .7, d); this.noise('bandpass', 1800, 300, .2, .5 * v, p, .8, d); }
  crash(v, p) { this.noise('lowpass', 2600, 90, 1.1, .9 * v, p); for (let i = 0; i < 6; i++) this.noise('lowpass', 1200, 200, .12, .3 * v, p, 1, .15 + Math.random() * .7); }
  hurt() { this.tone('sawtooth', 190, 90, .26, .25); this.noise('lowpass', 700, 200, .2, .5); }
  horn(low) { const n = low ? [98, 98, 131] : [147, 196, 220]; n.forEach((f, i) => { for (const [m, v] of [[1, .15], [2, .09], [3, .05], [4, .025]]) this.tone('sawtooth', f * m, f * m * 1.003, i === 2 ? 1.6 : .6, v, 0, i * .5, .07); }); }
  drum() { this.tone('sine', 110, 46, .34, .5); this.noise('lowpass', 420, 100, .12, .25); }
  click() { this.tone('triangle', 520, 380, .07, .12); }
};
}
