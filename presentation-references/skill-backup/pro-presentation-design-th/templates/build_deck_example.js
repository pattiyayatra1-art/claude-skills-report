// Round 6: agency-grade layering (full-bleed scenes, curved/diagonal brand shapes, two-tone titles, icon holders)
const pptxgen = require('pptxgenjs');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const sharp = require('sharp');
const fa = require('react-icons/fa');
const IL = require('./illus.js');
const applyTheme = require('./find_apply_theme.js')(); // locates the pptx skill's apply_theme.js on any machine

// Usage (from a work folder holding scripts/* + this file + photos_raw/*.png): NODE_PATH=./node_modules node build_deck_example.js out.pptx
const OUT = process.argv[2] || 'deck.pptx';
const FONT = 'Leelawadee UI';
const HEX = { ink: '0E2A47', graphite: '163A5F', mist: 'F2F6F9', white: 'FFFFFF', volt: '19C37D', amber: 'F5A524', steel: '13A8B8', slate: '8AA0B0', line: 'D9E1E6', deep: '0B7A54', muted: '5B6B78', cellOff: '24476B', amberTint: 'FFEBCB', voltTint: 'D8F6E7', soft: 'B9C6CF', amberDark: 'A15F00', teal: '13A8B8', tealDark: '0B7285', tealTint: 'D6F2F5', tealLight: '8FD3DB', coral: 'EF5B5B', coralDark: 'C0392B', coralTint: 'FDE8E8' };
const EXC = [[HEX.teal, HEX.tealDark], [HEX.coral, HEX.coralDark], [HEX.volt, HEX.deep], [HEX.amber, HEX.amberDark]];
const THEME = { name: 'EV Executive', headFontFace: FONT, bodyFontFace: FONT,
  colors: { dk1: HEX.ink, lt1: HEX.white, dk2: HEX.graphite, lt2: HEX.mist, accent1: HEX.volt, accent2: HEX.amber, accent3: HEX.teal, accent4: HEX.coral, accent5: HEX.line, accent6: HEX.deep, hlink: HEX.deep, folHlink: HEX.steel } };

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE';
pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
pres.title = 'EV ไทย: จากตลาดนำเข้าสู่ฐานการผลิต';
const C = pres.SchemeColor;
const W = 13.333, M = 0.6, CW = W - 2 * M;

const nb = (t) => (typeof t === 'string' ? t.replace(/EV (?=\d)/g, 'EV\u00A0').replace(/(\d+) ธ\.ค\./g, '$1\u00A0ธ.ค.') : t);
const BUMP = { 11: 12, 12: 13, 13: 15, 14: 16, 15: 17, 16: 18 };
const T = (s, text, o) => { const op = Object.assign({ fontFace: FONT, isTextBox: true, margin: 0, color: C.text1, valign: 'top', fontSize: 14 }, o); if (BUMP[op.fontSize] && !/^(Tag|Source|Sources)/.test(op.objectName || '')) op.fontSize = BUMP[op.fontSize]; return s.addText(nb(text), op); };
const shape = (s, type, o) => s.addShape(type, Object.assign({ line: { type: 'none' } }, o));
const rr = (s, o) => shape(s, pres.ShapeType.roundRect, Object.assign({ rectRadius: 0.08 }, o.h > 0.5 && o.w > 1 ? { shadow: { type: 'outer', blur: 8, offset: 2, angle: 90, color: '0E2A47', opacity: 0.14 } } : {}, o));
const circle = (s, o) => shape(s, pres.ShapeType.ellipse, o);
const source = (s, text, color) => T(s, text, { x: M, y: 6.58, w: CW, h: 0.42, fontSize: 10, color: color || HEX.muted, objectName: 'Source' });
// section tag (pill number + label) top-left, like agency decks
const tag = (s, num, label, dark) => {
  rr(s, { x: M, y: 0.2, w: 0.5, h: 0.28, rectRadius: 0.06, fill: { color: dark ? HEX.volt : HEX.ink }, objectName: 'Tag pill' });
  T(s, num, { x: M, y: 0.2, w: 0.5, h: 0.28, fontSize: 11, bold: true, color: dark ? C.text1 : C.background1, align: 'center', valign: 'middle', objectName: 'Tag num' });
  T(s, label, { x: M + 0.62, y: 0.2, w: 6, h: 0.28, fontSize: 11, bold: true, color: dark ? HEX.soft : HEX.muted, valign: 'middle', objectName: 'Tag label' });
};
// one-line takeaway banner at slide bottom
const summary = (s, text, icon) => {
  rr(s, { x: M, y: 5.85, w: CW, h: 0.56, rectRadius: 0.28, fill: { color: HEX.ink }, objectName: 'Summary bar' });
  circle(s, { x: M + 0.1, y: 5.9, w: 0.46, h: 0.46, fill: { color: HEX.volt }, objectName: 'Summary dot' });
  s.addImage({ data: icon, x: M + 0.21, y: 6.01, w: 0.24, h: 0.24, objectName: 'Summary icon', altText: 'ข้อสรุป' });
  T(s, text, { x: M + 0.75, y: 5.85, w: CW - 1.0, h: 0.56, fontSize: 15, bold: true, color: C.background1, valign: 'middle', objectName: 'Summary text' });
};
// two-tone action title: highlighted lead phrase + rest
const title = (s, lead, rest, hl, breakAfterLead) => s.addText([
  { text: lead, options: { color: hl || HEX.deep, breakLine: !!breakAfterLead } },
  { text: breakAfterLead ? rest : ' ' + rest }
], { placeholder: 'title' });
async function icon(Comp, hex) {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { color: '#' + hex, size: '256' }));
  return 'image/png;base64,' + (await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer()).toString('base64');
}
// diamond icon holder (rotated square) like agency decks
function diamond(s, x, y, d, fill, img, name) {
  shape(s, pres.ShapeType.roundRect, { x, y, w: d, h: d, rotate: 45, rectRadius: 0.06, fill: { color: fill }, objectName: name + ' holder' });
  s.addImage({ data: img, x: x + d * 0.27, y: y + d * 0.27, w: d * 0.46, h: d * 0.46, objectName: name + ' icon', altText: name });
}
function iconCircle(s, x, y, d, fill, img, name) {
  circle(s, { x, y, w: d, h: d, fill: { color: fill }, objectName: name + ' circle' });
  s.addImage({ data: img, x: x + d * 0.25, y: y + d * 0.25, w: d * 0.5, h: d * 0.5, objectName: name + ' icon', altText: name });
}

(async () => {
  const art = {
    city: await IL.png(IL.cityWide()), road: await IL.png(IL.roadWide()), factoryW: await IL.png(IL.factoryWide()),
    ship: await IL.png(IL.shipScene()), factory: await IL.png(IL.factoryScene()),
    skyLight: await IL.png(IL.skylineStrip('#EAF4F6')), skyDark: await IL.png(IL.skylineStrip('#13243A'))
  };
  const photo = async (n) => 'image/jpeg;base64,' + (await sharp('photos_raw/' + n + '.png').jpeg({ quality: 86 }).toBuffer()).toString('base64');
  const PH = { city: await photo('city'), ship: await photo('ship'), factory: await photo('factory'), battery: await photo('battery'), hand: await photo('handshake') };
  art.bgL = await IL.png(IL.bgLight2()); art.bgD = await IL.png(IL.bgDark2()); art.cglow = await IL.png(IL.coverGlow()); art.dglowDiv = await IL.png(IL.diagGlow(838, 658)); art.dglowClose = await IL.png(IL.diagGlow(848, 688));
  art.la = {}; for (const k of ['charger', 'turbines', 'factory', 'car']) art.la[k] = await IL.png(IL.lineArt(k));
  art.arrow = await IL.png(IL.growthArrow());
  art.texCover = await IL.png(IL.darkTexture(720, '<ellipse cx="140" cy="375" rx="578" ry="553"/>')); art.texDiv = await IL.png(IL.darkTexture(840, '<polygon points="0,0 836,0 656,750 0,750"/>')); art.texPanel = await IL.png(IL.panelTexRight()); art.texClose = await IL.png(IL.darkTexture(850, '<polygon points="0,0 846,0 686,750 0,750"/>'));
  const I = {};
  for (const [k, comp] of Object.entries({ globe: fa.FaGlobeAsia, car: fa.FaCarSide, battery: fa.FaBatteryThreeQuarters, industry: fa.FaIndustry, ship: fa.FaShip, tags: fa.FaTags, store: fa.FaStore, bolt: fa.FaBolt, scale: fa.FaBalanceScale, target: fa.FaBullseye, handshake: fa.FaHandshake, coins: fa.FaCoins })) {
    I[k + 'W'] = await icon(comp, HEX.white); I[k + 'K'] = await icon(comp, HEX.ink); I[k + 'G'] = await icon(comp, HEX.deep);
  }

  // ---------- LAYOUTS ----------
  const dots = [HEX.volt, HEX.teal, HEX.amber, HEX.coral].map((c, i) => ({ rect: { x: 11.81 + i * 0.24, y: 0.16, w: 0.15, h: 0.15, fill: { color: c }, rectRadius: 0.075 } }));
  const footer = (col) => [{ text: { text: 'EV ไทย · บทสรุปสำหรับผู้บริหาร · ธ.ค. 2569', options: { x: M, y: 7.02, w: 7, h: 0.28, fontFace: FONT, fontSize: 10, color: col, margin: 0 } } }];
  const ph = (o) => ({ placeholder: { options: Object.assign({ fontFace: FONT, margin: 0, align: 'left' }, o), text: '' } });
  pres.defineSlideMaster({ title: 'COVER_FULL', background: { color: HEX.ink }, objects: [
    ph({ name: 'title', type: 'title', x: 0.8, y: 1.75, w: 5.7, h: 2.6, fontSize: 44, bold: true, color: C.background1, valign: 'bottom' }),
    ph({ name: 'sub', type: 'body', x: 0.8, y: 4.55, w: 5.4, h: 0.9, fontSize: 16, color: HEX.soft, valign: 'top' })] });
  pres.defineSlideMaster({ title: 'CONTENT_TITLE', background: { data: art.bgL }, objects: [
    ...dots,
    ph({ name: 'title', type: 'title', x: M, y: 0.58, w: 11.2, h: 1.3, fontSize: 36, bold: true, color: C.text1, valign: 'top' }), ...footer(HEX.muted)],
    slideNumber: { x: W - M - 0.8, y: 7.02, w: 0.8, h: 0.28, fontFace: FONT, fontSize: 10, color: HEX.muted, align: 'right' } });
  pres.defineSlideMaster({ title: 'CONTENT_DARK', background: { data: art.bgD }, objects: [
    ...dots,
    ph({ name: 'title', type: 'title', x: M, y: 0.58, w: 11.2, h: 1.3, fontSize: 36, bold: true, color: C.background1, valign: 'top' }), ...footer(HEX.slate)],
    slideNumber: { x: W - M - 0.8, y: 7.02, w: 0.8, h: 0.28, fontFace: FONT, fontSize: 10, color: HEX.slate, align: 'right' } });
  pres.defineSlideMaster({ title: 'DIVIDER_DARK', background: { color: HEX.ink }, objects: [
    ph({ name: 'sub', type: 'body', x: 0.8, y: 1.0, w: 5, h: 0.45, fontSize: 18, bold: true, color: HEX.amber, valign: 'top' }),
    ph({ name: 'title', type: 'title', x: 0.8, y: 1.55, w: 7.6, h: 1.9, fontSize: 40, bold: true, color: C.background1, valign: 'top' })] });
  pres.defineSlideMaster({ title: 'CLOSING_FULL', background: { color: HEX.ink }, objects: [
    ph({ name: 'title', type: 'title', x: 0.8, y: 1.0, w: 6.0, h: 1.9, fontSize: 36, bold: true, color: C.background1, valign: 'top' })] });

  // ===== 1 COVER =====
  pres.addSection({ title: 'บทนำ' });
  let s = pres.addSlide({ masterName: 'COVER_FULL', sectionTitle: 'บทนำ' });
  s.addImage({ data: PH.city, x: 0, y: 0, w: W, h: 7.5, objectName: 'Cover photo', altText: 'รถยนต์ไฟฟ้ากำลังชาร์จไฟริมเมืองยามค่ำ' });
  circle(s, { x: -4.4, y: -1.8, w: 11.6, h: 11.1, fill: { color: HEX.ink }, objectName: 'Brand disc' });
  s.addImage({ data: art.texCover, x: 0, y: 0, w: W, h: 7.5, objectName: 'Cover texture', altText: 'ลายพื้นผิว' });
  s.addImage({ data: art.cglow, x: 0, y: 0, w: W, h: 7.5, objectName: 'Cover glow', altText: 'วงแหวนเรืองแสง' });
  T(s, 'EXECUTIVE BRIEFING', { x: 0.8, y: 1.25, w: 5, h: 0.3, fontSize: 14, bold: true, color: C.accent2, charSpacing: 4, objectName: 'Kicker' });
  s.addText('EV ไทย:\nจากตลาดนำเข้า\nสู่ฐานการผลิต', { placeholder: 'title' });
  s.addText('บทสรุปสำหรับผู้บริหาร\nผู้ผลิตชิ้นส่วนยานยนต์ (Tier-1)', { placeholder: 'sub' });
  rr(s, { x: 0.8, y: 5.65, w: 3.9, h: 0.55, rectRadius: 0.27, fill: { color: C.background1 }, objectName: 'Date pill' });
  T(s, 'ข้อมูลถึงปี 2025 · ธันวาคม 2569', { x: 0.8, y: 5.65, w: 3.9, h: 0.55, fontSize: 14, bold: true, align: 'center', valign: 'middle', objectName: 'Date pill text' });
  [['globe', '20M+', 'EV ทั่วโลก 2025', HEX.teal], ['car', '>90%', 'BEV แบรนด์จีน', HEX.coral], ['industry', '1:3', 'ผลิตชดเชย 2027', HEX.amber]].forEach(([ic, num, lab, col], i) => {
    const x = 0.8 + i * 1.85;
    iconCircle(s, x, 6.42, 0.5, col, I[ic + 'W'], 'Cover KPI ' + (i + 1));
    T(s, num, { x: x + 0.58, y: 6.36, w: 1.2, h: 0.32, fontSize: 15, bold: true, color: col, objectName: 'Cover KPI num ' + (i + 1) });
    T(s, lab, { x: x + 0.58, y: 6.66, w: 1.25, h: 0.3, fontSize: 10, color: HEX.soft, objectName: 'Cover KPI label ' + (i + 1) });
  });

  // ===== 2 EXEC SUMMARY =====
  s = pres.addSlide({ masterName: 'CONTENT_TITLE', sectionTitle: 'บทนำ' });
  title(s, 'ตลาดโตด้วยนโยบาย', 'ผู้ชนะคือผู้ผลิตในไทย', HEX.deep, true); tag(s, '01', 'EV ไทย · บทสรุปผู้บริหาร');
  circle(s, { x: 7.72, y: -0.95, w: 1.75, h: 9.4, fill: { type: 'none' }, line: { color: HEX.volt, width: 3 }, objectName: 'Panel ring' });
  circle(s, { x: 7.92, y: -0.95, w: 1.75, h: 9.4, fill: { color: HEX.ink }, objectName: 'Panel curve' });
  shape(s, pres.ShapeType.rect, { x: 8.8, y: 0, w: W - 8.8, h: 7.5, fill: { color: HEX.ink }, objectName: 'Panel' });
  s.addImage({ data: art.texPanel, x: 0, y: 0, w: W, h: 7.5, objectName: 'Panel texture', altText: 'ลายพื้นผิว' });
  circle(s, { x: 8.9, y: 0.32, w: 0.52, h: 0.52, fill: { color: HEX.volt }, objectName: 'Panel bolt circle' });
  s.addImage({ data: I.boltK, x: 9.03, y: 0.45, w: 0.26, h: 0.26, objectName: 'Panel bolt', altText: 'สายฟ้า' });
  shape(s, pres.ShapeType.line, { x: 9.15, y: 4.0, w: 2.6, h: 0, line: { color: HEX.soft, width: 1, dashType: 'dash' }, objectName: 'Mini phase line' });
  [['1-30', 'คัดเลือก', HEX.teal], ['31-60', 'ตั้งเป้าต้นทุน', HEX.volt], ['61-90', 'เจรจา', HEX.amber]].forEach(([d, t, col], i) => {
    const cx = 9.15 + i * 1.3;
    circle(s, { x: cx - 0.13, y: 3.87, w: 0.26, h: 0.26, fill: { color: col }, objectName: 'Mini phase dot ' + (i + 1) });
    T(s, t, { x: cx - 0.65, y: 4.14, w: 1.3, h: 0.26, fontSize: 10, bold: true, color: C.background1, align: 'center', objectName: 'Mini phase label ' + (i + 1) });
  });
  const ex = [['20M+', 'คัน ยอดขาย EV ทั่วโลกปี 2025 คิดเป็น 1 ใน 4 ของรถใหม่ (IEA)', 'globe'],
    ['>90%', 'ของ BEV นั่งใหม่ในไทยเป็นแบรนด์จีน (Krungsri, 2025)', 'car'],
    ['-87%', 'ราคาแพ็กแบตเตอรี่ 2013 ถึง 2025 จาก US$827 เหลือ US$108/kWh (BNEF)', 'battery'],
    ['1:3', 'ผู้เริ่มผลิตปี 2027 ต้องผลิตในไทย 3 คัน ต่อรถนำเข้า 1 คัน (EV 3.5)', 'industry']];
  ex.forEach((r, i) => {
    const y = 2.0 + i * 1.08;
    diamond(s, 0.78, y + 0.2, 0.6, EXC[i][0], I[r[2] + 'W'], `Summary ${i + 1}`);
    T(s, r[0], { x: 1.75, y, w: 1.95, h: 1.0, fontSize: 30, bold: true, color: EXC[i][1], valign: 'middle', objectName: `Summary number ${i + 1}` });
    T(s, r[1], { x: 3.75, y, w: 3.75, h: 1.0, fontSize: 14, valign: 'middle', objectName: `Summary text ${i + 1}` });
    if (i < 3) shape(s, pres.ShapeType.line, { x: 1.75, y: y + 1.06, w: 5.75, h: 0, line: { color: HEX.line, width: 1 }, objectName: `Divider ${i + 1}` });
  });
  T(s, 'ข้อเสนอ', { x: 8.9, y: 1.0, w: 3.5, h: 0.3, fontSize: 14, bold: true, color: C.accent2, objectName: 'Panel label' });
  T(s, 'เข้าห่วงโซ่อุปทาน\nของผู้ผลิตที่ต้องผลิต\nในไทย ก่อนปี 2027', { x: 8.9, y: 1.4, w: 4.0, h: 1.6, fontSize: 24, bold: true, color: C.background1, objectName: 'Panel statement' });
  rr(s, { x: 8.9, y: 3.25, w: 3.45, h: 0.5, rectRadius: 0.25, fill: { color: HEX.volt }, objectName: 'Ask pill' });
  T(s, 'ขออนุมัติทีมเฉพาะกิจ 90 วัน', { x: 8.9, y: 3.25, w: 3.45, h: 0.5, fontSize: 14, bold: true, align: 'center', valign: 'middle', objectName: 'Ask pill text' });
  s.addImage({ data: PH.factory, x: 8.8, y: 4.55, w: W - 8.8, h: 2.95, sizing: { type: 'cover', w: W - 8.8, h: 2.95 }, objectName: 'Panel photo', altText: 'สายการผลิตรถยนต์ไฟฟ้าพร้อมแขนกล' });
  T(s, 'ที่มา: IEA Global EV Outlook 2026; Krungsri Research (2025); BloombergNEF 2025 (ราคาจริงปี 2025); ADB (2025). ข้อเสนอเป็นข้อสรุปของผู้จัดทำ', { x: M, y: 6.58, w: 6.9, h: 0.42, fontSize: 10, color: HEX.muted, objectName: 'Source' });

  // ===== 3 PROBLEM =====
  pres.addSection({ title: 'สถานการณ์' });
  s = pres.addSlide({ masterName: 'CONTENT_TITLE', sectionTitle: 'สถานการณ์' });
  title(s, 'ตลาดรถไทยหดตัว', 'แบรนด์จีนยึดตลาด EV'); tag(s, '01', 'EV ไทย · สถานการณ์');
  s.addImage({ data: PH.ship, x: M, y: 1.75, w: 5.6, h: 4.65, sizing: { type: 'cover', w: 5.6, h: 4.65 }, objectName: 'Problem photo', altText: 'เรือขนรถยนต์และรถใหม่จำนวนมากที่ท่าเรือ' });
  shape(s, pres.ShapeType.rect, { x: M, y: 1.75, w: 5.6, h: 2.75, fill: { color: HEX.ink, transparency: 12 }, objectName: 'Problem overlay' });
  shape(s, pres.ShapeType.rect, { x: M, y: 4.5, w: 5.6, h: 1.9, fill: { color: HEX.ink, transparency: 75 }, objectName: 'Problem overlay low' });
  T(s, 'โจทย์', { x: M + 0.4, y: 2.05, w: 3, h: 0.3, fontSize: 14, bold: true, color: C.accent2, objectName: 'Problem label' });
  T(s, 'ลูกค้าเดิมกำลังเสียตลาด\nให้แบรนด์จีนที่ครอง\nBEV นั่งใหม่กว่า 90%', { x: M + 0.4, y: 2.45, w: 4.8, h: 1.9, fontSize: 26, bold: true, color: C.background1, objectName: 'Problem statement' });
  const pm = [['0.57M', 'คัน ยอดขายรถในประเทศปี 2024 ลดลง 26.2% จากปีก่อน (TAI)', 'car'],
    ['82.5→71.8%', 'ส่วนแบ่งโชว์รูมค่ายญี่ปุ่น (Top-10 แบรนด์) ปี 2021 ถึง 2025 (Krungsri)', 'store'],
    ['21.9%', 'สัดส่วน BEV ในรถนั่งใหม่ที่จดทะเบียนปี 2025 (118,696 คัน, Krungsri)', 'bolt']];
  pm.forEach((m, i) => {
    const y = 1.8 + i * 1.55;
    iconCircle(s, 6.6, y + 0.32, 0.66, [HEX.coral, HEX.coral, HEX.volt][i], I[m[2] + 'W'], `Metric ${i + 1}`);
    T(s, m[0], { x: 7.5, y, w: 2.55, h: 1.3, fontSize: i === 1 ? 24 : 32, bold: true, color: [HEX.coralDark, HEX.coralDark, HEX.deep][i], valign: 'middle', objectName: `Metric number ${i + 1}` });
    T(s, m[1], { x: 10.1, y, w: 2.63, h: 1.3, fontSize: 14, valign: 'middle', objectName: `Metric label ${i + 1}` });
    if (i < 2) shape(s, pres.ShapeType.line, { x: 7.5, y: y + 1.42, w: 5.23, h: 0, line: { color: HEX.line, width: 1 }, objectName: `Metric divider ${i + 1}` });
  });
  source(s, 'ที่มา: TAI Facts and Figures 2024; Krungsri Research (2025). ส่วนแบ่งโชว์รูมนับจาก 10 แบรนด์ยอดขายสูงสุด; ผู้ฟังสมมติ: Tier-1 ที่ลูกค้าหลักเป็นค่ายญี่ปุ่น');

  // ===== 4 KEY INSIGHT (dark) =====
  s = pres.addSlide({ masterName: 'CONTENT_DARK', sectionTitle: 'สถานการณ์' });
  title(s, 'EV ไทยโตด้วยรถนำเข้า', 'ไม่ใช่การผลิตในไทย', HEX.volt); tag(s, '01', 'EV ไทย · สถานการณ์', true);
  shape(s, pres.ShapeType.rtTriangle, { x: 7.4, y: 1.2, w: 5.933, h: 6.3, flipH: true, fill: { color: HEX.volt, transparency: 90 }, objectName: 'Diagonal accent' });
  T(s, '85%', { x: M, y: 1.65, w: 2.6, h: 1.2, fontSize: 66, bold: true, color: C.accent1, valign: 'middle', objectName: 'Insight number' });
  T(s, 'ของยอดขาย EV ในไทยปี 2024\nเป็นรถนำเข้าจากจีน (IEA)', { x: 3.3, y: 1.85, w: 2.6, h: 0.8, fontSize: 13, color: HEX.soft, valign: 'middle', objectName: 'Insight caption' });
  const cs = 0.27, cg = 0.06;
  for (let i = 0; i < 100; i++) { const r = Math.floor(i / 10), c = i % 10;
    rr(s, { x: M + 0.05 + c * (cs + cg), y: 3.05 + r * (cs + cg), w: cs, h: cs, rectRadius: 0.04, fill: { color: i < 85 ? HEX.volt : HEX.cellOff }, objectName: `Share cell ${i + 1}` }); }
  const ev = [['75%', 'ของยอดขาย EV ที่เพิ่มขึ้นในประเทศเกิดใหม่นอกจีนปี 2024 มาจากรถนำเข้าจีน (IEA)', 'globe'],
    ['10-13%', 'การลดราคา EV จีนแต่ละระลอกในมอเตอร์โชว์ 2024 ก่อนชะลอเหลือ 2.7% ในปี 2025 (Krungsri)', 'tags'],
    ['฿137.7B', 'มูลค่าลงทุนในห่วงโซ่อุปทาน EV ไทย ณ มิ.ย. 2025 (BOI)', 'industry']];
  ev.forEach((e, i) => {
    const y = 1.75 + i * 1.18;
    iconCircle(s, 6.1, y + 0.22, 0.62, [HEX.teal, HEX.amber, HEX.volt][i], I[e[2] + 'W'], `Evidence ${i + 1}`);
    T(s, e[0], { x: 6.95, y, w: 2.05, h: 1.05, fontSize: 26, bold: true, color: [HEX.teal, HEX.amber, HEX.volt][i], valign: 'middle', objectName: `Evidence number ${i + 1}` });
    T(s, e[1], { x: 9.05, y, w: 3.68, h: 1.05, fontSize: 13, color: C.background1, valign: 'middle', objectName: `Evidence text ${i + 1}` });
    shape(s, pres.ShapeType.line, { x: 6.95, y: y + 1.11, w: 5.78, h: 0, line: { color: HEX.cellOff, width: 1 }, objectName: `Evidence divider ${i + 1}` });
  });
  rr(s, { x: 6.1, y: 5.45, w: 6.63, h: 0.85, fill: { color: C.accent1 }, objectName: 'So-what box' });
  T(s, 'ข้อสรุป: เงื่อนไขผลิตในไทยจะกำหนดผู้อยู่รอดรอบถัดไป', { x: 6.35, y: 5.45, w: 6.2, h: 0.85, fontSize: 16, bold: true, valign: 'middle', objectName: 'So-what text' });
  source(s, 'ที่มา: IEA Global EV Outlook 2025 (ตัวเลขปี 2024); Krungsri Research ผ่าน Rhodium Group (2026); BOI (2025). ข้อสรุปเป็นของผู้จัดทำ', HEX.slate);

  // ===== 5 DIVIDER =====
  pres.addSection({ title: 'นโยบายและการเงิน' });
  s = pres.addSlide({ masterName: 'DIVIDER_DARK', sectionTitle: 'นโยบายและการเงิน' });
  s.addImage({ data: PH.factory, x: 0, y: 0, w: W, h: 7.5, objectName: 'Divider photo', altText: 'สายการผลิตรถยนต์ไฟฟ้าพร้อมแขนกล' });
  shape(s, pres.ShapeType.rect, { x: 0, y: 0, w: 6.6, h: 7.5, fill: { color: HEX.ink }, objectName: 'Divider panel' });
  shape(s, pres.ShapeType.rtTriangle, { x: 6.58, y: 0, w: 1.8, h: 7.5, flipV: true, fill: { color: HEX.ink }, objectName: 'Divider diagonal' });
  s.addImage({ data: art.texDiv, x: 0, y: 0, w: W, h: 7.5, objectName: 'Divider texture', altText: 'ลายพื้นผิว' });
  s.addImage({ data: art.dglowDiv, x: 0, y: 0, w: W, h: 7.5, objectName: 'Divider glow', altText: 'เส้นเรืองแสง' });
  shape(s, pres.ShapeType.rtTriangle, { x: 0, y: 6.1, w: 1.4, h: 1.4, fill: { color: HEX.volt }, objectName: 'Corner accent' });
  T(s, '02', { x: 4.3, y: 3.85, w: 2.5, h: 2.3, fontSize: 140, bold: true, color: HEX.teal, transparency: 30, align: 'right', objectName: 'Ghost number' });
  T(s, 'ในส่วนนี้', { x: 0.8, y: 3.75, w: 3, h: 0.3, fontSize: 13, bold: true, color: HEX.soft, objectName: 'Agenda label' });
  [['EV 3.0 กับ EV 3.5', HEX.teal], ['เส้นทางผลิตชดเชย', HEX.volt], ['หน้าต่างเวลา 2026-2027', HEX.amber], ['ต้นทุนแบตเตอรี่', HEX.coral]].forEach(([t, col], i) => {
    const y = 4.15 + i * 0.5;
    circle(s, { x: 0.8, y, w: 0.36, h: 0.36, fill: { color: col }, objectName: 'Agenda dot ' + (i + 1) });
    T(s, String(i + 1), { x: 0.8, y, w: 0.36, h: 0.36, fontSize: 12, bold: true, color: C.background1, align: 'center', valign: 'middle', objectName: 'Agenda num ' + (i + 1) });
    T(s, t, { x: 1.3, y, w: 3.1, h: 0.36, fontSize: 15, color: C.background1, valign: 'middle', objectName: 'Agenda item ' + (i + 1) });
  });
  s.addText('ส่วนที่ 2', { placeholder: 'sub' });
  s.addText([{ text: 'นโยบาย', options: { color: HEX.volt, breakLine: true } }, { text: 'เส้นทางสู่การผลิตในไทย', options: { breakLine: true } }, { text: 'และต้นทุน' }], { placeholder: 'title', fontSize: 34 });
  

  // ===== 6 DATA VIZ =====
  s = pres.addSlide({ masterName: 'CONTENT_TITLE', sectionTitle: 'นโยบายและการเงิน' });
  title(s, 'BEV ใหม่โต 12.5 เท่าใน 3 ปี', 'แม้ปี 2024 สะดุด'); tag(s, '02', 'EV ไทย · นโยบายและต้นทุน');
  T(s, 'จำนวน BEV นั่งใหม่ที่จดทะเบียนในไทย (คัน)', { x: M, y: 1.7, w: 7.6, h: 0.35, fontSize: 14, bold: true, objectName: 'Chart subtitle' });
  s.addChart(pres.charts.BAR, [{ name: 'BEV', labels: ['2022', '2023', '2024', '2025'], values: [9729, 76314, 70137, 121901] }], {
    x: M, y: 2.1, w: 7.6, h: 3.55, barDir: 'col', chartColors: [HEX.tealLight, HEX.teal, HEX.coral, HEX.volt], barGapWidthPct: 55,
    showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '#,##0', dataLabelFontSize: 14, dataLabelColor: HEX.ink, dataLabelFontFace: FONT,
    catAxisLabelFontSize: 14, catAxisLabelColor: HEX.ink, catAxisLabelFontFace: FONT, valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, showLegend: false });
  s.addImage({ data: art.arrow, x: M, y: 2.1, w: 7.6, h: 3.55, objectName: 'Growth arrow', altText: 'ลูกศรแสดงการเติบโต 2022 ถึง 2025' });
  rr(s, { x: 3.2, y: 2.4, w: 1.5, h: 0.38, rectRadius: 0.19, fill: { color: HEX.volt }, objectName: 'Growth pill' });
  T(s, '×12.5 ใน 3 ปี', { x: 3.2, y: 2.4, w: 1.5, h: 0.38, fontSize: 12, bold: true, align: 'center', valign: 'middle', objectName: 'Growth pill text' });
  rr(s, { x: 8.65, y: 1.65, w: 5.2, h: 4.05, rectRadius: 0.3, fill: { color: HEX.tealTint }, objectName: 'Bleed panel' });
  shape(s, pres.ShapeType.line, { x: 9.2, y: 2.3, w: 0, h: 3.0, line: { color: HEX.slate, width: 1.5, dashType: 'dash' }, objectName: 'Connector' });
  const cb = [['×12.5', 'จาก 9,729 คัน (2022)\nเป็น 121,901 คัน (2025)'], ['+74%', 'ปี 2025 เทียบปี 2024'], ['-8%', 'ปี 2024 เทียบปี 2023']];
  cb.forEach((c, i) => {
    const y = 1.95 + i * 1.5;
    circle(s, { x: 8.9, y: y + 0.05, w: 0.6, h: 0.6, fill: { color: [HEX.volt, HEX.teal, HEX.coral][i] }, objectName: `Step dot ${i + 1}` });
    T(s, String(i + 1), { x: 8.9, y: y + 0.05, w: 0.6, h: 0.6, fontSize: 16, bold: true, color: C.background1, align: 'center', valign: 'middle', objectName: `Step num ${i + 1}` });
    T(s, c[0], { x: 9.75, y, w: 3.0, h: 0.6, fontSize: 30, bold: true, color: [HEX.deep, HEX.tealDark, HEX.coralDark][i], valign: 'middle', objectName: `Callout number ${i + 1}` });
    T(s, c[1], { x: 9.75, y: y + 0.62, w: 3.0, h: 0.65, fontSize: 14, objectName: `Callout label ${i + 1}` });
  });
  summary(s, 'ข้อสรุป: ปี 2025 ยอดกลับมาโตแรง +74% หลังชะลอในปี 2024', I.boltW);
  source(s, 'ที่มา: JETRO จากข้อมูลกรมการขนส่งทางบก ผ่าน CrossRoad Capital (2026). แหล่งอื่นต่างเล็กน้อย เช่น Krungsri ระบุปี 2025 = 118,696 คัน; BOI ระบุปี 2024 = 70,582 คัน');

  // ===== 7 COMPARISON =====
  s = pres.addSlide({ masterName: 'CONTENT_TITLE', sectionTitle: 'นโยบายและการเงิน' });
  title(s, 'EV 3.5', 'จากกระตุ้นยอดขาย สู่บังคับผลิตในไทย'); tag(s, '02', 'EV ไทย · นโยบายและต้นทุน');
  const colX = [3.3, 7.95], colW = [4.45, 4.78];
  rr(s, { x: colX[0], y: 1.75, w: colW[0], h: 0.8, fill: { color: HEX.teal }, objectName: 'Header EV3.0' });
  s.addImage({ data: I.tagsW, x: colX[0] + 0.25, y: 1.97, w: 0.36, h: 0.36, objectName: 'Header icon EV3.0', altText: 'ป้ายราคา' });
  T(s, 'EV 3.0 · 2022-2025', { x: colX[0] + 0.8, y: 1.75, w: 3.4, h: 0.8, fontSize: 18, bold: true, color: C.background1, valign: 'middle', objectName: 'Header text EV3.0' });
  rr(s, { x: colX[1], y: 1.75, w: colW[1], h: 0.8, fill: { color: C.text1 }, objectName: 'Header EV3.5' });
  s.addImage({ data: I.industryW, x: colX[1] + 0.25, y: 1.97, w: 0.36, h: 0.36, objectName: 'Header icon EV3.5', altText: 'โรงงาน' });
  T(s, 'EV 3.5 · 2024-2027', { x: colX[1] + 0.8, y: 1.75, w: 3.7, h: 0.8, fontSize: 18, bold: true, color: C.accent1, valign: 'middle', objectName: 'Header text EV3.5' });
  iconCircle(s, 0.75, 1.82, 0.62, HEX.teal, I.scaleW, 'Policy');
  T(s, 'นโยบาย\n2 ระยะ', { x: 1.5, y: 1.78, w: 1.7, h: 0.7, fontSize: 15, bold: true, color: HEX.ink, valign: 'middle', objectName: 'Policy label' });
  const cmp = [['เป้าหมายหลัก', 'กระตุ้นยอดขายและดึงการลงทุนโรงงาน', 'สร้างห่วงโซ่อุปทานและการผลิตในประเทศ'],
    ['เงินอุดหนุนต่อคัน', 'สูงสุด 150,000 บาท (แบตฯ เกิน 30 kWh)\nหรือ 70,000 บาท (แบตฯ เล็กกว่า)', '50,000-100,000 บาท\n(รถราคาไม่เกิน 2 ล้านบาท)'],
    ['ผลิตชดเชยรถนำเข้า', '1:1 (ปี 2024) และ 1:1.5 (ปี 2025)', '1:2 (เริ่มผลิตปี 2026) และ 1:3 (ปี 2027)']];
  cmp.forEach((r, i) => {
    const y = 2.7 + i * 1.02;
    T(s, r[0], { x: M, y, w: 2.55, h: 0.92, fontSize: 14, bold: true, valign: 'middle', objectName: `Row label ${i + 1}` });
    rr(s, { x: colX[0], y, w: colW[0], h: 0.92, fill: { color: HEX.tealTint }, objectName: `Cell EV3.0 r${i + 1}` });
    T(s, r[1], { x: colX[0] + 0.25, y, w: colW[0] - 0.5, h: 0.92, fontSize: 15, valign: 'middle', objectName: `Cell text EV3.0 r${i + 1}` });
    rr(s, { x: colX[1], y, w: colW[1], h: 0.92, fill: { color: HEX.voltTint }, objectName: `Cell EV3.5 r${i + 1}` });
    T(s, r[2], { x: colX[1] + 0.25, y, w: colW[1] - 0.5, h: 0.92, fontSize: 15, bold: true, valign: 'middle', objectName: `Cell text EV3.5 r${i + 1}` });
  });
  rr(s, { x: M, y: 5.85, w: CW, h: 0.6, fill: { color: HEX.amberTint }, objectName: 'Update callout' });
  T(s, 'ปรับล่าสุด (EV Board, 2025): รถที่ผลิตเพื่อส่งออก 1 คัน นับเป็น 1.5 คัน ในการชดเชยการนำเข้า', { x: M + 0.25, y: 5.85, w: CW - 0.5, h: 0.6, fontSize: 14, bold: true, valign: 'middle', objectName: 'Update text' });
  source(s, 'ที่มา: BOI (2025); BOI Thailand Investment Review (2025); ADB Accelerating Thailand\'s E-Mobility Transition (2025). EV 3.0 ปรับให้สิ้นสุดเงื่อนไขขายภายใน 31 ธ.ค. 2025');

  // ===== 8 PROCESS =====
  s = pres.addSlide({ masterName: 'CONTENT_TITLE', sectionTitle: 'นโยบายและการเงิน' });
  title(s, 'ผลิตชดเชย', 'คือจุดเข้าของซัพพลายเออร์ไทย'); tag(s, '02', 'EV ไทย · นโยบายและต้นทุน');
  const steps = [['นำเข้า BEV', 'ได้ลดภาษีและเงินอุดหนุน\n(EV 3.0 เริ่มปี 2022)', 'ติดตามแบรนด์ใหม่\nที่ยังไม่มีฐานผลิต', 'ship'],
    ['ผลิตชดเชยในไทย', 'สัดส่วนต่อรถนำเข้า\n1:1 เพิ่มเป็น 1:3', 'ผู้ผลิตต้องจัดหา\nชิ้นส่วนในไทยมากขึ้น', 'scale'],
    ['ลงทุนโรงงาน', 'ลงทุนห่วงโซ่อุปทาน EV\nรวม ฿137.7B (มิ.ย. 2025)', 'ช่วงเจรจาสัญญา\nซัพพลายเออร์รอบแรก', 'industry'],
    ['ส่งออกนับสิทธิ์', 'ส่งออก 1 คัน\nนับเป็น 1.5 คัน', 'ชิ้นส่วนเกรดส่งออก\nมีโอกาสโตเพิ่ม', 'globe']];
  const nw = 2.75, ng = (CW - 4 * nw) / 3;
  steps.forEach((st, i) => {
    const x = M + i * (nw + ng), cx = x + nw / 2;
    if (i < 3) shape(s, pres.ShapeType.line, { x: cx + 0.7, y: 2.43, w: nw + ng - 1.4, h: 0, line: { color: HEX.slate, width: 2, dashType: 'dash', endArrowType: 'triangle' }, objectName: `Flow ${i + 1}` });
    circle(s, { x: cx - 0.6, y: 1.83, w: 1.2, h: 1.2, fill: { color: [HEX.teal, HEX.volt, HEX.amber, HEX.coral][i] }, objectName: `Ring ${i + 1}` });
    iconCircle(s, cx - 0.5, 1.93, 1.0, HEX.ink, I[st[3] + 'W'], `Step ${i + 1}`);
    circle(s, { x: cx + 0.28, y: 1.75, w: 0.4, h: 0.4, fill: { color: HEX.ink }, objectName: `Badge ${i + 1}` });
    T(s, String(i + 1), { x: cx + 0.28, y: 1.75, w: 0.4, h: 0.4, fontSize: 13, bold: true, color: C.background1, align: 'center', valign: 'middle', objectName: `Badge num ${i + 1}` });
    T(s, st[0], { x, y: 3.15, w: nw, h: 0.38, fontSize: 17, bold: true, align: 'center', objectName: `Step title ${i + 1}` });
    T(s, st[1], { x, y: 3.55, w: nw, h: 0.7, fontSize: 13, align: 'center', color: HEX.muted, objectName: `Step desc ${i + 1}` });
    rr(s, { x, y: 4.75, w: nw, h: 1.55, fill: { color: HEX.voltTint }, objectName: `Opportunity card ${i + 1}` });
    s.addImage({ data: I[st[3] + 'G'], x: x + nw - 0.72, y: 5.72, w: 0.55, h: 0.55, transparency: 70, objectName: `Opportunity watermark ${i + 1}`, altText: st[0] });
    s.addImage({ data: I.boltG, x: x + 0.25, y: 4.95, w: 0.28, h: 0.28, objectName: `Opportunity icon ${i + 1}`, altText: 'โอกาส' });
    T(s, st[2], { x: x + 0.25, y: 5.32, w: nw - 0.4, h: 0.85, fontSize: 14, bold: true, objectName: `Opportunity text ${i + 1}` });
  });
  T(s, 'โอกาสของซัพพลายเออร์ไทย (ข้อเสนอของผู้จัดทำ)', { x: M, y: 4.38, w: 8, h: 0.3, fontSize: 13, bold: true, color: HEX.deep, objectName: 'Lane 2 label' });
  source(s, 'ที่มา: BOI (2025); ADB (2025). แถวล่างเป็นข้อสรุปของผู้จัดทำ ไม่ใช่ข้อเท็จจริงจากแหล่งอ้างอิง');

  // ===== 9 TIMELINE =====
  s = pres.addSlide({ masterName: 'CONTENT_TITLE', sectionTitle: 'นโยบายและการเงิน' });
  title(s, 'ปี 2026-2027:', 'เงื่อนไขเข้มขึ้นเป็น 1:3', HEX.amberDark); tag(s, '02', 'EV ไทย · นโยบายและต้นทุน');
  rr(s, { x: 8.7, y: 1.75, w: 4.03, h: 3.95, fill: { color: HEX.amberTint }, objectName: 'Window highlight' });
  T(s, 'หน้าต่างเวลาสำคัญ', { x: 8.95, y: 1.88, w: 3.2, h: 0.3, fontSize: 12, bold: true, color: HEX.amberDark, objectName: 'Window label' });
  rr(s, { x: M, y: 3.68, w: CW, h: 0.34, rectRadius: 0.17, fill: { color: HEX.ink }, objectName: 'Timeline road' });
  shape(s, pres.ShapeType.line, { x: M + 0.2, y: 3.85, w: CW - 0.4, h: 0, line: { color: HEX.white, width: 1.5, dashType: 'dash' }, objectName: 'Road center line' });
  circle(s, { x: 8.36, y: 3.6, w: 0.5, h: 0.5, fill: { color: HEX.volt }, objectName: 'Now car circle' });
  s.addImage({ data: I.carW, x: 8.47, y: 3.71, w: 0.28, h: 0.28, objectName: 'Now car', altText: 'ตำแหน่งปัจจุบัน' });
  T(s, 'วันนี้', { x: 8.11, y: 3.2, w: 1.0, h: 0.3, fontSize: 12, bold: true, color: HEX.deep, align: 'center', objectName: 'Now label' });
  const ms = [['2020', 'BEV ใหม่ไม่ถึง 3,000 คัน', 'car'], ['2022', 'EV 3.0 เริ่ม: เงินอุดหนุน\nและลดภาษีนำเข้า', 'tags'],
    ['2024', 'EV 3.5 เริ่ม และโรงงาน\nEV ค่ายจีนแห่งแรกเปิด', 'industry'], ['2025', 'BEV ใหม่ราว 1.2 แสนคัน\nส่งออกนับ 1.5 เท่า', 'globe'],
    ['2026', 'ผลิตชดเชยสัดส่วน 1:2', 'scale'], ['2027', 'สัดส่วน 1:3 และ\nEV 3.5 สิ้นสุด', 'scale']];
  [['charger', 1.25, 4.2], ['factory', 5.15, 4.2], ['turbines', 3.2, 2.1], ['car', 7.1, 2.25]].forEach(([k, x, y]) => s.addImage({ data: art.la[k], x, y, w: 1.0, h: 1.0, transparency: 25, objectName: 'Road scenery ' + k, altText: k }));
  ms.forEach((m, i) => {
    const cx = 1.75 + i * 1.95, above = i % 2 === 0, hot = i >= 4;
    iconCircle(s, cx - 0.3, 3.55, 0.6, hot ? HEX.amber : [HEX.ink, HEX.teal, HEX.teal, HEX.volt][i], hot ? I[m[2] + 'K'] : I[m[2] + 'W'], `Milestone ${m[0]}`);
    const yy = above ? 2.15 : 4.3;
    T(s, m[0], { x: cx - 1.0, y: yy, w: 2.0, h: 0.45, fontSize: 22, bold: true, color: hot ? HEX.amberDark : C.accent6, align: 'center', objectName: `Year ${m[0]}` });
    T(s, m[1], { x: cx - 1.15, y: yy + 0.5, w: 2.3, h: above ? 0.75 : 1.2, fontSize: 14, align: 'center', objectName: `Event ${m[0]}` });
  });
  summary(s, 'ข้อสรุป: ผู้ผลิตต้องเพิ่มการจัดหาชิ้นส่วนในไทยก่อนสิ้นปี 2027', I.boltW);
  source(s, 'ที่มา: BOI (2025); ADB (2025); OTP/ADB E-Mobility Action Plan (2025); Krungsri Research (2025). วันสิ้นสุดตามมติ EV Board 2025');

  // ===== 10 FINANCIAL =====
  s = pres.addSlide({ masterName: 'CONTENT_TITLE', sectionTitle: 'นโยบายและการเงิน' });
  title(s, 'แบตฯ ถูกลง 87%', 'จีนถูกกว่าตะวันตก 31-36%'); tag(s, '02', 'EV ไทย · นโยบายและต้นทุน');
  T(s, 'ราคาแพ็กแบตเตอรี่ลิเธียมไอออนเฉลี่ย (US$/kWh, ราคาจริงปี 2025)', { x: M, y: 1.7, w: 8.2, h: 0.35, fontSize: 14, bold: true, objectName: 'Chart subtitle' });
  const yrs = ['2013', '2014', '2015', '2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025'];
  const vals = [827, 734, 475, 365, 273, 224, 194, 169, 159, 170, 148, 118, 108];
  s.addChart(pres.charts.BAR, [{ name: 'ราคาแพ็ก', labels: yrs, values: vals }], {
    x: M, y: 2.1, w: 8.2, h: 3.95, barDir: 'col', chartColors: yrs.map(y => (y === '2025' ? HEX.volt : y === '2022' ? HEX.coral : HEX.tealLight)), barGapWidthPct: 40,
    showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '#,##0', dataLabelFontSize: 12, dataLabelColor: HEX.ink, dataLabelFontFace: FONT,
    catAxisLabelFontSize: 12, catAxisLabelColor: HEX.ink, catAxisLabelFontFace: FONT, valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, showLegend: false });
  T(s, 'สีแดง: 2022 เป็นปีเดียวที่ราคาเพิ่ม (จาก 159 เป็น 170) · สีเขียว: ปีล่าสุด', { x: M, y: 6.12, w: 8.2, h: 0.3, fontSize: 12, color: HEX.muted, objectName: 'Chart note' });
  s.addImage({ data: PH.battery, x: 9.1, y: 1.75, w: 3.63, h: 2.1, sizing: { type: 'cover', w: 3.63, h: 2.1 }, objectName: 'Battery photo', altText: 'เซลล์แบตเตอรี่ในโมดูลรถยนต์ไฟฟ้า' });
  shape(s, pres.ShapeType.rect, { x: 9.1, y: 1.75, w: 3.63, h: 2.1, fill: { color: HEX.ink, transparency: 22 }, objectName: 'Battery overlay' });
  s.addImage({ data: I.batteryW, x: 12.1, y: 1.92, w: 0.42, h: 0.42, objectName: 'Battery icon', altText: 'แบตเตอรี่' });
  T(s, 'แพ็ก 60 kWh (สมมติฐาน)', { x: 9.35, y: 1.9, w: 2.7, h: 0.3, fontSize: 13, color: HEX.soft, objectName: 'Pack label' });
  T(s, 'US$49.6k', { x: 9.35, y: 2.25, w: 3.2, h: 0.55, fontSize: 24, color: HEX.soft, objectName: 'Pack 2013' });
  T(s, 'US$6.5k', { x: 9.35, y: 2.8, w: 3.2, h: 0.6, fontSize: 30, bold: true, color: C.accent1, objectName: 'Pack 2025' });
  T(s, 'ที่ราคาเฉลี่ยปี 2013 และ 2025 (คำนวณเอง)', { x: 9.35, y: 3.45, w: 3.2, h: 0.3, fontSize: 11, color: HEX.soft, objectName: 'Pack note' });
  rr(s, { x: 9.1, y: 4.05, w: 3.63, h: 2.35, fill: { color: C.background2 }, objectName: 'Region card' });
  T(s, 'แพ็กปี 2025 (US$/kWh)', { x: 9.35, y: 4.15, w: 3.2, h: 0.3, fontSize: 13, bold: true, objectName: 'Region title' });
  [['จีน', 84, HEX.volt], ['อเมริกาเหนือ', 121, HEX.teal], ['ยุโรป', 131, HEX.amber]].forEach((r, i) => {
    const y = 4.55 + i * 0.58;
    T(s, r[0], { x: 9.35, y, w: 2.0, h: 0.26, fontSize: 13, objectName: `Region label ${i + 1}` });
    T(s, String(r[1]), { x: 11.75, y, w: 0.8, h: 0.26, fontSize: 13, bold: true, align: 'right', objectName: `Region value ${i + 1}` });
    rr(s, { x: 9.35, y: y + 0.29, w: 3.2 * r[1] / 131, h: 0.16, rectRadius: 0.04, fill: { color: r[2] }, objectName: `Region bar ${i + 1}` });
  });
  source(s, 'ที่มา: BloombergNEF 2025 Lithium-Ion Battery Price Survey (ค่าเฉลี่ยถ่วงน้ำหนักทุกการใช้งาน). อเมริกาเหนือและยุโรปคำนวณจากส่วนต่าง +44% และ +56% เหนือจีน');
  s.addNotes('87% = (827-108)/827. แพ็ก 60 kWh: 60 x 827 = 49,620; 60 x 108 = 6,480');

  // ===== 11 RECOMMENDATION =====
  pres.addSection({ title: 'ข้อเสนอ' });
  s = pres.addSlide({ masterName: 'CONTENT_TITLE', sectionTitle: 'ข้อเสนอ' });
  title(s, 'ข้อเสนอ:', 'ล็อกสัญญากับผู้ผลิตก่อนปี 2027'); tag(s, '03', 'EV ไทย · ข้อเสนอ');
  const rec = [['target', 'เลือกลูกค้าที่ผูกพันกับไทย', 'จัดลำดับผู้ผลิตที่มีภาระผลิตชดเชย 1:2 และ 1:3 และเริ่มสร้างโรงงานแล้ว'],
    ['coins', 'ตั้งเป้าต้นทุนเทียบจีน', 'ใช้ราคาแพ็กจีน US$84/kWh\nเป็นเกณฑ์เทียบต้นทุน\n(ภูมิภาคอื่นแพงกว่า 44-56%)'],
    ['handshake', 'สร้างพันธมิตรก่อนปี 2027', 'เจรจา JV หรือสัญญาร่วมพัฒนาชิ้นส่วนที่ผู้ผลิตต้องจัดหาในประเทศ']];
  rec.forEach((r, i) => {
    const x = M + i * 4.1;
    rr(s, { x, y: 1.75, w: 3.93, h: 2.95, fill: { color: [HEX.tealTint, HEX.voltTint, HEX.amberTint][i] }, objectName: `Rec card ${i + 1}` });
    s.addImage({ data: I[r[0] + 'G'], x: x + 3.0, y: 3.95, w: 0.7, h: 0.7, transparency: 85, objectName: `Rec watermark ${i + 1}`, altText: r[1] });
    diamond(s, x + 0.38, y0 = 2.05, 0.72, [HEX.teal, HEX.volt, HEX.amber][i], I[r[0] + 'W'], `Rec ${i + 1}`);
    T(s, r[1], { x: x + 0.3, y: 3.0, w: 3.4, h: 0.4, fontSize: 19, bold: true, objectName: `Rec title ${i + 1}` });
    T(s, r[2], { x: x + 0.3, y: 3.5, w: 3.4, h: 1.15, fontSize: 15, objectName: `Rec text ${i + 1}` });
  });
  shape(s, pres.ShapeType.rect, { x: 0, y: 4.9, w: W, h: 1.55, fill: { color: HEX.ink }, objectName: 'Ask band' });
  s.addImage({ data: PH.hand, x: 0, y: 4.9, w: 3.9, h: 1.55, sizing: { type: 'cover', w: 3.9, h: 1.55 }, objectName: 'Partnership photo', altText: 'ผู้บริหารและวิศวกรจับมือกันในโรงงานรถยนต์' });
  T(s, 'ขออนุมัติ', { x: 4.15, y: 5.08, w: 2.4, h: 0.3, fontSize: 14, bold: true, color: C.accent2, objectName: 'Ask label' });
  T(s, 'ทีมเฉพาะกิจ\n90 วัน', { x: 4.15, y: 5.42, w: 2.4, h: 0.9, fontSize: 20, bold: true, color: C.background1, objectName: 'Ask text' });
  [['วัน 1-30', 'คัดลำดับผู้ผลิต\nเป้าหมาย'], ['วัน 31-60', 'ตั้งเป้าต้นทุน\nเทียบจีน'], ['วัน 61-90', 'เปิดเจรจาพันธมิตร']].forEach((p, i) => {
    const px = 6.7 + i * 2.03;
    rr(s, { x: px, y: 5.1, w: 1.93, h: 1.15, fill: { color: HEX.graphite }, line: { color: HEX.volt, width: 1 }, objectName: `Phase chip ${i + 1}` });
    T(s, p[0], { x: px + 0.15, y: 5.2, w: 1.65, h: 0.3, fontSize: 12, bold: true, color: C.accent1, objectName: `Phase label ${i + 1}` });
    T(s, p[1], { x: px + 0.15, y: 5.52, w: 1.65, h: 0.65, fontSize: 13, bold: true, color: C.background1, objectName: `Phase text ${i + 1}` });
  });
  source(s, 'หมายเหตุ: ข้อเสนอเป็นข้อสรุปของผู้จัดทำ อิงข้อมูลจากสไลด์ก่อนหน้า (IEA, BNEF, BOI, Krungsri, ADB)');

  // ===== 12 CLOSING =====
  s = pres.addSlide({ masterName: 'CLOSING_FULL', sectionTitle: 'ข้อเสนอ' });
  s.addImage({ data: PH.city, x: 0, y: 0, w: W, h: 7.5, objectName: 'Closing photo', altText: 'รถยนต์ไฟฟ้ากำลังชาร์จไฟริมเมืองยามค่ำ' });
  shape(s, pres.ShapeType.rect, { x: 0, y: 0, w: 6.9, h: 7.5, fill: { color: HEX.ink }, objectName: 'Text panel' });
  shape(s, pres.ShapeType.rtTriangle, { x: 6.88, y: 0, w: 1.6, h: 7.5, flipV: true, fill: { color: HEX.ink }, objectName: 'Diagonal edge' });
  s.addImage({ data: art.texClose, x: 0, y: 0, w: W, h: 7.5, objectName: 'Closing texture', altText: 'ลายพื้นผิว' });
  s.addImage({ data: art.dglowClose, x: 0, y: 0, w: W, h: 7.5, objectName: 'Closing glow', altText: 'เส้นเรืองแสง' });
  shape(s, pres.ShapeType.rtTriangle, { x: 0, y: 6.1, w: 1.4, h: 1.4, fill: { color: HEX.volt }, objectName: 'Corner accent' });
  shape(s, pres.ShapeType.rtTriangle, { x: 0, y: 6.75, w: 0.7, h: 0.75, fill: { color: HEX.teal }, objectName: 'Corner accent 2' });
  T(s, 'สรุปสำหรับผู้บริหาร', { x: 0.8, y: 0.55, w: 5, h: 0.3, fontSize: 14, bold: true, color: C.accent2, objectName: 'Kicker' });
  s.addText([{ text: 'โอกาสอยู่ที่ผู้ผลิตในไทย', options: { color: HEX.volt, breakLine: true } }, { text: 'ที่แข่งต้นทุนกับจีนได้' }], { placeholder: 'title' });
  ['ตลาดโตด้วยนโยบาย และรถนำเข้าจากจีน', 'ปี 2026-2027 เงื่อนไข 1:2 และ 1:3 เข้มขึ้น', 'ทีมเฉพาะกิจ 90 วัน เริ่มได้ทันที'].forEach((t, i) => {
    const y = 3.0 + i * 0.95;
    circle(s, { x: 0.8, y: y + 0.08, w: 0.55, h: 0.55, fill: { color: C.accent1 }, objectName: `Takeaway circle ${i + 1}` });
    T(s, String(i + 1), { x: 0.8, y: y + 0.08, w: 0.55, h: 0.55, fontSize: 18, bold: true, align: 'center', valign: 'middle', objectName: `Takeaway number ${i + 1}` });
    T(s, t, { x: 1.6, y, w: 5.0, h: 0.7, fontSize: 18, bold: true, color: C.background1, valign: 'middle', objectName: `Takeaway text ${i + 1}` });
  });
  T(s, 'ขอบคุณครับ/ค่ะ · พร้อมตอบคำถาม', { x: 0.8, y: 5.85, w: 5.5, h: 0.4, fontSize: 16, color: HEX.soft, objectName: 'Thanks' });
  T(s, 'แหล่งข้อมูล: IEA Global EV Outlook 2025/2026 · BloombergNEF 2025 · BOI (2025) · Krungsri Research (2025) · TAI 2024 · ADB (2025) · JETRO/DLT', { x: 1.6, y: 6.5, w: 5.0, h: 0.6, fontSize: 10, color: HEX.slate, objectName: 'Sources list' });

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('written', OUT);
})().catch(e => { console.error(e); process.exit(1); });
var y0;

















