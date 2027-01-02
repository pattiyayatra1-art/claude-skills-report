// อ่านและเขียนไฟล์ .sav ตามเอกสารรูปแบบไฟล์ที่โครงการ GNU PSPP เผยแพร่
import { inflate } from './zip.js';
const SYSMIS = -Number.MAX_VALUE, MEAS = [, 'nominal', 'ordinal', 'scale'];
const DATES = new Set([20, 23, 24, 38, 39]), DT = 22;
const ENC = { 874: 'windows-874', 1252: 'windows-1252', 65001: 'utf-8', 2: 'windows-1252', 3: 'windows-1252' };
const iso = (s, t) => { const d = new Date((s - 12219379200) * 1000); return isNaN(d) ? null : d.toISOString().slice(0, t ? 16 : 10).replace('T', ' '); };

export async function readSav(buf) {
  let u = new Uint8Array(buf), v = new DataView(u.buffer, u.byteOffset, u.byteLength), p = 176;
  const magic = String.fromCharCode(...u.subarray(0, 4)); if (magic !== '$FL2' && magic !== '$FL3') throw new Error('ไฟล์นี้ไม่ใช่ .sav ที่อ่านได้ (ไฟล์เข้ารหัสผ่านหรือ .por ยังไม่รองรับ)');
  const le = [2, 3].includes(v.getInt32(64, true)), I = o => v.getInt32(o, le), F = o => v.getFloat64(o, le);
  const comp = I(72), ncases = I(80), bias = F(84), vars = [], dict = [], labs = []; let enc = null, page = 0, longN = null, longS = null, disp = null;
  for (;;) {
    const t = I(p); p += 4;
    if (t === 2) {
      const type = I(p), hasL = I(p + 4), nm = I(p + 8), fmt = I(p + 12), name = u.slice(p + 20, p + 28); p += 28;
      let label = null; const miss = [];
      if (hasL) { const l = I(p); label = u.slice(p + 4, p + 4 + l); p += 4 + Math.ceil(l / 4) * 4; }
      for (let i = 0; i < Math.abs(nm); i++) { miss.push([F(p), u.slice(p, p + 8)]); p += 8; }
      const x = type < 0 ? null : { name, type, label, miss, nm, ftype: fmt >> 16 & 255, dec: fmt & 255, at: dict.length }; dict.push(x); if (x) vars.push(x);
    } else if (t === 3) {
      const n = I(p), L = []; p += 4; for (let i = 0; i < n; i++) { const l = u[p + 8]; L.push([F(p), u.slice(p, p + 8), u.slice(p + 9, p + 9 + l)]); p += 8 + Math.ceil((l + 1) / 8) * 8; }
      if (I(p) !== 4) throw new Error('โครงสร้างไฟล์ .sav ไม่สมบูรณ์'); const m = I(p + 4); p += 8; for (let i = 0; i < m; i++) { labs.push([I(p) - 1, L]); p += 4; }
    } else if (t === 6) p += 4 + 80 * I(p);
    else if (t === 7) {
      const st = I(p), sz = I(p + 4), ct = I(p + 8), d = p + 12, len = sz * ct; if (len < 0 || d + len > u.length) throw new Error('โครงสร้างไฟล์ .sav ไม่สมบูรณ์');
      const raw = u.slice(d, d + len); if (st === 3) page = I(d + 28); else if (st === 13) longN = raw; else if (st === 14) longS = raw; else if (st === 20) enc = new TextDecoder().decode(raw); else if (st === 11) disp = [...Array(ct).keys()].map(i => I(d + 4 * i));
      p = d + len;
    } else if (t === 999) { p += 4; break; } else throw new Error('โครงสร้างไฟล์ .sav ไม่รู้จัก');
  }
  let td; try { td = new TextDecoder(enc || ENC[page] || 'utf-8'); } catch { td = new TextDecoder('utf-8'); }
  const S = b => td.decode(b).replace(/[\0 ]+$/, '');
  vars.forEach((x, i) => { x.name = S(x.name); x.label = x.label ? S(x.label) : ''; if (disp && disp.length >= vars.length * 2) x.measure = MEAS[disp[i * (disp.length / vars.length)]]; });
  const kv = raw => (raw ? td.decode(raw).split('\t').map(s => s.replace(/\0/g, '').split('=')).filter(a => a.length === 2) : []);
  const widths = new Map(kv(longS).map(([k, w]) => [k, +w])), names = new Map(kv(longN));
  // ข้อมูล
  let data = u.subarray(p);
  if (comp === 2) {
    const B = o => Number(v.getBigInt64(o, le)), tr = B(p + 8), nb = I(tr + 20), parts = []; let tot = 0;
    for (let i = 0; i < nb; i++) { const q = tr + 24 + 24 * i, a = B(q + 8), part = await inflate(u.subarray(a, a + I(q + 20)), 'deflate'); parts.push(part); tot += part.length; }
    data = new Uint8Array(tot); let q = 0; for (const a of parts) { data.set(a, q); q += a.length; }
  }
  const W = dict.length, dv = new DataView(data.buffer, data.byteOffset, data.byteLength), cells = []; // แต่ละช่อง 8 ไบต์
  const spaces = new Uint8Array(8).fill(32);
  if (comp) {
    let q = 0; out: while (q + 8 <= data.length) { const c = q; q += 8; for (let i = 0; i < 8; i++) { const k = data[c + i]; if (!k) continue; if (k === 252) break out; if (k === 253) { if (q + 8 > data.length) break out; cells.push(q); q += 8; } else cells.push(k === 254 ? spaces : k === 255 ? null : { v: k - bias }); } }
  } else for (let q = 0; q + 8 <= data.length; q += 8) cells.push(q);
  const num = c => (c === null ? null : typeof c === 'number' ? (x => (x === SYSMIS ? null : x))(dv.getFloat64(c, le)) : c === spaces ? null : c.v), raw8 = c => (typeof c === 'number' ? data.subarray(c, c + 8) : c === spaces || c === null ? spaces : spaces);
  const total = Math.floor(cells.length / W), N = ncases >= 0 ? Math.min(ncases, total) : total, outV = [], getters = [];
  for (let i = 0; i < vars.length; i++) {
    const x = vars[i], short = x.name, segs = [x]; let w = x.type;
    if (widths.has(short)) { w = widths.get(short); const ns = Math.ceil(w / 252); for (let s = 1; s < ns && i + 1 < vars.length; s++) segs.push(vars[++i]); }
    const isDate = !x.type && DATES.has(x.ftype), isDT = !x.type && x.ftype === DT, str = x.type > 0;
    const o = { name: names.get(short) || short, label: x.label, type: str || isDate || isDT ? 'str' : 'num', dec: Math.min(x.dec, 6), measure: str || isDate || isDT ? 'nominal' : x.measure || 'scale', values: {}, missing: [], mrange: null };
    if (!str && !isDate && !isDT) { const m = x.miss.map(a => a[0]); if (x.nm < 0) { o.mrange = [m[0] < -1e300 ? -Infinity : m[0], m[1] > 1e300 ? Infinity : m[1]]; if (m.length > 2) o.missing = [m[2]]; } else o.missing = m; } else if (str) o.missing = x.miss.map(a => S(a[1]));
    for (const [at, L] of labs) if (at === x.at) for (const [f, b, l] of L) o.values[str ? S(b) : f] = S(l);
    outV.push(o);
    getters.push(str ? r => { const bytes = []; segs.forEach(g => { const nb = Math.ceil(g.type / 8); let c = 0; for (let k = 0; k < nb; k++) for (const ch of raw8(cells[r + g.at + k])) if (c++ < (segs.length > 1 ? Math.min(255, g.type) : g.type)) bytes.push(ch); }); const s = S(new Uint8Array(bytes)); return s === '' ? null : s; } : isDate || isDT ? r => { const n = num(cells[r + x.at]); return n === null ? null : iso(n, isDT); } : r => num(cells[r + x.at]));
  }
  const rows = []; for (let r = 0; r < N; r++) rows.push(getters.map(g => g(r * W)));
  outV.forEach((o, j) => { if (o.mrange) { const s = new Set(o.missing); rows.forEach(r => { if (r[j] !== null && r[j] >= o.mrange[0] && r[j] <= o.mrange[1]) s.add(r[j]); }); o.missing = [...s]; } delete o.mrange; });
  return { vars: outV, rows };
}

export function writeSav({ vars, rows }) {
  const enc = new TextEncoder(), parts = []; let size = 0; const push = b => { parts.push(b); size += b.length; };
  const i32 = (...a) => { const d = new DataView(new ArrayBuffer(4 * a.length)); a.forEach((x, i) => d.setInt32(4 * i, x, true)); push(new Uint8Array(d.buffer)); }, f64 = x => { const d = new DataView(new ArrayBuffer(8)); d.setFloat64(0, x, true); push(new Uint8Array(d.buffer)); };
  const fix = (b, n) => { const o = new Uint8Array(n).fill(32); o.set(b.subarray(0, n)); return o; }, cut = (s, n) => { let b = enc.encode(s); while (b.length > n) { s = s.slice(0, -1); b = enc.encode(s); } return b; }, txt = (s, n) => push(fix(cut(s, n), n));
  const W = vars.map((v, j) => (v.type === 'num' ? 0 : Math.min(255, Math.max(1, ...rows.map(r => (r[j] === null ? 0 : enc.encode(String(r[j])).length)))))), slots = W.map(w => (w ? Math.ceil(w / 8) : 1)), at = []; let acc = 0; slots.forEach(s => { at.push(acc); acc += s; });
  txt('$FL2', 4); txt('@(#) SPSS DATA FILE Satiti Klong', 60); i32(2, acc, 0, 0, rows.length); f64(100); const d = new Date(), mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()], z = n => String(n).padStart(2, '0');
  txt(`${z(d.getDate())} ${mon} ${z(d.getFullYear() % 100)}`, 9); txt(`${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`, 8); txt('', 64); push(new Uint8Array(3));
  vars.forEach((v, j) => {
    const L = v.label ? cut(v.label, 252) : null, w = W[j], miss = v.type === 'num' ? v.missing.slice(0, 3).map(Number) : [], f = w ? 1 << 16 | w << 8 : 5 << 16 | 8 + (v.dec || 0) << 8 | (v.dec || 0);
    i32(2, w, L ? 1 : 0, miss.length, f, f); txt('V' + (j + 1), 8); if (L) { i32(L.length); push(fix(L, Math.ceil(L.length / 4) * 4)); } miss.forEach(f64); for (let k = 1; k < slots[j]; k++) { i32(2, -1, 0, 0, 0, 0); txt('', 8); }
  });
  vars.forEach((v, j) => { const e = Object.entries(v.values).filter(([k]) => v.type === 'num' ? k !== '' && isFinite(k) : enc.encode(k).length <= 8 && W[j] <= 8); if (!e.length) return; i32(3, e.length); for (const [k, l] of e) { if (W[j]) txt(k, 8); else f64(+k); const b = cut(l, 120), n = Math.ceil((b.length + 1) / 8) * 8 - 1; push(new Uint8Array([b.length])); push(fix(b, n)); } i32(4, 1, at[j] + 1); });
  i32(7, 3, 4, 8, 20, 0, 0, -1, 1, 1, 2, 65001); i32(7, 4, 8, 3); f64(SYSMIS); f64(Number.MAX_VALUE); f64(-Number.MAX_VALUE);
  i32(7, 11, 4, vars.length * 3); vars.forEach((v, j) => i32({ nominal: 1, ordinal: 2, scale: 3 }[v.measure] || 1, 10, W[j] ? 0 : 1));
  const ln = enc.encode(vars.map((v, j) => `V${j + 1}=${v.name}`).join('\t')); i32(7, 13, 1, ln.length); push(ln); i32(7, 20, 1, 5); push(enc.encode('UTF-8')); i32(999, 0);
  const body = new Uint8Array(rows.length * acc * 8).fill(32), dv = new DataView(body.buffer); rows.forEach((r, i) => vars.forEach((v, j) => { const o = (i * acc + at[j]) * 8; if (W[j]) { if (r[j] !== null) body.set(cut(String(r[j]), W[j]), o); } else dv.setFloat64(o, r[j] === null ? SYSMIS : r[j], true); })); push(body);
  const out = new Uint8Array(size); let p = 0; for (const a of parts) { out.set(a, p); p += a.length; } return out;
}
