#!/usr/bin/env node
// ตรวจกติกาและความยากโดยไม่เปิดเบราว์เซอร์: node check-balance.mjs <โฟลเดอร์เกม> [จำนวนรอบต่อแบบ]
// เล่นสองแบบ: บอทเก่ง และ "มือคน" ที่ใช้บอทตัวเดียวกันแต่เห็นภาพช้า 0.25 วิ มือคลาด ±17° ตัดสินใจทุก 0.15-0.3 วิ
import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
const dir = process.argv[2], rounds = +process.argv[3] || 6; if (!dir) { console.error('ใช้: node check-balance.mjs <โฟลเดอร์เกม> [รอบ]'); process.exit(2); }
const R = await import(pathToFileURL(resolve(dir, 'rules.js'))), { GAME, Sim, fair, lerp, hud, ready } = R, bad = [];
for (const k of ['GAME', 'Sim', 'lerp', 'hud', 'ready', 'fair']) if (!R[k]) bad.push(`rules.js ไม่ได้ export ${k}`); if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
const LIMIT = 60 * 600, badNumber = o => typeof o === 'number' ? !Number.isFinite(o) : o && typeof o === 'object' ? Object.values(o).some(badNumber) : false;
function round(n, level, seed, human) {
  const s = new Sim(n, level, seed); let r = seed * 48271 % 2147483647; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, hist = Array.from({ length: n }, () => []), next = Array(n).fill(0); let i = 0;
  for (; i < LIMIT && s.phase !== 'end'; i++) {
    for (let p = 0; p < n; p++) { const want = s.bot(p, human ? .33 : 0); if (!human) { s.input(p, want); continue; } hist[p].push(want); if (hist[p].length > 15) hist[p].shift(); if (s.t < next[p]) continue; next[p] = s.t + .15 + rnd() * .15; const w = hist[p][0], a = Math.atan2(w.y, w.x) + (rnd() - .5) * .6, l = Math.hypot(w.x, w.y); s.input(p, { x: Math.cos(a) * l, y: Math.sin(a) * l, b: w.b }); }
    s.step(1 / 60); s.events.length = 0; if (i % 60 === 0 && badNumber(s.pack())) return { crash: 'มีค่า NaN/Infinity ใน pack()' };
  }
  const k = s.pack(); if (!('t' in k && 'phase' in k)) return { crash: 'pack() ต้องมี t และ phase' }; if (hud(k).length !== 2 || !Number.isFinite(ready(k, 0)) || lerp(k, k, .5).phase !== k.phase) return { crash: 'hud/ready/lerp คืนค่าผิดรูป' };
  if (s.phase === 'end' && s.result().rows.length !== n) return { crash: 'result().rows ต้องมีครบทุกคน' };
  return { end: s.phase === 'end', t: s.t, ok: s.p ? s.p.filter((_, j) => fair(s, j)).length / n : +fair(s, 0), size: JSON.stringify(k).length };
}
for (const { id } of GAME.levels) for (const human of [false, true]) for (let n = GAME.min; n <= GAME.max; n++) {
  const o = Array.from({ length: rounds }, (_, k) => round(n, id, k + 1, human)), who = human ? 'มือคน' : 'บอท', crash = o.find(x => x.crash); if (crash) { bad.push(`${id} ${n} คน: ${crash.crash}`); continue; }
  const end = o.filter(x => x.end).length, ok = o.reduce((a, x) => a + x.ok, 0) / rounds, size = Math.max(...o.map(x => x.size)); console.log(`${id.padEnd(6)} ${n} คน ${who.padEnd(6)} จบ ${end}/${rounds} เวลา ${Math.min(...o.map(x => x.t)).toFixed(0)}-${Math.max(...o.map(x => x.t)).toFixed(0)} วิ ผ่านเกณฑ์ fair ${(ok * 100).toFixed(0)}% ขนาดข้อมูล ${size} ไบต์`);
  if (!human && end < rounds) bad.push(`${id} ${n} คน: บอทเล่นไม่จบ ${rounds - end} รอบ`); if (human && id === GAME.levels[0].id && ok < .6) bad.push(`${id} ${n} คน: ระดับง่ายยังยากไปสำหรับมือคน (${(ok * 100).toFixed(0)}% ต่ำกว่า 60%)`); if (size > 4000) bad.push(`pack() ใหญ่ ${size} ไบต์ ควรต่ำกว่า 4000`);
}
console.log(bad.length ? '\nไม่ผ่าน:\n- ' + [...new Set(bad)].join('\n- ') : '\nผ่านครบ'); process.exit(bad.length ? 1 : 0);
