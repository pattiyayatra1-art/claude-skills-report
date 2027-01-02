// ข้อมูลตัวอย่างที่สมมุติขึ้น: แบบสอบถามร้านกาแฟ 150 ชุด สุ่มจากค่าตั้งต้นคงที่ จึงได้ชุดเดิมทุกครั้ง
import { newVar } from './data.js';
export function sampleData() {
  let s = 20269; const u = () => { s = (s * 48271) % 2147483647; return s / 2147483647; }, z = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()), pick = w => { let r = u(), i = 0; while (r > w[i] && i < w.length - 1) r -= w[i++]; return i + 1; }, L = x => Math.max(1, Math.min(5, Math.round(x)));
  const agree = { 1: 'น้อยที่สุด', 2: 'น้อย', 3: 'ปานกลาง', 4: 'มาก', 5: 'มากที่สุด' }, N = (n, l, v) => newVar(n, { label: l, values: v, measure: 'nominal' }), q = (n, l) => newVar(n, { label: l, values: { ...agree }, measure: 'ordinal' });
  const vars = [newVar('id', { label: 'ลำดับ' }), N('sex', 'เพศ', { 1: 'ชาย', 2: 'หญิง' }), newVar('age', { label: 'อายุ (ปี)' }), newVar('edu', { label: 'ระดับการศึกษา', measure: 'ordinal', values: { 1: 'ต่ำกว่าปริญญาตรี', 2: 'ปริญญาตรี', 3: 'สูงกว่าปริญญาตรี' } }), newVar('income', { label: 'รายได้ต่อเดือน (บาท)' }),
    q('p1', 'รสชาติกาแฟ'), q('p2', 'ความหลากหลายของเมนู'), q('p3', 'คุณภาพวัตถุดิบ'), q('s1', 'พนักงานสุภาพ'), q('s2', 'บริการรวดเร็ว'), q('s3', 'ทำรายการถูกต้อง'), q('a1', 'บรรยากาศร้าน'), q('a2', 'ความสะอาด'), q('a3', 'ที่นั่งเพียงพอ'),
    newVar('sat', { label: 'ความพึงพอใจรวม (0–100)' }), N('again', 'กลับมาซื้อซ้ำ', { 0: 'ไม่แน่ใจ', 1: 'กลับมาแน่นอน' }), newVar('before', { label: 'คะแนนก่อนปรับปรุงร้าน' }), newVar('after', { label: 'คะแนนหลังปรับปรุงร้าน' }), N('ch1', 'รู้จักจาก Facebook', { 0: 'ไม่เลือก', 1: 'เลือก' }), N('ch2', 'รู้จักจาก TikTok', { 0: 'ไม่เลือก', 1: 'เลือก' }), N('ch3', 'เพื่อนแนะนำ', { 0: 'ไม่เลือก', 1: 'เลือก' })];
  const rows = [];
  for (let i = 1; i <= 150; i++) {
    const sex = pick([0.42, 0.58]), edu = pick([0.28, 0.5, 0.22]), age = Math.max(18, Math.min(60, Math.round(28 + 8 * z()))), inc = Math.max(8000, Math.round((14000 + 6500 * (edu - 1) + 350 * (age - 20) + 5000 * z()) / 500) * 500), P = z(), V = 0.35 * P + 0.94 * z(), A = 0.25 * P + 0.97 * z(), it = (b, f) => L(b + 0.72 * f + 0.55 * z()), p = [it(3.9, P), it(3.5, P), it(3.8, P)], v = [it(4.05 + 0.2 * (sex - 1), V), it(3.45, V), it(3.95, V)], a = [it(3.8, A), it(4.1, A), it(3.05, A)], m = x => (x[0] + x[1] + x[2]) / 3, sat = Math.max(20, Math.min(100, Math.round(4 + 9 * m(p) + 7 * m(v) + 2.5 * m(a) + 2.6 * (edu - 1) + 6 * z()))), pre = Math.max(20, Math.min(95, Math.round(61 + 9 * z()))), row = [i, sex, age, edu, inc, ...p, ...v, ...a, sat, +(u() < 1 / (1 + Math.exp(-(sat - 74) / 7))), pre, Math.min(100, Math.round(pre + 5 + 6 * z())), +(u() < 0.56), +(u() < 0.47), +(u() < 0.38)];
    if (u() < 0.05) row[4] = null; if (u() < 0.03) row[5 + Math.floor(u() * 9)] = null; rows.push(row);
  }
  return { name: 'ตัวอย่าง: แบบสอบถามร้านกาแฟ', vars, rows };
}
