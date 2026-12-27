// กติกาเกม: แก้ไฟล์นี้เป็นหลัก ห้ามแตะ DOM เพื่อให้ทดสอบใน Node ได้
// ตัวอย่าง "เก็บดาว": วิ่งเก็บดาว 45 วินาที กดพุ่งชนเพื่อนให้ดาวหล่น
export const GAME = {
  id: 'kepdao-th',                       // ใช้แยกห้องของเกมนี้ออกจากเกมอื่น เปลี่ยนทุกครั้งที่ทำเกมใหม่
  title: 'เก็บดาว', tag: 'พุ่งชนเพื่อน แย่งดาวให้หมด',
  url: '',                               // ลิงก์เว็บจริง ใช้พาคนจากหน้าที่เล่นออนไลน์ไม่ได้มาที่นี่
  min: 1, max: 4,
  stick: true, action: 'พุ่ง',           // เกมปุ่มเดียวใช้ stick:false เกมที่มีแต่วงลากใช้ action:''
  help: 'ลากวงซ้ายเพื่อวิ่ง กดปุ่มขวาเพื่อพุ่งชน',
  levels: [{ id: 'easy', label: 'ชิลล์' }, { id: 'hard', label: 'เดือด มีหนาม' }],
  chars: [{ name: 'แดง', color: '#ff5a5f' }, { name: 'ฟ้า', color: '#2f9bff' }, { name: 'ส้ม', color: '#ff9f1c' }, { name: 'เขียว', color: '#38c172' }],
};
export const W = 10, H = 12, R = .5;     // สนามเป็นหน่วยเมตรสมมติ ภาพค่อยขยายตามจอ
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Sim {
  constructor(n, level, seed = 1) {
    this.level = level; this.seed = seed * 7919 % 2147483647 || 1;
    this.t = 0; this.phase = 'count'; this.left = 45; this.wait = 3; this.events = [];
    this.p = Array.from({ length: n }, (_, i) => ({ x: W / 2 + (i - (n - 1) / 2) * 2, y: H * .7, vx: 0, vy: 0, cool: 0, dash: 0, hurt: 0, score: 0, hits: 0, in: { x: 0, y: 0, b: 0 } }));
    this.stars = Array.from({ length: 5 }, () => this.spot());
    this.spikes = level === 'hard' ? [{ x: 3, y: 4 }, { x: 7, y: 8 }] : [];
  }
  rnd() { return (this.seed = this.seed * 16807 % 2147483647) / 2147483647; }     // สุ่มจาก seed ผลทดสอบจึงซ้ำได้
  spot() { return { x: .8 + this.rnd() * (W - 1.6), y: .8 + this.rnd() * (H - 1.6) }; }
  input(i, m) {                          // ข้อมูลมาจากเครื่องอื่น ตรวจทุกค่าก่อนใช้
    const p = this.p[i]; if (!p || !m) return;
    const x = Number.isFinite(m.x) ? m.x : 0, y = Number.isFinite(m.y) ? m.y : 0, l = Math.max(1, Math.hypot(x, y));
    p.in = { x: x / l, y: y / l, b: m.b ? 1 : 0 };
  }
  bot(i) {                               // คืนปุ่มที่บอทจะกด ใช้ทั้งในเกมและในชุดทดสอบ
    const p = this.p[i], s = this.stars.reduce((a, b) => Math.hypot(a.x - p.x, a.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? a : b);
    let dx = s.x - p.x, dy = s.y - p.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    for (const k of this.spikes) { const ex = p.x - k.x, ey = p.y - k.y, d = Math.hypot(ex, ey) || 1; if (d < 1.9) { dx += ex / d * 1.2; dy += ey / d * 1.2; } }
    const foe = this.p.some((q, j) => j !== i && Math.hypot(q.x - p.x, q.y - p.y) < 1.8);
    return { x: dx, y: dy, b: foe && !p.cool ? 1 : 0 };
  }
  step(dt) {
    this.t += dt;
    if (this.phase === 'count') { if ((this.wait -= dt) <= 0) { this.phase = 'run'; this.events.push({ k: 'go' }); } return; }
    if (this.phase !== 'run') return;
    this.p.forEach((p, i) => {
      p.cool = Math.max(0, p.cool - dt); p.dash = Math.max(0, p.dash - dt); p.hurt = Math.max(0, p.hurt - dt);
      if (p.in.b && !p.cool && !p.hurt) { p.cool = 1.2; p.dash = .25; const l = Math.hypot(p.in.x, p.in.y); if (l > .2) { p.vx = p.in.x / l * 13; p.vy = p.in.y / l * 13; } this.events.push({ k: 'dash', i }); }
      const pull = p.dash || p.hurt ? 1.5 : 9, k = 1 - Math.exp(-dt * pull); p.vx += (p.in.x * 5 - p.vx) * k; p.vy += (p.in.y * 5 - p.vy) * k;
      p.x = clamp(p.x + p.vx * dt, R, W - R); p.y = clamp(p.y + p.vy * dt, R, H - R);
      this.stars.forEach((s, j) => { if (Math.hypot(s.x - p.x, s.y - p.y) < R + .35) { p.score++; this.stars[j] = this.spot(); this.events.push({ k: 'star', i }); } });
      for (const s of this.spikes) if (!p.hurt && Math.hypot(s.x - p.x, s.y - p.y) < R + .5) this.hit(p, i, s, -1);
    });
    for (let i = 0; i < this.p.length; i++) for (let j = 0; j < this.p.length; j++) {
      const a = this.p[i], b = this.p[j]; if (i === j || !a.dash || b.hurt) continue;
      if (Math.hypot(a.x - b.x, a.y - b.y) < R * 2.2) { a.hits++; this.hit(b, j, a, i); }
    }
    if ((this.left -= dt) <= 0) this.finish();
  }
  hit(p, i, from, by) {
    const dx = p.x - from.x, dy = p.y - from.y, l = Math.hypot(dx, dy) || 1; p.vx = dx / l * 10; p.vy = dy / l * 10; p.hurt = .8;
    const lost = Math.min(p.score, 1); p.score -= lost; this.events.push({ k: 'hit', i, by, say: by < 0 ? '{i} โดนหนาม!' : '{by} ชน {i} กระเด็น!', bad: 1 });
  }
  finish() { this.phase = 'end'; this.left = 0; this.events.push({ k: 'end' }); }
  // ภาพรวมที่ส่งให้เครื่องเพื่อน ต้องมี t กับ phase เสมอ ปัดเลขเพื่อลดขนาด
  pack() { const r = v => Math.round(v * 100) / 100; return { t: Math.round(this.t * 1000) / 1000, phase: this.phase, wait: r(this.wait), left: r(this.left), stars: this.stars.map(s => ({ x: r(s.x), y: r(s.y) })), spikes: this.spikes, p: this.p.map(p => ({ x: r(p.x), y: r(p.y), score: p.score, dash: p.dash > 0 ? 1 : 0, hurt: p.hurt > 0 ? 1 : 0, ready: r(1 - p.cool / 1.2) })) }; }
  result() {
    const top = Math.max(...this.p.map(p => p.score)), mean = Math.max(...this.p.map(p => p.hits));
    return { title: 'หมดเวลา!', rows: this.p.map(p => ({ score: p.score, note: `${p.score} ดาว` + (p.score === top ? ' · แชมป์' : mean && p.hits === mean ? ' · ตัวป่วน' : '') })) };
  }
}
// ผสมสองภาพรวมให้เพื่อนเห็นการเคลื่อนไหวลื่น
export function lerp(A, B, u) { const m = (a, b) => Math.abs(a - b) > 3 ? b : a + (b - a) * u; return { ...B, p: B.p.map((q, i) => ({ ...q, x: m(A.p[i].x, q.x), y: m(A.p[i].y, q.y) })) }; }
export const hud = s => [`${Math.ceil(s.left)} วิ`, s.p.map(p => p.score).join(' : ')];
export const ready = (s, i) => s.p[i].ready;                     // 0–1 วงรอบปุ่ม
// ให้ชุดทดสอบใช้วัดว่ารอบนี้ "เล่นได้จริง" ไหม
export const fair = (sim, i) => sim.p[i].score >= 5;
