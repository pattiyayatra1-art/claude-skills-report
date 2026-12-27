// ภาพของเกม: รับสถานะแล้ววาดอย่างเดียว ไม่ตัดสินผล (เปลี่ยนเป็น three.js ได้โดยคงชื่อเมธอดเดิม)
import { GAME, W, H, R } from './rules.js';
export class View {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.fx = []; this.shake = 0; }
  resize(w, h) { const d = Math.min(devicePixelRatio || 1, 2); this.w = w; this.h = h; this.c.width = w * d; this.c.height = h * d; this.d = d; }
  event(e, s) {
    const p = s?.p?.[e.i]; if (!p) return; if (e.k === 'hit') this.shake = .3;
    if (e.k === 'hit' || e.k === 'star') for (let k = 0; k < 12; k++) { const a = Math.random() * 6.3, v = 2 + Math.random() * 4; this.fx.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: .5, c: e.k === 'star' ? '#ffd23f' : '#fff' }); }
  }
  draw(s, dt, players) {
    const { g, w, h, d } = this, top = this.top || 64, k = Math.min((w - 16) / W, (h - top - 12) / H), ox = (w - W * k) / 2, oy = top + (h - top - 12 - H * k) / 2, j = (this.shake = Math.max(0, this.shake - dt)) * 14;
    this.box = { x: ox, y: oy, w: W * k, h: H * k };                                   // ชุดทดสอบใช้ดูว่าปุ่มบังสนามไหม
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(k * d, 0, 0, k * d, (ox + (Math.random() - .5) * j) * d, (oy + (Math.random() - .5) * j) * d);
    g.fillStyle = '#7bd389'; g.beginPath(); g.roundRect(0, 0, W, H, .5); g.fill(); g.fillStyle = '#6cc67c'; for (let y = 0; y < H; y++) for (let x = y % 2; x < W; x += 2) g.fillRect(x, y, 1, 1);
    for (const q of s.spikes) { g.fillStyle = '#3b1f4b'; g.beginPath(); for (let i = 0; i < 20; i++) { const r = i % 2 ? .42 : .75, a = i * Math.PI / 10; g.lineTo(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r); } g.fill(); }
    for (const q of s.stars) { g.fillStyle = '#ffd23f'; g.strokeStyle = '#3b1f4b'; g.lineWidth = .08; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .2 : .42, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); }
    s.p.forEach((p, i) => {
      const c = GAME.chars[players[i].char].color; g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(p.x, p.y + R * .8, R, R * .35, 0, 0, 7); g.fill();
      g.fillStyle = c; g.strokeStyle = '#3b1f4b'; g.lineWidth = .1; g.beginPath(); g.ellipse(p.x, p.y, R * (p.dash ? 1.2 : 1), R * (p.dash ? .85 : 1), 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#fff'; for (const e of [-.18, .18]) { g.beginPath(); g.arc(p.x + e, p.y - .1, .14, 0, 7); g.fill(); } g.fillStyle = '#3b1f4b'; for (const e of [-.18, .18]) { g.beginPath(); g.arc(p.x + e, p.y - .08, p.hurt ? .03 : .07, 0, 7); g.fill(); }
      if (players[i].name) { g.font = '700 .5px Mitr, sans-serif'; g.textAlign = 'center'; g.lineWidth = .16; g.lineJoin = 'round'; g.strokeText(players[i].name, p.x, p.y - .8); g.fillStyle = players[i].me ? '#ffd23f' : '#fff'; g.fillText(players[i].name, p.x, p.y - .8); }
    });
    this.fx = this.fx.filter(f => (f.l -= dt) > 0); for (const f of this.fx) { f.x += f.vx * dt; f.y += f.vy * dt; g.fillStyle = f.c; g.beginPath(); g.arc(f.x, f.y, f.l * .3, 0, 7); g.fill(); }
  }
}
