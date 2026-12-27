// ห้องออนไลน์ผ่าน WebRTC: เครื่องเจ้าของห้องคำนวณเกม เครื่องเพื่อนส่งแค่ปุ่มที่กด
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const cleanCode = s => String(s || '').toUpperCase().split('').filter(c => ABC.includes(c)).join('').slice(0, 5);
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), n => ABC[n % ABC.length]).join('');

let lib;
const load = () => lib ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('./vendor/peerjs.min.js', import.meta.url); s.onload = ok; s.onerror = () => { lib = null; no(new Error('net')); }; document.head.append(s); });
const say = e => ({
  'peer-unavailable': 'ไม่พบห้องนี้ ลองเช็กรหัส หรือให้เจ้าของห้องเปิดหน้าเกมค้างไว้',
  'browser-incompatible': 'เบราว์เซอร์นี้เล่นคนละเครื่องไม่ได้ ลองเปิดด้วย Chrome หรือ Safari',
}[e?.type] || 'ต่อห้องไม่ได้ เช็กอินเทอร์เน็ตแล้วลองใหม่');

export class Host {
  constructor(prefix, on) { this.prefix = prefix; this.on = on; this.conns = new Map(); this.dead = false; }
  async open(tries = 4) {
    await load(); if (this.dead) return;
    this.code = newCode();
    await new Promise((ok, no) => {
      const p = this.peer = new window.Peer(this.prefix + this.code, window.PEER_OPTS), tm = setTimeout(() => no(new Error(say())), 15000);
      p.on('open', () => { clearTimeout(tm); ok(); });
      p.on('error', e => { clearTimeout(tm); if (e.type === 'unavailable-id' && tries) { p.destroy(); this.open(tries - 1).then(ok, no); } else no(new Error(say(e))); });
      p.on('disconnected', () => { if (!this.dead) setTimeout(() => { if (!this.dead && !p.destroyed && p.disconnected) p.reconnect(); }, 1500); });
      p.on('connection', c => {
        c.on('data', m => { if (!m || typeof m !== 'object') return; c.seen = performance.now(); if (m.t === 'hi') { const id = String(m.id).slice(0, 24), old = this.conns.get(id); c.pid = id; this.conns.set(id, c); if (old && old !== c) old.close(); } if (c.pid) this.on.msg(c.pid, m); });
        c.on('close', () => this.drop(c));
      });
    });
    this.beat = setInterval(() => { this.all({ t: 'hb' }); for (const c of this.conns.values()) if (performance.now() - c.seen > 7000) this.drop(c); }, 2000);
  }
  drop(c) { if (c.pid && this.conns.get(c.pid) === c) { this.conns.delete(c.pid); c.close(); this.on.leave(c.pid); } }
  to(id, m) { const c = this.conns.get(id); if (c?.open) c.send(m); }
  all(m) { for (const c of this.conns.values()) if (c.open && !(m.t === 's' && c.dataChannel?.bufferedAmount > 60000)) c.send(m); }
  close() { this.dead = true; clearInterval(this.beat); this.all({ t: 'bye' }); setTimeout(() => this.peer?.destroy(), 300); }
}

export class Guest {
  constructor(prefix, code, hello, on) { this.prefix = prefix; this.code = code; this.hello = hello; this.on = on; this.dead = false; this.seen = 0; }
  async open() {
    await load(); if (this.dead) return;
    await this.dial();
    this.beat = setInterval(() => { this.send({ t: 'hb' }); if (performance.now() - this.seen > 6000) this.redial(); }, 1000);
  }
  dial() {
    this.peer?.destroy();
    return new Promise((ok, no) => {
      const p = this.peer = new window.Peer(undefined, window.PEER_OPTS), fail = e => { clearTimeout(tm); if (this.peer === p) p.destroy(); no(new Error(say(e))); }, tm = setTimeout(fail, 15000);
      p.on('error', fail);
      p.on('open', () => {
        const c = this.conn = p.connect(this.prefix + this.code, { reliable: true, serialization: 'json' });
        c.on('open', () => { clearTimeout(tm); this.seen = performance.now(); c.send({ t: 'hi', ...this.hello }); ok(); });
        c.on('data', m => { if (this.dead || !m || typeof m !== 'object') return; this.seen = performance.now(); if (m.t !== 'hb') this.on.msg(m); });
        c.on('close', () => { if (!this.dead && this.conn === c) this.redial(); });
      });
    });
  }
  async redial() {
    if (this.dead || this.busy) return; this.busy = true; this.on.lost(true);
    for (let i = 0; i < 4 && !this.dead; i++) {
      try { await this.dial(); this.busy = false; this.on.lost(false); return; } catch { await new Promise(r => setTimeout(r, 1500)); }
    }
    this.busy = false; if (!this.dead) { this.close(); this.on.gone(); }
  }
  send(m) { if (this.conn?.open) this.conn.send(m); }
  close() { this.dead = true; clearInterval(this.beat); this.peer?.destroy(); }
}
