// Plays the real game in headless Chromium. Run: node test.cjs   (needs playwright)
// THREE_PATH=/path/to/three.module.min.js serves the library from disk instead of the CDN.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { const f = path.join(__dirname, q.url === '/' ? 'index.html' : path.normalize(q.url)); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 480, height: 270 } }), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  if (process.env.THREE_PATH) await p.route('**/cdn.jsdelivr.net/**', r => r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(process.env.THREE_PATH) }));
  await p.goto('http://localhost:' + srv.address().port + '/'); await p.waitForFunction(() => document.body.dataset.mode === 'menu', null, { timeout: 60000 });

  // 1. real mouse input: click play, hold, release
  await p.click('[data-act=play]'); await p.waitForTimeout(1500); await p.mouse.move(240, 135); await p.mouse.down(); await p.waitForFunction(() => G.P.draw >= 1, null, { timeout: 40000 }); await p.mouse.up();
  assert.equal(await p.evaluate(() => G.S.shots), 1); console.log('ok mouse draw and release');
  await p.evaluate(() => { G.manual = true; });

  // 2. the range marks are honest
  const hits = await p.evaluate(() => [20, 40, 60, 85].map(d => { G.start(0); G.live().foes.length = 0; G.spawn(['ar', 0, 1]); const P = G.P, z = .9 - d, y = G.ground(1.3, z); Object.assign(G.live().foes[0], { x: 1.3, z, tx: 1.3, tz: z, cd: 99, y }); Object.assign(P, { x: 1.3, z: .9, yaw: 0, load: 1, pitch: Math.atan2(y + 1.15 - G.WALK - 1.62, d) + (d < 30 ? -.012 : 9.81 * d / 8450 - .021) }); G.press(); for (let i = 0; i < 60; i++) G.step(1 / 60); G.release(); for (let i = 0; i < 150; i++) G.step(1 / 60); return G.S.hits; }));
  assert.deepEqual(hits, [1, 1, 1, 1]); console.log('ok range marks 20/40/60/85 m');

  // 3. a bot plays all six waves, then two more of the endless mode
  const r = await p.evaluate(() => { const { S, P } = G, dt = 1 / 60, log = []; let cool = 0, t = 0, seen = -1; G.start(0);
    const run = until => { while (t < 1500 && !until()) { const L = G.live(); if (S.wave !== seen) { seen = S.wave; log.push(`${seen + 1}@${Math.round(t)}s hp${Math.round(S.hp)} wall${Math.round(S.castle)}`); }
      if (S.mode === 'play') { const top = L.foes.find(f => !f.dead && f.st === 'top'), lad = L.ladders.find(l => l.st === 'up'), gx = S.arrows < 4 ? (P.x < 0 ? -7.8 : 7.8) : lad ? lad.x : null; G.inp.sx = G.inp.sy = 0; if (gx !== null && Math.abs(gx - P.x) > .3) { const k = Math.sign(gx - P.x); G.inp.sx = k * Math.cos(P.yaw); G.inp.sy = k * Math.sin(P.yaw); }
        if ((lad && Math.abs(lad.x - P.x) < 1.2) || (top && Math.hypot(top.x - P.x, top.z - P.z) < 1.7)) G.shove(); const gun = L.guns.find(g => !g.dead), f = L.foes.filter(f => !f.dead && f.z > -75).sort((a, b) => b.z - a.z)[0], q = top ? [top.x, top.y + 1.2, top.z] : gun ? [gun.kegs[2][0], gun.kegs[2][1] - .3, gun.kegs[2][2]] : f && [f.x, f.y + 1.15, f.z + (f.v || 0) * Math.abs(f.z) / 62]; cool -= dt;
        if (q && S.arrows > 0 && cool < 0) { const a = G.ballistic(q[0] - P.x, q[1] - G.WALK - P.eye, q[2] - P.z, 65); P.yaw = Math.atan2(-a[0], -a[2]); P.pitch = a[3] - .021; if (!P.drawing) G.press(); if (P.draw >= 1) { G.release(); cool = .3; } } } G.step(dt); t += dt; } };
    run(() => S.mode === 'over'); const won = S.won, score = S.score; if (won) { G.start(6, true); run(() => S.wave === 8 || S.mode === 'over'); } return { won, score, end: S.wave, mode: S.mode, log }; });
  console.log(r.log.join('\n')); assert.ok(r.won, 'bot should win the campaign'); assert.equal(r.end, 8); assert.deepEqual(errs, []); console.log('ok campaign won, score', r.score, 'and endless mode runs');
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
