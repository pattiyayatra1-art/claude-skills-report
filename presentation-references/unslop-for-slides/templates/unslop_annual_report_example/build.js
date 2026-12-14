// สรุปรายงานประจำปี 2568 ของ Supalai — รุ่น "unslop" (ปรับตามสกิล heydamir/unslop CC BY 4.0 ให้เข้ากับสไลด์)
// Direction — Product: สรุปรายงานประจำปีของผู้พัฒนาอสังหาฯ ไทย สำหรับผู้บริหาร/นักลงทุน
//   Character: เรียบ แม่นยำ อบอุ่นเล็กน้อย (เหมือนรายงานประจำปีที่พิมพ์) · World: กระดาษ หมึก แบบก่อสร้าง
//   Moments: ตัวเลขใหญ่แบบสิ่งพิมพ์ + กราฟที่ใช้สีเน้นเพียงจุดเดียว · Signature: เส้นบอกขนาด (dimension line) แบบแปลนสถาปัตย์
// ข้อมูลทุกตัวมาจากเอกสารบริษัท/ตลท. (ดูหน้า 12); ค่าที่คำนวณเองติดป้าย "คำนวณโดยผู้จัดทำ"
const pptxgen = require('pptxgenjs');

const OUT = process.argv[2] || 'deck2.pptx';
const FONT = 'Leelawadee UI', NUM = 'Cambria';
// ramp อุ่นเดียว: กระดาษ → หมึก; accent เดียว = อิฐ (วัสดุของงานก่อสร้าง)
const C = { paper: 'F7F4EE', ink: '1F1B16', ink2: '5E554A', muted: '756C60', hair: 'D9D2C5', neutral: 'C9C0B1', accent: 'B4452A',
  dInk: '1B1814', dText: 'EFE9DE', dSub: 'AAA398', dMuted: '8A847A', dHair: '3D372F', white: 'FFFFFF' };

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE';
pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
pres.title = 'สรุปรายงานประจำปี 2568 — Supalai';
const W = 13.333, M = 0.6, CW = W - 2 * M;

const T = (s, text, o) => s.addText(text, Object.assign({ fontFace: FONT, isTextBox: true, margin: 0, color: C.ink, valign: 'top', fontSize: 16 }, o));
// ตัวเลขใหญ่ (Cambria = เลขตัวสูงเท่ากัน) ; unit = ข้อความไทยกำกับ
const N = (s, text, o) => T(s, text, Object.assign({ fontFace: NUM, wrap: false }, o));
const NU = (s, num, unit, o, nSize, uSize, uCol) => s.addText([{ text: num, options: { fontFace: NUM, fontSize: nSize, color: o.color || C.ink } }, { text: unit ? ' ' + unit : '', options: { fontFace: FONT, fontSize: uSize || 14, color: uCol || C.ink2 } }], Object.assign({ isTextBox: true, margin: 0, valign: 'middle', wrap: false }, o));
const hair = (s, x, y, w, name, col) => s.addShape(pres.ShapeType.line, { x, y, w, h: 0, line: { color: col || C.hair, width: 0.75 }, objectName: name });
const vhair = (s, x, y, h, name, col) => s.addShape(pres.ShapeType.line, { x, y, w: 0, h, line: { color: col || C.hair, width: 0.75 }, objectName: name });
const rect = (s, o) => s.addShape(pres.ShapeType.rect, Object.assign({ line: { type: 'none' } }, o));
// เส้นบอกขนาดแบบแปลน: เส้นยาว + ขีดปลายสองข้าง + ป้ายตรงกลาง (signature ของเดคนี้)
function dim(s, x1, x2, y, label, name, col, textCol, labelBelow) {
  col = col || C.ink2; textCol = textCol || C.muted;
  s.addShape(pres.ShapeType.line, { x: x1, y, w: x2 - x1, h: 0, line: { color: col, width: 0.75 }, objectName: name + ' line' });
  s.addShape(pres.ShapeType.line, { x: x1, y: y - 0.09, w: 0, h: 0.18, line: { color: col, width: 0.75 }, objectName: name + ' tick L' });
  s.addShape(pres.ShapeType.line, { x: x2, y: y - 0.09, w: 0, h: 0.18, line: { color: col, width: 0.75 }, objectName: name + ' tick R' });
  const cx = (x1 + x2) / 2, lw = Math.max(x2 - x1, 3.2);
  T(s, label, { x: cx - lw / 2, y: labelBelow ? y + 0.1 : y - 0.36, w: lw, h: 0.28, fontSize: 12, color: textCol, align: 'center', valign: labelBelow ? 'top' : 'bottom', objectName: name + ' label' });
}
const tag = (s, num, label, dark) => T(s, num + ' · ' + label, { x: M, y: 0.3, w: 7, h: 0.3, fontSize: 12, color: dark ? C.dSub : C.muted, valign: 'middle', objectName: 'Tag label' });
const title = (s, l1, l2) => s.addText([{ text: l1, options: { breakLine: true } }, { text: l2 }], { placeholder: 'title' });
const note = (s, text, dark) => T(s, text, { x: M, y: 6.62, w: CW, h: 0.34, fontSize: 11, color: dark ? C.dMuted : C.muted, objectName: 'Source' });
const SRC = { set: 'แจ้ง ตลท. SPL.032/2026 (24 ก.พ. 2569)', news: 'ข่าวบริษัท 24 ก.พ. 2569', opp: 'Oppday 4Q2025 (27 ก.พ. 2569)', ir: 'investor.supalai.com › Financial Highlights', one: 'รายงาน 56-1 One Report 2568' };
const BAR = { catAxisLabelFontFace: FONT, valAxisLabelFontFace: FONT, dataLabelFontFace: FONT, legendFontFace: FONT, valGridLine: { style: 'none' }, valAxisHidden: true, catAxisLineShow: false, showTitle: false, catAxisLabelColor: C.ink, dataLabelColor: C.ink, legendColor: C.ink };
// แถว ledger: ป้าย + ตัวเลขชิดขวา + หมายเหตุใต้ป้าย ; คั่นด้วยเส้นบาง
function ledger(s, x, y, w, rowH, rows, key, numW) {
  numW = numW || 2.7;
  rows.forEach(([lab, sub, num, unit, col], i) => {
    const yy = y + i * rowH, k = key + ' ' + (i + 1);
    hair(s, x, yy, w, k + ' rule');
    T(s, lab, { x, y: yy + 0.14, w: w - numW - 0.2, h: 0.34, fontSize: 16, color: C.ink, objectName: k + ' label' });
    if (sub) T(s, sub, { x, y: yy + 0.5, w: w - numW - 0.2, h: 0.3, fontSize: 13, color: C.muted, objectName: k + ' note' });
    NU(s, num, unit, { x: x + w - numW, y: yy + 0.06, w: numW, h: rowH - 0.14, align: 'right', color: col || C.ink }, 38, 14);
  });
  hair(s, x, y + rows.length * rowH, w, key + ' rule end');
}

(async () => {
  const ph = (o) => ({ placeholder: { options: Object.assign({ fontFace: FONT, margin: 0, align: 'left' }, o), text: '' } });
  const right = (col) => ({ text: { text: 'Supalai · สรุปรายงานประจำปี 2568', options: { x: W - M - 4.2, y: 0.3, w: 4.2, h: 0.3, fontFace: FONT, fontSize: 12, color: col, align: 'right', valign: 'middle', margin: 0 } } });
  const foot = (col) => ({ text: { text: 'จัดทำโดยผู้ใช้จากเอกสารสาธารณะของบริษัทและ ตลท. · ไม่ใช่เอกสารทางการของบริษัท', options: { x: M, y: 7.04, w: 9.6, h: 0.26, fontFace: FONT, fontSize: 10, color: col, margin: 0 } } });
  const rule = (col) => ({ line: { x: M, y: 0.7, w: CW, h: 0, line: { color: col, width: 0.75 } } });
  pres.defineSlideMaster({ title: 'PLAIN_INK', background: { color: C.dInk }, objects: [] });
  pres.defineSlideMaster({ title: 'CONTENT', background: { color: C.paper }, objects: [rule(C.hair), right(C.muted), ph({ name: 'title', type: 'title', x: M, y: 0.88, w: 12.1, h: 1.3, fontSize: 36, bold: false, color: C.ink, valign: 'top' }), foot(C.muted)], slideNumber: { x: W - M - 0.8, y: 7.04, w: 0.8, h: 0.26, fontFace: FONT, fontSize: 10, color: C.muted, align: 'right' } });
  pres.defineSlideMaster({ title: 'CONTENT_INK', background: { color: C.dInk }, objects: [rule(C.dHair), right(C.dMuted), ph({ name: 'title', type: 'title', x: M, y: 0.88, w: 12.1, h: 1.3, fontSize: 36, bold: false, color: C.dText, valign: 'top' }), foot(C.dMuted)], slideNumber: { x: W - M - 0.8, y: 7.04, w: 0.8, h: 0.26, fontFace: FONT, fontSize: 10, color: C.dMuted, align: 'right' } });
  const yrs = ['2564', '2565', '2566', '2567', '2568'];

  // ===== 1 ปก (พื้นหมึกเรียบ ไม่มีภาพประกอบ) =====
  let s = pres.addSlide({ masterName: 'PLAIN_INK' });
  T(s, 'Supalai · รายงานประจำปี 2568', { x: 0.8, y: 1.3, w: 6.5, h: 0.35, fontSize: 15, color: C.dSub, objectName: 'Kicker' });
  s.addText([{ text: 'สรุปรายงาน', options: { breakLine: true } }, { text: 'ประจำปี 2568' }], { x: 0.8, y: 1.85, w: 6.8, h: 2.3, fontFace: FONT, fontSize: 60, bold: false, color: C.dText, margin: 0, valign: 'top', objectName: 'Cover title' });
  T(s, 'บมจ.ศุภาลัย', { x: 0.8, y: 4.15, w: 6.5, h: 0.5, fontSize: 26, color: C.dText, objectName: 'Cover company' });
  dim(s, 0.8, 7.0, 5.35, 'ข้อมูลปีบัญชี 2568 (1 ม.ค. – 31 ธ.ค. 2568)', 'Cover dim', C.dSub, C.dSub, true);
  vhair(s, 8.1, 1.3, 4.9, 'Cover divider', C.dHair);
  [['รายได้รวม', '24,772', 'ล้านบาท'], ['กำไรสุทธิ', '4,015', 'ล้านบาท'], ['เงินปันผลปี 2568', '1.25', 'บาท/หุ้น']].forEach(([l, n, u], i) => {
    const y = 1.3 + i * 1.65, k = 'Cover KPI ' + (i + 1);
    if (i) hair(s, 8.5, y - 0.15, 4.23, k + ' rule', C.dHair);
    T(s, l, { x: 8.5, y, w: 4.2, h: 0.3, fontSize: 14, color: C.dSub, objectName: k + ' label' });
    NU(s, n, u, { x: 8.5, y: y + 0.35, w: 4.23, h: 0.95, align: 'left', color: C.dText }, 60, 16, C.dSub);
  });
  T(s, 'จัดทำโดยผู้ใช้จากเอกสารสาธารณะของบริษัทและ ตลท. · ไม่ใช่เอกสารทางการของบริษัท', { x: 0.8, y: 6.98, w: 8, h: 0.28, fontSize: 10, color: C.dMuted, objectName: 'Source' });

  // ===== 2 สรุปผู้บริหาร =====
  s = pres.addSlide({ masterName: 'CONTENT' });
  tag(s, '01', 'สรุปผู้บริหาร', false);
  title(s, 'ปี 2568 กำไรลด 35%', 'แต่ยอดขายทรงตัวและปันผล 1.25 บาท');
  [['รายได้รวม', '24,772', 'ล้านบาท', '-23% vs ปีก่อน', C.ink], ['กำไรสุทธิ', '4,015', 'ล้านบาท', '-35% vs ปีก่อน', C.accent], ['ยอดขาย (Presales)', '26,249', 'ล้านบาท', '-2% vs ปีก่อน', C.ink], ['เงินปันผลปี 2568', '1.25', 'บาท/หุ้น', '0.55 + 0.70', C.ink]].forEach(([l, n, u, d, col], i) => {
    const y = 2.35 + i * 1.0, k = 'KPI ' + (i + 1);
    hair(s, M, y, 7.45, k + ' rule');
    T(s, l, { x: M, y: y + 0.12, w: 2.4, h: 0.76, fontSize: 16, color: C.ink2, valign: 'middle', objectName: k + ' label' });
    N(s, n, { x: 3.0, y: y + 0.08, w: 2.0, h: 0.84, fontSize: 42, color: col, align: 'right', valign: 'middle', objectName: k + ' number' });
    T(s, u, { x: 5.15, y: y + 0.12, w: 1.1, h: 0.76, fontSize: 13, color: C.muted, valign: 'middle', objectName: k + ' unit' });
    T(s, d, { x: 6.2, y: y + 0.12, w: 1.85, h: 0.76, fontSize: 13, color: C.ink2, align: 'right', valign: 'middle', objectName: k + ' delta' });
  });
  hair(s, M, 6.35, 7.45, 'KPI rule end');
  vhair(s, 8.55, 2.35, 4.0, 'Column divider');
  T(s, '3 ข้อสรุปของปี', { x: 8.95, y: 2.35, w: 3.8, h: 0.3, fontSize: 13, color: C.muted, objectName: 'Takeaway head' });
  [['ตลาดท้าทาย', 'รายได้ลดเพราะโอนคอนโดน้อยลง แต่ยอดขายลดเพียง 2%'], ['ออสเตรเลียโตแรง', 'ยอดขายราว 14,400 ล้านบาท โต 370%'], ['ปี 2569 เดินหน้า', 'ตั้งเป้ายอดขาย 30,000 ล้านบาท เปิด 28 โครงการ']].forEach(([h, d], i) => {
    const y = 2.8 + i * 1.18, k = 'Takeaway ' + (i + 1);
    hair(s, 8.95, y, 3.78, k + ' rule');
    T(s, h, { x: 8.95, y: y + 0.14, w: 3.78, h: 0.36, fontSize: 18, bold: true, objectName: k + ' head' });
    T(s, d, { x: 8.95, y: y + 0.54, w: 3.78, h: 0.6, fontSize: 14, color: C.ink2, objectName: k + ' text' });
  });
  note(s, 'ที่มา: ' + SRC.set + ' · ' + SRC.news + ' · ' + SRC.one);

  // ===== 3 รายได้ลด 23% =====
  s = pres.addSlide({ masterName: 'CONTENT' });
  tag(s, '02', 'ผลการดำเนินงาน', false);
  title(s, 'รายได้ลด 23%', 'เพราะปีนี้โอนคอนโดได้เพียง 1 โครงการ');
  N(s, '-23%', { x: M - 0.05, y: 2.1, w: 6.2, h: 2.1, fontSize: 140, color: C.accent, valign: 'middle', objectName: 'Insight number' });
  T(s, 'รายได้รวมปี 2568 เทียบปี 2567 · ต่ำสุดในรอบ 5 ปี', { x: M, y: 4.2, w: 6.3, h: 0.32, fontSize: 14, color: C.ink2, objectName: 'Insight caption' });
  const bx = 1.3, bw = 4.2;
  [['2567', 31985, C.neutral], ['2568', 24772, C.ink]].forEach(([yr, v, col], i) => {
    const y = 4.72 + i * 0.5, w = bw * v / 31985, k = 'Revenue bar ' + (i + 1);
    T(s, yr, { x: M, y, w: 0.6, h: 0.36, fontSize: 13, color: C.muted, valign: 'middle', objectName: k + ' year' });
    rect(s, { x: bx, y, w, h: 0.36, fill: { color: col }, objectName: k });
    N(s, v.toLocaleString('en-US'), { x: bx + w + 0.12, y, w: 1.0, h: 0.36, fontSize: 16, color: C.ink, valign: 'middle', objectName: k + ' value' });
  });
  dim(s, bx + bw * 24772 / 31985, bx + bw, 5.92, 'ลดลง 7,213 ล้านบาท', 'Revenue dim', C.ink2, C.muted, true);
  vhair(s, 7.1, 2.3, 4.0, 'Column divider');
  ledger(s, 7.5, 2.3, 5.23, 1.0, [['คอนโดพร้อมโอน', 'ปีก่อน 5 โครงการ', '1', 'โครงการ'], ['สัดส่วนโอนแนวราบ', 'ปีก่อน 67% ของรายได้อสังหาฯ', '79', '%'], ['อัตรากำไรขั้นต้น', 'ปีก่อน 37.7%', '34.4', '%'], ['กำไรสุทธิ', 'ปีก่อน 6,190 · ลด 35%', '4,015', 'ล้านบาท']], 'Evidence', 2.6);
  note(s, 'ที่มา: ' + SRC.set + ' · กำไรขั้นต้นจาก ' + SRC.opp + ' · ส่วนต่าง 7,213 = 31,985 − 24,772 (คำนวณโดยผู้จัดทำ)');

  // ===== 4 แนวโน้ม 5 ปี =====
  s = pres.addSlide({ masterName: 'CONTENT' });
  tag(s, '03', 'แนวโน้ม 5 ปี', false);
  title(s, 'ปี 2568 รายได้และกำไรต่ำสุด', 'ในรอบ 5 ปี หลังพีคที่ปี 2565');
  s.addChart(pres.charts.BAR, [{ name: 'รายได้รวม', labels: yrs, values: [29647, 35501, 31818, 31985, 24772] }, { name: 'กำไรสุทธิ', labels: yrs, values: [7070, 8173, 5989, 6190, 4015] }], Object.assign({}, BAR, { x: M - 0.1, y: 2.25, w: 8.1, h: 4.25, barDir: 'col', barGrouping: 'clustered', chartColors: [C.neutral, C.accent], barGapWidthPct: 50, showValue: true, dataLabelFontSize: 11, dataLabelFormatCode: '#,##0', catAxisLabelFontSize: 14, showLegend: true, legendPos: 't', legendFontSize: 13, objectName: 'Chart 1' }));
  vhair(s, 8.85, 2.3, 4.0, 'Column divider');
  ledger(s, 9.25, 2.3, 3.48, 1.33, [['อัตรากำไรสุทธิ', 'ปีก่อน 19.4%', '16.2', '%'], ['กำไรต่อหุ้น (EPS)', 'ปีก่อน 3.17 บาท', '2.09', 'บาท'], ['ค่าขายและบริหาร', 'ต่อรายได้ ปีก่อน 13.4%', '15.4', '%']], 'Metric', 1.4);
  note(s, 'หน่วย: ล้านบาท · กำไรสุทธิ = ส่วนของผู้ถือหุ้นบริษัทใหญ่ · ที่มา: ' + SRC.ir + ' · ' + SRC.set);

  // ===== 5 ยอดขาย =====
  s = pres.addSlide({ masterName: 'CONTENT' });
  tag(s, '04', 'ยอดขาย', false);
  title(s, 'ยอดขายลดเพียง 2%', 'โดยแนวราบเป็นแรงหลัก 65% ของยอดขาย');
  T(s, 'ยอดขายรายปี (ล้านบาท)', { x: M, y: 2.3, w: 5, h: 0.3, fontSize: 13, color: C.muted, objectName: 'Chart subtitle' });
  s.addChart(pres.charts.BAR, [{ name: 'ยอดขาย', labels: yrs, values: [24069, 32433, 28864, 26743, 26249] }], Object.assign({}, BAR, { x: M - 0.1, y: 2.6, w: 7.7, h: 3.9, barDir: 'col', chartColors: [C.neutral, C.neutral, C.neutral, C.neutral, C.accent], barGapWidthPct: 45, showValue: true, dataLabelFontSize: 13, dataLabelFormatCode: '#,##0', catAxisLabelFontSize: 14, showLegend: false, objectName: 'Chart 2' }));
  vhair(s, 8.45, 2.3, 4.0, 'Column divider');
  const sx = 8.85, sw = 3.88, lw = sw * 17087 / 26249;
  T(s, 'ยอดขายปี 2568 แยกตามประเภท', { x: sx, y: 2.3, w: sw, h: 0.3, fontSize: 13, color: C.muted, objectName: 'Split caption' });
  NU(s, '26,249', 'ล้านบาท', { x: sx, y: 2.65, w: sw, h: 0.9, align: 'left' }, 54, 15);
  rect(s, { x: sx, y: 3.75, w: lw, h: 0.4, fill: { color: C.ink }, objectName: 'Split bar low-rise' });
  rect(s, { x: sx + lw, y: 3.75, w: sw - lw, h: 0.4, fill: { color: C.neutral }, objectName: 'Split bar condo' });
  [['แนวราบ 65%', '17,087 ล้านบาท', sx], ['คอนโดฯ 35%', '9,162 ล้านบาท', sx + lw + 0.1]].forEach(([l, v, x], i) => {
    T(s, l, { x, y: 4.3, w: 2.0, h: 0.32, fontSize: 15, objectName: 'Split label ' + (i + 1) });
    T(s, v, { x, y: 4.64, w: 2.0, h: 0.3, fontSize: 13, color: C.ink2, objectName: 'Split value ' + (i + 1) });
  });
  hair(s, sx, 5.35, sw, 'Peak rule');
  T(s, 'สูงสุดในรอบ 5 ปี', { x: sx, y: 5.5, w: 2.2, h: 0.3, fontSize: 13, color: C.muted, objectName: 'Peak label' });
  NU(s, '32,433', 'ล้านบาท (ปี 2565)', { x: sx, y: 5.82, w: sw, h: 0.5, align: 'left' }, 24, 13);
  note(s, 'สัดส่วน 65/35 คำนวณโดยผู้จัดทำจาก 17,087 และ 9,162 ล้านบาท · ที่มา: ' + SRC.news + ' · ' + SRC.ir);

  // ===== 6 โครงการใหม่ =====
  s = pres.addSlide({ masterName: 'CONTENT' });
  tag(s, '05', 'โครงการใหม่', false);
  title(s, 'เปิดตัวโครงการใหม่ 22 โครงการ', 'มูลค่ารวม 29,470 ล้านบาท');
  N(s, '22', { x: M - 0.08, y: 2.0, w: 3.7, h: 2.7, fontSize: 190, color: C.ink, valign: 'middle', objectName: 'Hero number' });
  T(s, 'โครงการ\nเปิดตัวในปี 2568', { x: 4.05, y: 3.25, w: 2.8, h: 0.9, fontSize: 20, color: C.ink2, objectName: 'Hero caption' });
  hair(s, M, 4.95, 6.3, 'Value rule');
  NU(s, '29,470', 'ล้านบาท · มูลค่ารวมโครงการใหม่', { x: M, y: 5.1, w: 6.3, h: 0.9, align: 'left' }, 48, 15);
  vhair(s, 7.35, 2.3, 4.1, 'Column divider');
  T(s, 'ทำเลที่ทำยอดขายสูง', { x: 7.75, y: 2.3, w: 5, h: 0.3, fontSize: 13, color: C.muted, objectName: 'Region head' });
  [['ภูเก็ต', 'ภาคใต้'], ['ชลบุรี', 'ภาคตะวันออก'], ['เชียงใหม่', 'ภาคเหนือ']].forEach(([h, d], i) => {
    const y = 2.72 + i * 0.95, k = 'Region ' + (i + 1);
    hair(s, 7.75, y, 4.98, k + ' rule');
    T(s, h, { x: 7.75, y: y + 0.12, w: 3, h: 0.7, fontSize: 26, valign: 'middle', objectName: k + ' name' });
    T(s, d, { x: 10.4, y: y + 0.12, w: 2.33, h: 0.7, fontSize: 14, color: C.muted, align: 'right', valign: 'middle', objectName: k + ' text' });
  });
  hair(s, 7.75, 5.57, 4.98, 'Region rule end');
  T(s, 'ปี 2569 ขยายต่อ', { x: 7.75, y: 5.75, w: 2.4, h: 0.4, fontSize: 14, color: C.muted, valign: 'middle', objectName: 'Next label' });
  T(s, 'สุพรรณบุรี · เกาะสมุย', { x: 9.7, y: 5.75, w: 3.03, h: 0.4, fontSize: 16, align: 'right', valign: 'middle', objectName: 'Next text' });
  note(s, 'ที่มา: ' + SRC.news + ' (ภูเก็ต ชลบุรี เชียงใหม่ เป็นทำเลที่ทำยอดขายในระดับสูงตามข่าวบริษัท)');

  // ===== 7 ออสเตรเลีย =====
  s = pres.addSlide({ masterName: 'CONTENT' });
  tag(s, '06', 'ลงทุนต่างประเทศ', false);
  title(s, 'ยอดขายออสเตรเลียโต 370%', 'เป็น 667 ล้านดอลลาร์ออสเตรเลีย');
  N(s, '+370%', { x: M - 0.05, y: 2.1, w: 6.2, h: 1.9, fontSize: 130, color: C.accent, valign: 'middle', objectName: 'Growth number' });
  T(s, '667 ล้านดอลลาร์ออสเตรเลีย (≈ 14,400 ล้านบาท)\nเทียบ 142 ล้านดอลลาร์ฯ ในปี 2567', { x: M, y: 4.05, w: 6.2, h: 0.8, fontSize: 16, color: C.ink2, objectName: 'Growth detail' });
  T(s, 'ยอดขายออสเตรเลีย (ล้านดอลลาร์ออสเตรเลีย ตามสัดส่วนถือหุ้น)', { x: 7.35, y: 2.3, w: 5.4, h: 0.3, fontSize: 13, color: C.muted, objectName: 'Chart subtitle' });
  s.addChart(pres.charts.BAR, [{ name: 'ยอดขาย', labels: ['2567', '2568'], values: [142, 667] }], Object.assign({}, BAR, { x: 7.25, y: 2.6, w: 5.5, h: 2.5, barDir: 'col', chartColors: [C.neutral, C.ink], barGapWidthPct: 80, showValue: true, dataLabelFontSize: 16, dataLabelFontBold: true, catAxisLabelFontSize: 15, showLegend: false, objectName: 'Chart 3' }));
  hair(s, M, 5.3, CW, 'Stats rule');
  [['25', 'โครงการ'], ['4', 'รัฐ'], ['6', 'เมือง'], ['176,500', 'ล้านบาท มูลค่าโครงการ']].forEach(([n, l], i) => {
    const xs = [M, M + 2.3, M + 4.6, M + 6.9], k = 'Stat ' + (i + 1);
    if (i) vhair(s, xs[i] - 0.25, 5.5, 0.85, k + ' divider');
    N(s, n, { x: xs[i], y: 5.45, w: 2.2, h: 0.6, fontSize: 36, color: C.ink, valign: 'middle', objectName: k + ' number' });
    T(s, l, { x: xs[i], y: 6.05, w: 3.4, h: 0.3, fontSize: 13, color: C.muted, objectName: k + ' label' });
  });
  note(s, 'ตัวเลขตามสัดส่วนการถือหุ้นของ Supalai (ไม่รวมในยอดขาย 26,249 ล้านบาท = แนวราบ 17,087 + คอนโด 9,162) · จำนวนโครงการ/มูลค่า ณ ก.พ. 2569 · ที่มา: ' + SRC.opp);

  // ===== 8 ฐานะการเงิน =====
  s = pres.addSlide({ masterName: 'CONTENT' });
  tag(s, '07', 'ฐานะการเงิน', false);
  title(s, 'ทุนกว่าครึ่งของสินทรัพย์', 'แต่ net gearing สูงขึ้นเป็น 62%');
  const tw = CW, dw = tw * 44499 / 99285;
  T(s, 'หนี้สินรวม  44,499', { x: M, y: 2.28, w: 4, h: 0.3, fontSize: 14, color: C.ink2, objectName: 'Debt label' });
  T(s, 'ส่วนของผู้ถือหุ้น  54,786', { x: M + dw, y: 2.28, w: tw - dw, h: 0.3, fontSize: 14, align: 'right', objectName: 'Equity label' });
  rect(s, { x: M, y: 2.65, w: dw, h: 0.5, fill: { color: C.neutral }, objectName: 'Structure debt' });
  rect(s, { x: M + dw, y: 2.65, w: tw - dw, h: 0.5, fill: { color: C.ink }, objectName: 'Structure equity' });
  dim(s, M, M + tw, 3.5, 'สินทรัพย์รวม 99,285 ล้านบาท', 'Assets dim', C.ink2, C.muted, true);
  N(s, '62%', { x: M - 0.05, y: 4.1, w: 4.6, h: 1.7, fontSize: 120, color: C.accent, valign: 'middle', objectName: 'Gearing number' });
  T(s, 'Net gearing · ปีก่อน 54%\n(ขยายการลงทุน)', { x: M, y: 5.85, w: 4.6, h: 0.6, fontSize: 15, color: C.ink2, objectName: 'Gearing caption' });
  vhair(s, 5.6, 4.1, 2.3, 'Column divider');
  ledger(s, 6.0, 4.0, 6.73, 0.8, [['สินทรัพย์รวม', 'ปีก่อน 96,231 ล้านบาท', '99,285', ''], ['ต้นทุนการเงินเฉลี่ย', 'ณ 31 ธ.ค. 2568', '2.17', '%'], ['มูลค่าตามบัญชี/หุ้น', 'ปีก่อน 27.76 บาท', '28.05', 'บาท']], 'Tile', 2.5);
  note(s, 'ส่วนของผู้ถือหุ้น ≈ 55% ของสินทรัพย์ (คำนวณโดยผู้จัดทำ) · ที่มา: ' + SRC.ir + ' · ' + SRC.set);

  // ===== 9 Backlog =====
  s = pres.addSlide({ masterName: 'CONTENT' });
  tag(s, '08', 'ยอดขายรอรับรู้รายได้', false);
  title(s, 'Backlog 13,566 ล้านบาท', 'ส่วนใหญ่จะรับรู้รายได้ในปี 2569');
  N(s, '13,566', { x: M + 0.02, y: 2.1, w: 5.6, h: 1.4, fontSize: 96, color: C.ink, valign: 'middle', objectName: 'Backlog number' });
  T(s, 'ล้านบาท ณ 31 ธ.ค. 2568', { x: M, y: 3.5, w: 5, h: 0.4, fontSize: 18, color: C.ink2, objectName: 'Backlog label' });
  [['54%', 'จะรับรู้ในปี 2569 (7,345 ÷ 13,566)'], ['27%', 'ของเป้ารายได้ปี 2569 (7,345 ÷ 27,000)']].forEach(([n, d], i) => {
    const y = 4.3 + i * 1.05, k = 'Calc ' + (i + 1);
    hair(s, M, y, 5.4, k + ' rule');
    N(s, n, { x: M, y: y + 0.08, w: 1.9, h: 0.85, fontSize: 44, color: C.ink, valign: 'middle', objectName: k + ' number' });
    T(s, d, { x: M + 2.05, y: y + 0.08, w: 3.35, h: 0.85, fontSize: 14, color: C.ink2, valign: 'middle', objectName: k + ' text' });
  });
  hair(s, M, 6.4, 5.4, 'Calc rule end');
  vhair(s, 6.5, 2.3, 4.1, 'Column divider');
  T(s, 'Backlog แยกตามปีที่รับรู้รายได้ (ล้านบาท)', { x: 6.9, y: 2.3, w: 5.8, h: 0.3, fontSize: 13, color: C.muted, objectName: 'Chart subtitle' });
  s.addChart(pres.charts.BAR, [{ name: 'Backlog', labels: ['2569', '2570', '2571', '2572'], values: [7345, 711, 3782, 1728] }], Object.assign({}, BAR, { x: 6.8, y: 2.6, w: 5.95, h: 3.85, barDir: 'col', chartColors: [C.accent, C.neutral, C.neutral, C.neutral], barGapWidthPct: 45, showValue: true, dataLabelFontSize: 14, dataLabelFormatCode: '#,##0', catAxisLabelFontSize: 14, showLegend: false, objectName: 'Chart 4' }));
  note(s, 'ร้อยละคำนวณโดยผู้จัดทำ · ผลรวม 4 แท่ง = 13,566 ตรงกับยอดรวม · ที่มา: ' + SRC.opp + ' · ' + SRC.news);

  // ===== 10 เงินปันผล =====
  s = pres.addSlide({ masterName: 'CONTENT' });
  tag(s, '09', 'เงินปันผล', false);
  title(s, 'ปันผลปี 2568 หุ้นละ 1.25 บาท', 'ลดจาก 1.45 บาทที่จ่ายต่อเนื่อง 3 ปีก่อนหน้า');
  [['0.55', 'ระหว่างกาล\n(จ่ายแล้ว)', M, C.ink], ['0.70', 'งวด 6 เดือนหลัง\n(จ่าย 19 พ.ค. 2569)', M + 2.55, C.ink], ['1.25', 'รวมทั้งปี\n(บาท/หุ้น)', M + 5.1, C.accent]].forEach(([n, l, x, col], i) => {
    const k = 'Div ' + (i + 1);
    N(s, n, { x, y: 2.25, w: 2.3, h: 1.1, fontSize: 66, color: col, valign: 'middle', objectName: k + ' number' });
    T(s, l, { x, y: 3.4, w: 2.4, h: 0.6, fontSize: 13, color: C.muted, objectName: k + ' label' });
  });
  N(s, '+', { x: M + 2.1, y: 2.25, w: 0.4, h: 1.1, fontSize: 36, color: C.muted, align: 'center', valign: 'middle', objectName: 'Plus sign' });
  N(s, '=', { x: M + 4.65, y: 2.25, w: 0.4, h: 1.1, fontSize: 36, color: C.muted, align: 'center', valign: 'middle', objectName: 'Equals sign' });
  [['ขึ้นเครื่องหมาย XD', '6 พ.ค. 2569'], ['กำหนดสิทธิ (Record date)', '7 พ.ค. 2569'], ['วันจ่ายเงินปันผล', '19 พ.ค. 2569']].forEach(([l, d], i) => {
    const y = 4.4 + i * 0.66, k = 'Date ' + (i + 1);
    hair(s, M, y, 7.3, k + ' rule');
    T(s, l, { x: M, y: y + 0.08, w: 4, h: 0.5, fontSize: 15, color: C.ink2, valign: 'middle', objectName: k + ' label' });
    N(s, d, { x: M + 4, y: y + 0.08, w: 3.3, h: 0.5, fontSize: 18, align: 'right', valign: 'middle', objectName: k + ' value' });
  });
  hair(s, M, 6.38, 7.3, 'Date rule end');
  vhair(s, 8.3, 2.3, 4.1, 'Column divider');
  T(s, 'เงินปันผลต่อหุ้นรายปี (บาท)', { x: 8.7, y: 2.3, w: 4.0, h: 0.3, fontSize: 13, color: C.muted, objectName: 'Chart subtitle' });
  s.addChart(pres.charts.BAR, [{ name: 'ปันผล/หุ้น', labels: yrs, values: [1.25, 1.45, 1.45, 1.45, 1.25] }], Object.assign({}, BAR, { x: 8.6, y: 2.6, w: 4.15, h: 3.2, barDir: 'col', chartColors: [C.neutral, C.neutral, C.neutral, C.neutral, C.accent], barGapWidthPct: 40, showValue: true, dataLabelFontSize: 14, dataLabelFormatCode: '0.00', catAxisLabelFontSize: 13, showLegend: false, objectName: 'Chart 5' }));
  T(s, 'ปันผลราว 60% ของ EPS 2.09 บาท (คำนวณ)', { x: 8.7, y: 5.95, w: 4.05, h: 0.4, fontSize: 13, color: C.muted, objectName: 'Payout note' });
  note(s, 'ที่มา: ' + SRC.news + ' · ' + SRC.ir + ' (ปีที่แสดงเป็น พ.ศ.)');

  // ===== 11 เป้าหมายปี 2569 =====
  s = pres.addSlide({ masterName: 'CONTENT' });
  tag(s, '10', 'เป้าหมายปี 2569', false);
  title(s, 'ปี 2569 ตั้งเป้ายอดขาย 30,000 ล้านบาท', 'เปิดตัว 28 โครงการ ครอบคลุมกว่า 30 จังหวัด');
  [['ยอดขาย (ล้านบาท)', 26249, 30000, '+14% (คำนวณ)', 2.3], ['รายได้ (ล้านบาท)', 24772, 27000, '+9% (คำนวณ)', 4.2]].forEach(([l, a, b, g, y0], i) => {
    const k = 'Target ' + (i + 1), sc = 4.9 / 30000, x0 = 1.75;
    T(s, l, { x: M, y: y0, w: 4, h: 0.32, fontSize: 15, color: C.ink2, objectName: k + ' label' });
    T(s, g, { x: 5.9, y: y0, w: 2.15, h: 0.32, fontSize: 13, color: C.muted, align: 'right', objectName: k + ' growth' });
    [['2568', a, C.neutral, C.ink], ['เป้า 2569', b, C.ink, i === 0 ? C.accent : C.ink]].forEach(([yr, v, col, vc], j) => {
      const y = y0 + 0.5 + j * 0.55, w = v * sc, kk = k + ' bar ' + (j + 1);
      T(s, yr, { x: M, y, w: 1.1, h: 0.42, fontSize: 13, color: C.muted, valign: 'middle', objectName: kk + ' year' });
      rect(s, { x: x0, y, w, h: 0.42, fill: { color: col }, objectName: kk });
      N(s, v.toLocaleString('en-US'), { x: x0 + w + 0.12, y, w: 1.2, h: 0.42, fontSize: 18, color: vc, valign: 'middle', objectName: kk + ' value' });
    });
  });
  vhair(s, 8.5, 2.3, 4.1, 'Column divider');
  const rx = 8.9, rw = 3.83, lw2 = rw * 27000 / 35000;
  NU(s, '28', 'โครงการเปิดตัวใหม่', { x: rx, y: 2.25, w: rw, h: 0.9, align: 'left' }, 56, 15);
  rect(s, { x: rx, y: 3.4, w: lw2, h: 0.36, fill: { color: C.ink }, objectName: 'Launch bar low-rise' });
  rect(s, { x: rx + lw2, y: 3.4, w: rw - lw2, h: 0.36, fill: { color: C.neutral }, objectName: 'Launch bar condo' });
  dim(s, rx, rx + rw, 4.0, '~35,000 ล้านบาท (ตามแผนบริษัท)', 'Launch dim', C.ink2, C.muted, true);
  T(s, 'แนวราบ 23 โครงการ · 27,000\nคอนโด 5 โครงการ · 8,000', { x: rx, y: 4.5, w: rw, h: 0.6, fontSize: 13, color: C.ink2, objectName: 'Launch detail' });
  hair(s, rx, 5.3, rw, 'Province rule');
  NU(s, '30+', 'จังหวัดทั่วประเทศ', { x: rx, y: 5.4, w: rw, h: 0.75, align: 'left' }, 44, 15);
  T(s, 'จังหวัดใหม่: สุพรรณบุรี · เกาะสมุย (สุราษฎร์ธานี)', { x: rx, y: 6.15, w: rw, h: 0.3, fontSize: 12, color: C.muted, objectName: 'Province new' });
  note(s, 'ที่มา: ' + SRC.news + ' · ' + SRC.opp + ' · ร้อยละการเติบโตคำนวณโดยผู้จัดทำเทียบกับผลปี 2568');

  // ===== 12 ปิด (พื้นหมึกเรียบ คู่กับปก) =====
  s = pres.addSlide({ masterName: 'PLAIN_INK' });
  T(s, 'สรุป', { x: 0.8, y: 0.9, w: 5, h: 0.35, fontSize: 15, color: C.dSub, objectName: 'Kicker' });
  s.addText([{ text: 'ปี 2568 กำไรลด 35%', options: { breakLine: true } }, { text: 'ยอดขายลด 2% ปันผล 1.25 บาท' }], { x: 0.8, y: 1.35, w: 7.4, h: 1.6, fontFace: FONT, fontSize: 34, bold: false, color: C.dText, margin: 0, valign: 'top', objectName: 'Closing title' });
  ['รายได้ลด 23% เพราะโอนคอนโดได้ 1 โครงการ (ปีก่อน 5 โครงการ)', 'ยอดขายออสเตรเลียโต 370% เป็น 667 ล้านดอลลาร์ออสเตรเลีย', 'ปี 2569 ตั้งเป้ายอดขาย 30,000 ล้านบาท เปิดตัว 28 โครงการ'].forEach((t, i) => {
    const y = 3.35 + i * 0.95, k = 'Closing point ' + (i + 1);
    hair(s, 0.8, y, 7.0, k + ' rule', C.dHair);
    N(s, '0' + (i + 1), { x: 0.8, y: y + 0.12, w: 0.7, h: 0.7, fontSize: 22, color: C.dMuted, valign: 'middle', objectName: k + ' number' });
    T(s, t, { x: 1.6, y: y + 0.12, w: 6.2, h: 0.7, fontSize: 16, color: C.dText, valign: 'middle', objectName: k + ' text' });
  });
  hair(s, 0.8, 6.2, 7.0, 'Closing rule end', C.dHair);
  vhair(s, 8.5, 0.95, 5.5, 'Closing divider', C.dHair);
  T(s, 'แหล่งข้อมูล', { x: 8.9, y: 0.95, w: 3.8, h: 0.3, fontSize: 13, color: C.dSub, objectName: 'Sources head' });
  ['แจ้ง ตลท. SPL.032/2026 (24 ก.พ. 2569)', 'ข่าวบริษัท 24 ก.พ. 2569 (supalai.com)', 'Oppday 4Q2025 (27 ก.พ. 2569)', 'investor.supalai.com › Financial Highlights', 'รายงาน 56-1 One Report 2568'].forEach((t, i) => {
    const y = 1.45 + i * 0.62, k = 'Source item ' + (i + 1);
    hair(s, 8.9, y, 3.83, k + ' rule', C.dHair);
    T(s, t, { x: 8.9, y: y + 0.08, w: 3.83, h: 0.46, fontSize: 13, color: C.dText, valign: 'middle', objectName: k });
  });
  T(s, 'จัดทำโดยผู้ใช้จากเอกสารสาธารณะ ไม่ใช่เอกสารทางการของบริษัท ตัวเลขที่คำนวณเองติดป้ายกำกับในแต่ละหน้า', { x: 8.9, y: 5.0, w: 3.83, h: 0.8, fontSize: 12, color: C.dSub, objectName: 'Source' });

  await pres.writeFile({ fileName: OUT });
  console.log('wrote', OUT);
})();
