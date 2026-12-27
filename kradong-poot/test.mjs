// ให้บอทเล่นจบด่านทุกแบบ: node test.mjs
import { Sim } from './sim.js';
let bad = 0;
for (const easy of [true, false]) for (const n of [1, 2, 3, 4]) {
  const out = [];
  for (let k = 0; k < 4; k++) {
    const s = new Sim(n, easy); s.t = k * 1.7; s.an.forEach(p => p.bot = true);
    for (let i = 0; i < 60 * 600 && s.phase !== 'win'; i++) { s.step(1 / 60); s.events.length = 0; }
    if (s.phase !== 'win') bad++;
    out.push(`${s.phase === 'win' ? 'จบ' : 'ไม่จบ'} ${s.clock.toFixed(0)} วิ ร่วง ${s.falls}`);
  }
  console.log(easy ? 'ชิลล์' : 'เดือด', n + ' ตัว', out.join(' | '));
}
console.log(bad ? `ไม่ผ่าน ${bad} รอบ` : 'ผ่านครบ'); process.exit(bad ? 1 : 0);
