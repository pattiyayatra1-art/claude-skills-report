// สถานะของแอป เลิกทำ/ทำซ้ำ และบันทึกอัตโนมัติในเครื่อง
import { compile, newVar } from './data.js';
export const S = { ds: null, out: [], past: [], future: [], sample: false };
const subs = new Set(), uid = () => Math.random().toString(36).slice(2, 10); let cache = null, timer;
export const onChange = f => subs.add(f);
export const withIds = ds => { ds.vars.forEach(v => { v.id ||= uid(); }); ds.filter ||= ''; return ds; };
export function emit(w) { cache = null; subs.forEach(f => f(w)); clearTimeout(timer); timer = setTimeout(persist, 500); }
// แก้ข้อมูล: fn ได้สำเนา (ตัวแปรคัดลอกแล้ว ส่วนแถวต้องสร้างใหม่ก่อนแก้) คืน false เพื่อยกเลิก
export function mutate(fn) {
  const d = { ...S.ds, vars: S.ds.vars.map(v => ({ ...v, values: { ...v.values }, missing: [...v.missing] })), rows: S.ds.rows.slice() }; if (fn(d) === false) return null;
  let note = null; if (d.filter) try { compile(d.filter, d.vars); } catch { d.filter = ''; note = 'ยกเลิกเงื่อนไขคัดเลือก เพราะตัวแปรในเงื่อนไขเปลี่ยนไป'; }
  S.past.push(S.ds); if (S.past.length > 60) S.past.shift(); S.future = []; S.ds = withIds(d); emit('data'); return note || true;
}
export const load = (ds, sample = false) => { if (S.ds) { S.past.push(S.ds); S.future = []; } S.ds = withIds(ds); S.sample = sample; emit('data'); };
export function undo() { if (!S.past.length) return false; S.future.push(S.ds); S.ds = S.past.pop(); emit('data'); return true; }
export function redo() { if (!S.future.length) return false; S.past.push(S.ds); S.ds = S.future.pop(); emit('data'); return true; }
export function active() { // ข้อมูลหลังผ่านเงื่อนไขคัดเลือก
  if (cache) return cache; const { ds } = S; if (!ds.filter) return (cache = { ds, out: null }); const f = compile(ds.filter, ds.vars), out = new Set(), rows = ds.rows.filter((r, i) => (f(r) ? true : (out.add(i), false))); return (cache = { ds: { ...ds, rows }, out });
}
export const blank = () => ({ name: 'ข้อมูลใหม่', vars: [newVar('V1')], rows: [], filter: '' });
const db = () => new Promise((ok, no) => { const r = indexedDB.open('satiti-klong', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
export const saved = { ok: null };
async function persist() { try { const d = await db(); await new Promise((ok, no) => { const t = d.transaction('s', 'readwrite'); t.objectStore('s').put({ ds: S.ds, out: S.out, sample: S.sample }, 'now'); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); }); d.close(); saved.ok = true; } catch { saved.ok = false; } subs.forEach(f => f('saved')); }
export async function restore() { try { const d = await db(), v = await new Promise((ok, no) => { const r = d.transaction('s').objectStore('s').get('now'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); d.close(); if (!v?.ds?.vars) return false; S.ds = withIds(v.ds); S.out = v.out || []; S.sample = !!v.sample; return true; } catch { return false; } }
addEventListener('pagehide', () => { clearTimeout(timer); if (S.ds) persist(); });
