// อ่านและเขียนไฟล์ zip (โครงของ .xlsx และ .docx) ด้วยความสามารถในเบราว์เซอร์ ไม่ใช้ไลบรารีภายนอก
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = b => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
const enc = new TextEncoder();
const LIMIT = 300e6;
export async function inflate(bytes, kind = 'deflate-raw') {
  const rd = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(kind)).getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > LIMIT) { rd.cancel(); throw new Error('ไฟล์ใหญ่เกินไป'); } parts.push(value); }
  const out = new Uint8Array(n); let p = 0; for (const a of parts) { out.set(a, p); p += a.length; } return out;
}
export function unzip(u8) {
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); let e = u8.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('ไฟล์เสียหรือไม่ใช่ไฟล์ Excel (.xlsx)');
  const files = new Map(); let p = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i > 0; i--) {
    const nl = v.getUint16(p + 28, true), name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
    files.set(name, { method: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), at: v.getUint32(p + 42, true) });
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return { names: [...files.keys()], async text(name) {
    const f = files.get(name); if (!f) return null;
    const s = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true), raw = u8.subarray(s, s + f.size);
    return new TextDecoder().decode(f.method ? await inflate(raw) : raw);
  } };
}
export function zip(files) { // {ชื่อ: string | Uint8Array}
  const parts = [], dir = []; let at = 0;
  for (const [name, c] of Object.entries(files)) {
    const nm = enc.encode(name), data = typeof c === 'string' ? enc.encode(c) : c, h = new DataView(new ArrayBuffer(30)), crc = crc32(data);
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nm.length, true);
    const d = new DataView(new ArrayBuffer(46)); d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x800, true); d.setUint16(14, 0x21, true); d.setUint32(16, crc, true); d.setUint32(20, data.length, true); d.setUint32(24, data.length, true); d.setUint16(28, nm.length, true); d.setUint32(42, at, true);
    parts.push(new Uint8Array(h.buffer), nm, data); dir.push(new Uint8Array(d.buffer), nm); at += 30 + nm.length + data.length;
  }
  const size = dir.reduce((s, x) => s + x.length, 0), e = new DataView(new ArrayBuffer(22)), n = Object.keys(files).length;
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
  const all = [...parts, ...dir, new Uint8Array(e.buffer)], out = new Uint8Array(at + size + 22); let p = 0; for (const a of all) { out.set(a, p); p += a.length; } return out;
}
