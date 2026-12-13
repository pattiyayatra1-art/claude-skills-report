// REFERENCE DECK — "การสอนนักศึกษาให้ใช้ AI" (original layouts, code-generated; pptxgenjs)
const pptxgen = require('pptxgenjs');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const sharp = require('sharp');
const fa = require('react-icons/fa');
const IL = require('./illus.js');

const OUT = process.argv[2] || 'deck.pptx';
const FONT = 'Leelawadee UI';
const HEX = { ink: '0E2A47', graphite: '163A5F', mist: 'F2F6F9', white: 'FFFFFF', green: '19C37D', deep: '0B7A54', amber: 'F5A524', amberDark: 'A15F00', teal: '13A8B8', tealDark: '0B7285', coral: 'EF5B5B', coralDark: 'C0392B', slate: '8AA0B0', line: 'D9E1E6', muted: '5B6B78', soft: 'B9C6CF', tealTint: 'D6F2F5', greenTint: 'D8F6E7', amberTint: 'FFEBCB', coralTint: 'FDE8E8' };

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE';
pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
pres.title = 'การสอนนักศึกษาให้ใช้ AI (Reference deck)';
const C = pres.SchemeColor;
const W = 13.333, M = 0.6, CW = W - 2 * M;
const NB = (t) => (typeof t === 'string' ? t.replace(/(\d+) (สัปดาห์|ขั้น|ข้อ)/g, '$1 $2') : t);
const T = (s, text, o) => s.addText(NB(text), Object.assign({ fontFace: FONT, isTextBox: true, margin: 0, color: HEX.ink, valign: 'top', fontSize: 16 }, o));
const shape = (s, type, o) => s.addShape(type, Object.assign({ line: { type: 'none' } }, o));
const rr = (s, o) => shape(s, pres.ShapeType.roundRect, Object.assign({ rectRadius: 0.12 }, o.noShadow ? {} : { shadow: { type: 'outer', blur: 8, offset: 2, angle: 90, color: '0E2A47', opacity: 0.14 } }, o));
const circle = (s, o) => shape(s, pres.ShapeType.ellipse, o);
const rect = (s, o) => shape(s, pres.ShapeType.rect, o);
const tag = (s, num, label, dark) => {
  rr(s, { x: M, y: 0.2, w: 0.5, h: 0.3, rectRadius: 0.06, noShadow: true, fill: { color: dark ? HEX.green : HEX.ink }, objectName: 'Tag pill' });
  T(s, num, { x: M, y: 0.2, w: 0.5, h: 0.3, fontSize: 12, bold: true, color: HEX.white, align: 'center', valign: 'middle', objectName: 'Tag num' });
  T(s, label, { x: M + 0.62, y: 0.2, w: 7, h: 0.3, fontSize: 12, bold: true, color: dark ? HEX.soft : HEX.muted, valign: 'middle', objectName: 'Tag label' });
};
const title = (s, lead, rest, hl) => s.addText([{ text: lead, options: { color: hl || HEX.deep, breakLine: true } }, { text: rest }], { placeholder: 'title' });
const note = (s, text, dark) => T(s, text, { x: M, y: 6.62, w: CW, h: 0.32, fontSize: 11, color: dark ? HEX.slate : HEX.muted, objectName: 'Source' });
const takeaway = (s, text, ic, y) => {
  rr(s, { x: M, y: y || 5.85, w: CW, h: 0.62, rectRadius: 0.31, fill: { color: HEX.ink }, objectName: 'Takeaway bar' });
  circle(s, { x: M + 0.1, y: (y || 5.85) + 0.07, w: 0.48, h: 0.48, fill: { color: HEX.green }, objectName: 'Takeaway dot' });
  s.addImage({ data: ic, x: M + 0.22, y: (y || 5.85) + 0.19, w: 0.24, h: 0.24, objectName: 'Takeaway icon', altText: 'ข้อสรุป' });
  T(s, text, { x: M + 0.8, y: y || 5.85, w: CW - 1.0, h: 0.62, fontSize: 17, bold: true, color: HEX.white, valign: 'middle', objectName: 'Takeaway text' });
};
async function icon(Comp, hex) {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { color: '#' + hex, size: '256' }));
  return 'image/png;base64,' + (await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer()).toString('base64');
}
function diamond(s, x, y, d, fill, img, name) {
  shape(s, pres.ShapeType.roundRect, { x, y, w: d, h: d, rotate: 45, rectRadius: 0.07, fill: { color: fill }, objectName: name + ' holder' });
  s.addImage({ data: img, x: x + d * 0.27, y: y + d * 0.27, w: d * 0.46, h: d * 0.46, objectName: name + ' icon', altText: name });
}
function iconCircle(s, x, y, d, fill, img, name) {
  circle(s, { x, y, w: d, h: d, fill: { color: fill }, objectName: name + ' circle' });
  s.addImage({ data: img, x: x + d * 0.25, y: y + d * 0.25, w: d * 0.5, h: d * 0.5, objectName: name + ' icon', altText: name });
}

(async () => {
  const art = {
    bgL: await IL.png(IL.bgLight()), bgD: await IL.png(IL.bgDark()), glow: await IL.png(IL.coverGlow()),
    laptop: await IL.png(IL.laptopScene(), 1600, 1500), brain: await IL.png(IL.brainScene(), 1400, 1200), div: await IL.png(IL.dividerArt())
  };
  const I = {};
  for (const [k, comp] of Object.entries({ robot: fa.FaRobot, grad: fa.FaGraduationCap, bulb: fa.FaLightbulb, shield: fa.FaShieldAlt, search: fa.FaSearch, pen: fa.FaPenFancy, users: fa.FaUsers, check: fa.FaCheckCircle, scale: fa.FaBalanceScale, chat: fa.FaComments, target: fa.FaBullseye, layers: fa.FaLayerGroup, clip: fa.FaClipboardCheck, lock: fa.FaLock, warn: fa.FaExclamationTriangle, book: fa.FaBook, sync: fa.FaSyncAlt, flask: fa.FaFlask, user: fa.FaUserGraduate, eye: fa.FaEye, flag: fa.FaFlagCheckered, play: fa.FaPlay, brain: fa.FaBrain })) {
    I[k + 'W'] = await icon(comp, HEX.white); I[k + 'K'] = await icon(comp, HEX.ink); I[k + 'G'] = await icon(comp, HEX.deep);
  }
  const dots = [HEX.green, HEX.teal, HEX.amber, HEX.coral].map((c, i) => ({ rect: { x: 11.81 + i * 0.24, y: 0.16, w: 0.15, h: 0.15, fill: { color: c }, rectRadius: 0.075 } }));
  const foot = (col) => [{ text: { text: 'การสอนนักศึกษาให้ใช้ AI · REFERENCE DECK', options: { x: M, y: 7.02, w: 7, h: 0.28, fontFace: FONT, fontSize: 10, color: col, margin: 0 } } }];
  const ph = (o) => ({ placeholder: { options: Object.assign({ fontFace: FONT, margin: 0, align: 'left' }, o), text: '' } });
  pres.defineSlideMaster({ title: 'PLAIN_DARK', background: { color: HEX.ink }, objects: [] });
  pres.defineSlideMaster({ title: 'CONTENT_L', background: { data: art.bgL }, objects: [...dots, ph({ name: 'title', type: 'title', x: M, y: 0.58, w: 11.2, h: 1.3, fontSize: 36, bold: true, color: HEX.ink, valign: 'top' }), ...foot(HEX.muted)], slideNumber: { x: W - M - 0.8, y: 7.02, w: 0.8, h: 0.28, fontFace: FONT, fontSize: 10, color: HEX.muted, align: 'right' } });
  pres.defineSlideMaster({ title: 'CONTENT_D', background: { data: art.bgD }, objects: [...dots, ph({ name: 'title', type: 'title', x: M, y: 0.58, w: 11.2, h: 1.3, fontSize: 36, bold: true, color: HEX.white, valign: 'top' }), ...foot(HEX.slate)], slideNumber: { x: W - M - 0.8, y: 7.02, w: 0.8, h: 0.28, fontFace: FONT, fontSize: 10, color: HEX.slate, align: 'right' } });

  // ===== 1 COVER (dark, glow rings + laptop scene on right) =====
  let s = pres.addSlide({ masterName: 'PLAIN_DARK' });
  s.addImage({ data: art.bgD, x: 0, y: 0, w: W, h: 7.5, objectName: 'Cover bg', altText: 'พื้นหลังเครือข่ายเรืองแสง' });
  s.addImage({ data: art.glow, x: 0, y: 0, w: W, h: 7.5, objectName: 'Cover glow', altText: 'วงแหวนเรืองแสง' });
  s.addImage({ data: art.laptop, x: 6.9, y: 0.7, w: 6.0, h: 5.62, objectName: 'Cover laptop scene', altText: 'ภาพประกอบแล็ปท็อปที่มีแชต AI และหมวกรับปริญญา' });
  T(s, 'TEACHING WITH AI', { x: 0.8, y: 1.3, w: 5.5, h: 0.35, fontSize: 15, bold: true, color: HEX.amber, objectName: 'Kicker' });
  s.addText([{ text: 'สอนนักศึกษา\n', options: { color: HEX.white } }, { text: 'ให้ใช้ AI\n', options: { color: HEX.green } }, { text: 'อย่างรู้เท่าทัน', options: { color: HEX.white } }], { x: 0.8, y: 1.75, w: 6.2, h: 2.9, fontFace: FONT, fontSize: 48, bold: true, margin: 0, valign: 'top', objectName: 'Cover title' });
  T(s, 'แนวทางสำหรับอาจารย์: ถามให้เป็น ตรวจให้เป็น ใช้อย่างมีจริยธรรม', { x: 0.8, y: 4.8, w: 5.6, h: 0.9, fontSize: 18, color: HEX.soft, objectName: 'Cover subtitle' });
  [['ถามให้เป็น', HEX.green], ['ตรวจให้เป็น', HEX.teal], ['ใช้อย่างมีจริยธรรม', HEX.amber]].forEach(([t, c], i) => {
    const xs = [0.8, 2.75, 4.7], ws = [1.8, 1.8, 2.35];
    rr(s, { x: xs[i], y: 6.1, w: ws[i], h: 0.46, rectRadius: 0.23, noShadow: true, fill: { color: c, transparency: 12 }, objectName: 'Cover chip ' + (i + 1) });
    T(s, t, { x: xs[i], y: 6.1, w: ws[i], h: 0.46, fontSize: 14, bold: true, color: HEX.ink, align: 'center', valign: 'middle', objectName: 'Cover chip text ' + (i + 1) });
  });

  // ===== 2 EXECUTIVE SUMMARY (4 icon rows + navy rounded panel) =====
  pres.addSection({ title: 'ภาพรวม' });
  s = pres.addSlide({ masterName: 'CONTENT_L' });
  tag(s, '00', 'สรุปสำหรับอาจารย์', false);
  title(s, 'สอน AI ด้วย 4 เสาหลัก', 'ให้นักศึกษาใช้เป็น ไม่ใช่แค่ใช้ได้');
  const rows = [['เข้าใจ AI', 'รู้ว่า AI ทำอะไรได้ และพลาดตรงไหน', 'brain', HEX.teal], ['ถามให้เป็น', 'เขียน prompt ให้ชัด มีบริบทและเป้าหมาย', 'chat', HEX.green], ['ตรวจให้เป็น', 'เทียบแหล่งอ้างอิง ไม่เชื่อคำตอบทันที', 'search', HEX.amber], ['ใช้อย่างมีจริยธรรม', 'แจ้งการใช้ AI และรักษาความเป็นส่วนตัว', 'shield', HEX.coral]];
  rows.forEach(([h, d, ic, col], i) => {
    const y = 2.0 + i * 1.12;
    rr(s, { x: M, y, w: 7.0, h: 0.98, rectRadius: 0.16, fill: { color: HEX.white }, objectName: 'Pillar card ' + (i + 1) });
    diamond(s, M + 0.22, y + 0.22, 0.54, col, I[ic + 'W'], 'Pillar ' + (i + 1));
    T(s, h, { x: M + 1.05, y: y + 0.1, w: 5.8, h: 0.38, fontSize: 20, bold: true, objectName: 'Pillar title ' + (i + 1) });
    T(s, d, { x: M + 1.05, y: y + 0.5, w: 5.8, h: 0.4, fontSize: 16, color: HEX.muted, objectName: 'Pillar desc ' + (i + 1) });
  });
  rr(s, { x: 8.0, y: 2.0, w: 4.73, h: 4.36, rectRadius: 0.3, fill: { color: HEX.ink }, objectName: 'Outcome panel' });
  s.addImage({ data: art.brain, x: 8.4, y: 3.75, w: 3.9, h: 2.5, sizing: { type: 'contain', w: 3.9, h: 2.5 }, objectName: 'Outcome art', altText: 'หลอดไฟในเครือข่ายความรู้' });
  T(s, 'หลังเรียนจบ นักศึกษาควร', { x: 8.35, y: 2.25, w: 4.1, h: 0.4, fontSize: 18, bold: true, color: HEX.amber, objectName: 'Outcome head' });
  T(s, [{ text: 'ตั้งโจทย์ให้ AI ได้ชัดเจน', options: { bullet: { indent: 18 }, breakLine: true } }, { text: 'ตรวจและแก้คำตอบด้วยแหล่งจริง', options: { bullet: { indent: 18 }, breakLine: true } }, { text: 'บอกได้ว่าใช้ AI ตรงไหนของงาน', options: { bullet: { indent: 18 } } }], { x: 8.35, y: 2.75, w: 4.1, h: 1.6, fontSize: 17, color: HEX.white, paraSpaceAfter: 6, objectName: 'Outcome bullets' });
  note(s, 'หมายเหตุ: เนื้อหาในเดคนี้เป็นแนวทางการสอนที่เสนอ ไม่ใช่ผลสำรวจหรือสถิติ');

  // ===== 3 DIVIDER 01 =====
  s = pres.addSlide({ masterName: 'PLAIN_DARK' });
  s.addImage({ data: art.div, x: 0, y: 0, w: W, h: 7.5, objectName: 'Divider art', altText: 'เครือข่ายเรืองแสงและแผงเฉียง' });
  T(s, '01', { x: 7.4, y: 1.0, w: 3.5, h: 1.3, wrap: false, fontSize: 80, bold: true, color: HEX.teal, objectName: 'Section number' });
  T(s, 'ทำไมต้องสอน\nนักศึกษาใช้ AI', { x: 7.4, y: 2.45, w: 5.4, h: 1.6, fontSize: 38, bold: true, color: HEX.white, objectName: 'Section title' });
  [['ช่องว่างที่เกิดขึ้นจริงในห้องเรียน'], ['หลักคิด: AI คือผู้ช่วย'], ['ใช้อย่างรู้เท่าทัน vs พึ่งพา']].forEach(([t], i) => {
    circle(s, { x: 7.4, y: 4.52 + i * 0.6, w: 0.22, h: 0.22, fill: { color: [HEX.green, HEX.amber, HEX.teal][i] }, objectName: 'Section bullet ' + (i + 1) });
    T(s, t, { x: 7.8, y: 4.4 + i * 0.6, w: 5, h: 0.46, fontSize: 18, color: HEX.soft, valign: 'middle', objectName: 'Section item ' + (i + 1) });
  });

  // ===== 4 PROBLEM (left navy gap panel + 3 metric rows) =====
  s = pres.addSlide({ masterName: 'CONTENT_L' });
  tag(s, '01', 'ทำไมต้องสอน', false);
  title(s, 'นักศึกษาใช้ AI อยู่แล้ว', 'สิ่งที่ขาดคือวิธีใช้ที่ถูกต้อง', HEX.tealDark);
  rr(s, { x: M, y: 2.0, w: 4.4, h: 4.36, rectRadius: 0.3, fill: { color: HEX.ink }, objectName: 'Gap panel' });
  T(s, 'ช่องว่าง', { x: M + 0.4, y: 2.3, w: 3.6, h: 0.4, fontSize: 18, bold: true, color: HEX.amber, objectName: 'Gap head' });
  circle(s, { x: M + 0.4, y: 3.0, w: 1.9, h: 1.9, fill: { color: HEX.teal, transparency: 15 }, objectName: 'Gap circle A' });
  circle(s, { x: M + 1.9, y: 3.0, w: 1.9, h: 1.9, fill: { color: HEX.green, transparency: 15 }, objectName: 'Gap circle B' });
  T(s, 'ใช้เป็น', { x: M + 0.45, y: 3.65, w: 1.3, h: 0.5, fontSize: 18, bold: true, color: HEX.white, align: 'center', valign: 'middle', objectName: 'Gap label A' });
  T(s, 'ใช้ได้', { x: M + 2.45, y: 3.65, w: 1.3, h: 0.5, fontSize: 18, bold: true, color: HEX.ink, align: 'center', valign: 'middle', objectName: 'Gap label B' });
  T(s, 'ห้องเรียนต้องเติม\nส่วนที่ซ้อนกันให้มากขึ้น', { x: M + 0.4, y: 5.25, w: 3.7, h: 0.9, fontSize: 17, color: HEX.soft, objectName: 'Gap caption' });
  const probs = [['ใช้เพื่อเร่งงาน แต่ไม่ตรวจคำตอบ', 'ส่งงานตามที่ AI เขียนโดยไม่อ่านซ้ำ', 'bolt', HEX.coral], ['ไม่รู้ว่า AI ตอบผิดได้อย่างมั่นใจ', 'ข้อมูลหรืออ้างอิงอาจไม่มีอยู่จริง', 'warn', HEX.amber], ['ไม่ชัดว่าใช้ได้แค่ไหน', 'ขอบเขตที่อนุญาตไม่ถูกบอกชัดเจน', 'scale', HEX.teal]];
  probs.forEach(([h, d, ic, col], i) => {
    const y = 2.0 + i * 1.48;
    rr(s, { x: 5.3, y, w: 7.43, h: 1.3, rectRadius: 0.18, fill: { color: HEX.white }, objectName: 'Problem card ' + (i + 1) });
    rect(s, { x: 5.3, y: y + 0.2, w: 0.09, h: 0.9, fill: { color: col }, objectName: 'Problem accent ' + (i + 1) });
    iconCircle(s, 5.65, y + 0.3, 0.7, col, I[(ic === 'bolt' ? 'target' : ic) + 'W'], 'Problem ' + (i + 1));
    T(s, h, { x: 6.6, y: y + 0.2, w: 6.0, h: 0.42, fontSize: 20, bold: true, objectName: 'Problem title ' + (i + 1) });
    T(s, d, { x: 6.6, y: y + 0.7, w: 6.0, h: 0.4, fontSize: 16, color: HEX.muted, objectName: 'Problem desc ' + (i + 1) });
  });
  note(s, 'ข้อสังเกตเชิงคุณภาพจากการสอน เพื่อใช้เปิดบทสนทนาในชั้นเรียน ไม่ใช่ผลสำรวจ');

  // ===== 5 INSIGHT (dark, giant statement + 3 glass rows) =====
  s = pres.addSlide({ masterName: 'CONTENT_D' });
  tag(s, '01', 'หลักคิด', true);
  title(s, 'AI คือผู้ช่วยคิด', 'ไม่ใช่ผู้คิดแทน', HEX.green);
  T(s, [{ text: 'ผู้ช่วย', options: { color: HEX.green, breakLine: true } }, { text: '≠ ผู้ตอบแทน', options: { color: HEX.white } }], { x: M, y: 2.2, w: 5.4, h: 2.4, fontSize: 56, bold: true, valign: 'top', objectName: 'Giant statement' });
  T(s, 'งานคิดและความรับผิดชอบ\nยังเป็นของนักศึกษา', { x: M, y: 4.85, w: 5.3, h: 1.0, fontSize: 20, color: HEX.soft, objectName: 'Insight caption' });
  [['คนตั้งโจทย์', 'กำหนดเป้าหมายและบริบทเอง', HEX.green, 'target'], ['คนตรวจ', 'ตัดสินว่าคำตอบใช้ได้หรือไม่', HEX.teal, 'search'], ['คนรับผิดชอบ', 'ชื่ออยู่บนงาน จึงต้องตอบได้', HEX.amber, 'user']].forEach(([h, d, col, ic], i) => {
    const y = 2.1 + i * 1.4;
    rr(s, { x: 6.7, y, w: 6.03, h: 1.2, rectRadius: 0.18, noShadow: true, fill: { color: HEX.white, transparency: 90 }, line: { color: col, width: 1.5 }, objectName: 'Role card ' + (i + 1) });
    iconCircle(s, 6.95, y + 0.25, 0.7, col, I[ic + 'W'], 'Role ' + (i + 1));
    T(s, h, { x: 7.9, y: y + 0.2, w: 4.6, h: 0.42, fontSize: 22, bold: true, color: HEX.white, objectName: 'Role title ' + (i + 1) });
    T(s, d, { x: 7.9, y: y + 0.68, w: 4.6, h: 0.4, fontSize: 16, color: HEX.soft, objectName: 'Role desc ' + (i + 1) });
  });

  // ===== 6 COMPARISON (centered labels, two coloured columns) =====
  s = pres.addSlide({ masterName: 'CONTENT_L' });
  tag(s, '01', 'เปรียบเทียบ', false);
  title(s, 'ใช้อย่างรู้เท่าทัน', 'ต่างจากพึ่งพา AI ตรงไหน', HEX.tealDark);
  rr(s, { x: M, y: 1.95, w: 5.0, h: 0.62, rectRadius: 0.31, noShadow: true, fill: { color: HEX.green }, objectName: 'Good header' });
  T(s, 'ใช้อย่างรู้เท่าทัน', { x: M, y: 1.95, w: 5.0, h: 0.62, fontSize: 20, bold: true, color: HEX.ink, align: 'center', valign: 'middle', objectName: 'Good header text' });
  rr(s, { x: 7.73, y: 1.95, w: 5.0, h: 0.62, rectRadius: 0.31, noShadow: true, fill: { color: HEX.coral }, objectName: 'Bad header' });
  T(s, 'พึ่งพาโดยไม่คิด', { x: 7.73, y: 1.95, w: 5.0, h: 0.62, fontSize: 20, bold: true, color: HEX.white, align: 'center', valign: 'middle', objectName: 'Bad header text' });
  const cmp = [['การถาม', 'ระบุบทบาท บริบท และรูปแบบ', 'ถามสั้น ๆ แล้วคัดลอกคำตอบ'], ['การตรวจ', 'เทียบกับตำราและแหล่งอ้างอิง', 'เชื่อทันทีเพราะอ่านลื่น'], ['การอ้างอิง', 'แจ้งว่าใช้ AI ช่วยตรงส่วนใด', 'ไม่บอกที่มาของงาน'], ['การเรียนรู้', 'ให้ AI อธิบายแล้วลองทำเอง', 'ให้ AI ทำงานแทนทั้งชิ้น']];
  cmp.forEach(([l, g, b], i) => {
    const y = 2.8 + i * 0.88;
    rr(s, { x: M, y, w: 5.0, h: 0.76, rectRadius: 0.14, fill: { color: HEX.greenTint }, objectName: 'Good cell ' + (i + 1) });
    T(s, g, { x: M + 0.25, y, w: 4.6, h: 0.76, fontSize: 17, valign: 'middle', objectName: 'Good text ' + (i + 1) });
    rr(s, { x: 7.73, y, w: 5.0, h: 0.76, rectRadius: 0.14, fill: { color: HEX.coralTint }, objectName: 'Bad cell ' + (i + 1) });
    T(s, b, { x: 7.98, y, w: 4.6, h: 0.76, fontSize: 17, valign: 'middle', objectName: 'Bad text ' + (i + 1) });
    rr(s, { x: 5.78, y: y + 0.08, w: 1.77, h: 0.6, rectRadius: 0.3, noShadow: true, fill: { color: HEX.ink }, objectName: 'Row label ' + (i + 1) });
    T(s, l, { x: 5.78, y: y + 0.08, w: 1.77, h: 0.6, fontSize: 16, bold: true, color: HEX.white, align: 'center', valign: 'middle', objectName: 'Row label text ' + (i + 1) });
  });
  note(s, 'ข้อสรุปของผู้จัดทำ: จุดสังเกตสำหรับอาจารย์ใช้ประเมินพฤติกรรมการใช้ AI ในห้องเรียน');

  // ===== 7 PROCESS A — 5-part prompt (numbered circles on dashed rail + example bar) =====
  s = pres.addSlide({ masterName: 'CONTENT_L' });
  tag(s, '02', 'ทักษะที่ 1: ถามให้เป็น', false);
  title(s, 'สูตร Prompt 5 องค์ประกอบ', 'ที่นักศึกษาจำและใช้ได้ทันที', HEX.deep);
  const P5 = [['บทบาท', 'ให้ AI เป็นใคร', HEX.green, 'user'], ['บริบท', 'เรากำลังทำอะไร', HEX.teal, 'book'], ['งาน', 'ต้องการอะไรกันแน่', HEX.amber, 'target'], ['รูปแบบ', 'ตอบเป็นแบบไหน', HEX.coral, 'layers'], ['ตรวจ', 'ให้บอกข้อจำกัด', HEX.graphite, 'check']];
  const cw5 = 2.2, gap5 = (CW - 5 * cw5) / 4;
  s.addShape(pres.ShapeType.line, { x: M + cw5 / 2, y: 2.62, w: CW - cw5, h: 0, line: { color: HEX.teal, width: 2, dashType: 'dash' }, objectName: 'Prompt rail' });
  P5.forEach(([h, d, col, ic], i) => {
    const x = M + i * (cw5 + gap5);
    circle(s, { x: x + cw5 / 2 - 0.5, y: 2.12, w: 1.0, h: 1.0, fill: { color: col }, line: { color: HEX.white, width: 4 }, shadow: { type: 'outer', blur: 8, offset: 2, angle: 90, color: '0E2A47', opacity: 0.2 }, objectName: 'Prompt node ' + (i + 1) });
    s.addImage({ data: I[ic + 'W'], x: x + cw5 / 2 - 0.25, y: 2.37, w: 0.5, h: 0.5, objectName: 'Prompt icon ' + (i + 1), altText: h });
    rr(s, { x, y: 3.35, w: cw5, h: 1.55, rectRadius: 0.16, fill: { color: HEX.white }, objectName: 'Prompt card ' + (i + 1) });
    T(s, String(i + 1), { x: x + 0.2, y: 3.45, w: 0.5, h: 0.5, fontSize: 28, bold: true, color: col === HEX.graphite ? HEX.ink : col, objectName: 'Prompt digit ' + (i + 1) });
    T(s, h, { x: x + 0.2, y: 3.95, w: cw5 - 0.3, h: 0.42, fontSize: 21, bold: true, objectName: 'Prompt name ' + (i + 1) });
    T(s, d, { x: x + 0.2, y: 4.42, w: cw5 - 0.3, h: 0.4, fontSize: 15, color: HEX.muted, objectName: 'Prompt desc ' + (i + 1) });
  });
  rr(s, { x: M, y: 5.2, w: CW, h: 1.2, rectRadius: 0.22, fill: { color: HEX.ink }, objectName: 'Example bar' });
  T(s, 'ตัวอย่าง', { x: M + 0.3, y: 5.3, w: 1.6, h: 0.4, fontSize: 16, bold: true, color: HEX.amber, objectName: 'Example label' });
  T(s, '“คุณเป็นติวเตอร์สถิติ  ฉันเรียนปี 2 กำลังทำรายงาน  อธิบายค่า p-value เป็นข้อ ๆ ไม่เกิน 5 ข้อ และบอกว่าควรตรวจอะไรซ้ำ”', { x: M + 0.3, y: 5.68, w: CW - 0.6, h: 0.65, fontSize: 16, color: HEX.white, objectName: 'Example prompt' });

  // ===== 8 PROCESS B — teaching sequence (ascending staircase) =====
  s = pres.addSlide({ masterName: 'CONTENT_L' });
  tag(s, '02', 'กระบวนการสอน', false);
  title(s, 'สอน 4 ขั้นต่อเนื่อง', 'จากดูให้เห็น สู่ทำเองอย่างรับผิดชอบ', HEX.tealDark);
  const ST = [['สาธิต', 'อาจารย์โชว์ให้ดู', HEX.teal, 'eye', 'ดูเดโมสด'], ['ลองทำ', 'ทำเป็นคู่ในโจทย์เล็ก', HEX.green, 'users', 'ฝึกเป็นคู่'], ['ตรวจสอบ', 'เทียบกับแหล่งอ้างอิงจริง', HEX.amber, 'search', 'เช็กลิสต์'], ['สะท้อนคิด', 'บันทึกว่าใช้ AI อย่างไร', HEX.coral, 'sync', 'บันทึกสั้น ๆ']];
  const sw = 2.85, sg = (CW - 4 * sw) / 3;
  ST.forEach(([h, d, col, ic, act], i) => {
    const x = M + i * (sw + sg); const top = 4.05 - i * 0.5; const hgt = 6.4 - top;
    rr(s, { x, y: top, w: sw, h: hgt, rectRadius: 0.2, fill: { color: HEX.white }, objectName: 'Step block ' + (i + 1) });
    rect(s, { x: x + 0.25, y: top, w: sw - 0.5, h: 0.09, fill: { color: col }, objectName: 'Step cap ' + (i + 1) });
    iconCircle(s, x + 0.25, top - 0.55, 0.9, col, I[ic + 'W'], 'Step ' + (i + 1));
    T(s, '0' + (i + 1), { x: x + sw - 1.45, y: top + 0.15, w: 1.25, h: 0.8, wrap: false, fontSize: 40, bold: true, color: col === HEX.amber ? HEX.amberDark : col, align: 'right', objectName: 'Step digit ' + (i + 1) });
    T(s, h, { x: x + 0.25, y: top + 0.62, w: sw - 0.5, h: 0.5, fontSize: 24, bold: true, objectName: 'Step name ' + (i + 1) });
    T(s, d, { x: x + 0.25, y: top + 1.2, w: sw - 0.5, h: 0.9, fontSize: 16, color: HEX.muted, objectName: 'Step desc ' + (i + 1) });
    rr(s, { x: x + 0.25, y: 5.82, w: sw - 0.5, h: 0.4, rectRadius: 0.23, noShadow: true, fill: { color: col, transparency: 82 }, objectName: 'Step activity ' + (i + 1) });
    T(s, 'กิจกรรม: ' + act, { x: x + 0.25, y: 5.82, w: sw - 0.5, h: 0.4, fontSize: 14, bold: true, align: 'center', valign: 'middle', objectName: 'Step activity text ' + (i + 1) });
  });
  note(s, 'ลำดับขั้นเป็นข้อเสนอสำหรับปรับใช้ตามรายวิชา');

  // ===== 9 DATA VIZ — proposed assessment weights (native bars) =====
  s = pres.addSlide({ masterName: 'CONTENT_L' });
  tag(s, '03', 'การประเมินผล', false);
  title(s, 'ให้คะแนนที่ “กระบวนการ”', 'ไม่ใช่แค่ผลงานสุดท้าย', HEX.deep);
  const WT = [['ผลงานและเนื้อหา', 40, HEX.teal], ['กระบวนการเขียน prompt', 25, HEX.green], ['การตรวจสอบและอ้างอิง', 20, HEX.amber], ['การสะท้อนคิด', 15, HEX.coral]];
  rr(s, { x: M, y: 1.95, w: 7.7, h: 4.4, rectRadius: 0.22, fill: { color: HEX.white }, objectName: 'Chart card' });
  T(s, 'สัดส่วนคะแนนที่เสนอ (ตัวอย่างสำหรับปรับใช้)', { x: M + 0.35, y: 2.1, w: 7, h: 0.4, fontSize: 16, bold: true, color: HEX.muted, objectName: 'Chart caption' });
  WT.forEach(([l, v, col], i) => {
    const y = 2.7 + i * 0.9;
    T(s, l, { x: M + 0.35, y, w: 4, h: 0.35, fontSize: 17, bold: true, objectName: 'Bar label ' + (i + 1) });
    rr(s, { x: M + 0.35, y: y + 0.4, w: 6.2, h: 0.3, rectRadius: 0.15, noShadow: true, fill: { color: HEX.line }, objectName: 'Bar track ' + (i + 1) });
    rr(s, { x: M + 0.35, y: y + 0.4, w: 6.2 * v / 40, h: 0.3, rectRadius: 0.15, noShadow: true, fill: { color: col }, objectName: 'Bar ' + (i + 1) });
    T(s, v + '%', { x: M + 6.45, y: y + 0.2, w: 1.1, h: 0.6, wrap: false, fontSize: 24, bold: true, color: col === HEX.amber ? HEX.amberDark : (col === HEX.green ? HEX.deep : col === HEX.teal ? HEX.tealDark : HEX.coralDark), align: 'right', valign: 'middle', objectName: 'Bar value ' + (i + 1) });
  });
  rr(s, { x: 8.7, y: 1.95, w: 4.03, h: 4.4, rectRadius: 0.3, fill: { color: HEX.ink }, objectName: 'Rubric panel' });
  T(s, 'สิ่งที่ให้นักศึกษาส่ง', { x: 9.05, y: 2.2, w: 3.4, h: 0.4, fontSize: 18, bold: true, color: HEX.amber, objectName: 'Rubric head' });
  T(s, [{ text: 'ผลงานฉบับสุดท้าย', options: { bullet: { indent: 18 }, breakLine: true } }, { text: 'prompt ที่ใช้จริงและเหตุผล', options: { bullet: { indent: 18 }, breakLine: true } }, { text: 'รายการที่ตรวจและแก้ไข', options: { bullet: { indent: 18 }, breakLine: true } }, { text: 'ข้อความสะท้อนคิดสั้น ๆ', options: { bullet: { indent: 18 } } }], { x: 9.05, y: 2.75, w: 3.45, h: 2.7, fontSize: 17, color: HEX.white, paraSpaceAfter: 8, objectName: 'Rubric bullets' });
  s.addImage({ data: I.clipG, x: 11.75, y: 5.35, w: 0.7, h: 0.7, objectName: 'Rubric watermark', altText: 'เช็กลิสต์' });
  note(s, 'ตัวเลขร้อยละเป็นสัดส่วนที่ผู้จัดทำเสนอเพื่อเป็นตัวอย่าง ไม่ได้มาจากงานวิจัยหรือข้อมูลจริง');

  // ===== 10 TIMELINE (dark, glowing rail, alternating cards) =====
  s = pres.addSlide({ masterName: 'CONTENT_D' });
  tag(s, '04', 'แผนการสอน', true);
  title(s, 'แผน 8 สัปดาห์', 'จากรู้จักเครื่องมือสู่โครงงานจริง', HEX.green);
  const TL = [['สัปดาห์ 1–2', 'รู้จัก AI และข้อจำกัด', HEX.teal], ['สัปดาห์ 3–4', 'ฝึก prompt 5 องค์ประกอบ', HEX.green], ['สัปดาห์ 5–6', 'ตรวจสอบและอ้างอิง', HEX.amber], ['สัปดาห์ 7', 'จริยธรรมและความเป็นส่วนตัว', HEX.coral], ['สัปดาห์ 8', 'โครงงานสรุป + สะท้อนคิด', HEX.teal]];
  const tx0 = 1.95, tstep = 2.36;
  rect(s, { x: M, y: 4.2, w: CW, h: 0.07, fill: { color: HEX.teal, transparency: 55 }, objectName: 'Timeline glow' });
  rect(s, { x: M, y: 4.22, w: CW, h: 0.03, fill: { color: '8CF5C8' }, objectName: 'Timeline line' });
  TL.forEach(([w, d, col], i) => {
    const cx = tx0 + i * tstep; const up = i % 2 === 0;
    circle(s, { x: cx - 0.22, y: 4.0, w: 0.46, h: 0.46, fill: { color: col }, line: { color: HEX.white, width: 3 }, objectName: 'Milestone ' + (i + 1) });
    rect(s, { x: cx - 0.01, y: up ? 3.3 : 4.46, w: 0.025, h: up ? 0.7 : 0.49, fill: { color: col }, objectName: 'Stem ' + (i + 1) });
    const cy = up ? 1.95 : 4.95;
    rr(s, { x: cx - 1.15, y: cy, w: 2.3, h: 1.35, rectRadius: 0.16, noShadow: true, fill: { color: HEX.white, transparency: 90 }, line: { color: col, width: 1.5 }, objectName: 'Milestone card ' + (i + 1) });
    T(s, w, { x: cx - 1.0, y: cy + 0.1, w: 2.0, h: 0.4, fontSize: 18, bold: true, color: col === HEX.teal ? '7FE3EE' : col === HEX.coral ? 'FF9C9C' : col, objectName: 'Milestone week ' + (i + 1) });
    T(s, d, { x: cx - 1.0, y: cy + 0.52, w: 2.0, h: 0.8, fontSize: 15, color: HEX.white, objectName: 'Milestone text ' + (i + 1) });
  });
  note(s, 'จำนวนสัปดาห์เป็นตัวอย่างข้อเสนอ ปรับตามหน่วยกิตและเวลาเรียนจริงของรายวิชา', true);

  // ===== 11 RISKS — 4 columns, risk top / handling bottom =====
  s = pres.addSlide({ masterName: 'CONTENT_L' });
  tag(s, '05', 'ข้อควรระวัง', false);
  title(s, '4 ความเสี่ยงที่ต้องสอนคู่กัน', 'พร้อมวิธีรับมือที่ทำได้ทันที', HEX.coralDark);
  const RK = [['ความถูกต้อง', 'AI ตอบผิดได้อย่างมั่นใจ', 'ตรวจกับแหล่งอ้างอิงเสมอ', HEX.coral, 'warn'], ['ข้อมูลส่วนตัว', 'ข้อมูลส่วนตัวหลุดไปกับ prompt', 'ไม่ใส่ข้อมูลที่ระบุตัวตน', HEX.teal, 'lock'], ['ความซื่อสัตย์', 'ส่งงานที่ไม่ใช่ความคิดตนเอง', 'แจ้งการใช้ AI ทุกครั้ง', HEX.amber, 'scale'], ['อคติ', 'คำตอบเอนเอียงบางมุมมอง', 'เทียบหลายแหล่งและมุมมอง', HEX.green, 'eye']];
  const rw = 2.8, rg = (CW - 4 * rw) / 3;
  RK.forEach(([h, r, f, col, ic], i) => {
    const x = M + i * (rw + rg);
    rr(s, { x, y: 1.95, w: rw, h: 3.75, rectRadius: 0.2, fill: { color: HEX.white }, objectName: 'Risk card ' + (i + 1) });
    rr(s, { x, y: 1.95, w: rw, h: 1.25, rectRadius: 0.2, noShadow: true, fill: { color: col }, objectName: 'Risk head ' + (i + 1) });
    rect(s, { x, y: 2.75, w: rw, h: 0.45, fill: { color: col }, objectName: 'Risk head fill ' + (i + 1) });
    s.addImage({ data: I[ic + 'W'], x: x + 0.25, y: 2.2, w: 0.5, h: 0.5, objectName: 'Risk icon ' + (i + 1), altText: h });
    T(s, h, { x: x + 0.9, y: 2.2, w: rw - 1.0, h: 0.5, fontSize: 20, bold: true, color: HEX.white, valign: 'middle', objectName: 'Risk name ' + (i + 1) });
    T(s, 'ความเสี่ยง', { x: x + 0.25, y: 3.4, w: rw - 0.5, h: 0.3, fontSize: 13, bold: true, color: HEX.muted, objectName: 'Risk label ' + (i + 1) });
    T(s, r, { x: x + 0.25, y: 3.72, w: rw - 0.5, h: 0.85, fontSize: 17, objectName: 'Risk text ' + (i + 1) });
    rect(s, { x: x + 0.25, y: 4.62, w: rw - 0.5, h: 0.02, fill: { color: HEX.line }, objectName: 'Risk divider ' + (i + 1) });
    T(s, 'วิธีรับมือ', { x: x + 0.25, y: 4.7, w: rw - 0.5, h: 0.3, fontSize: 13, bold: true, color: HEX.deep, objectName: 'Fix label ' + (i + 1) });
    T(s, f, { x: x + 0.25, y: 5.0, w: rw - 0.5, h: 0.65, fontSize: 16, bold: true, objectName: 'Fix text ' + (i + 1) });
  });
  takeaway(s, 'สอนความเสี่ยงควบคู่กับทักษะ — ไม่ใช่ห้ามใช้', I.bulbK === undefined ? I.bulbW : I.bulbW, 5.85);

  // ===== 12 CLOSING (bookend: brain art left, text right) =====
  s = pres.addSlide({ masterName: 'PLAIN_DARK' });
  s.addImage({ data: art.bgD, x: 0, y: 0, w: W, h: 7.5, objectName: 'Closing bg', altText: 'พื้นหลังเครือข่ายเรืองแสง' });
  s.addImage({ data: art.brain, x: 0.2, y: 1.3, w: 5.8, h: 4.97, objectName: 'Closing art', altText: 'หลอดไฟในเครือข่ายความรู้' });
  T(s, 'สรุป', { x: 6.5, y: 0.95, w: 3, h: 0.4, fontSize: 16, bold: true, color: HEX.amber, objectName: 'Closing kicker' });
  s.addText([{ text: 'ให้นักศึกษา', options: { color: HEX.white, breakLine: true } }, { text: 'ถามเป็น ตรวจเป็น', options: { color: HEX.green, breakLine: true } }, { text: 'รับผิดชอบเป็น', options: { color: HEX.green } }], { x: 6.5, y: 1.4, w: 6.3, h: 2.3, fontFace: FONT, fontSize: 38, bold: true, margin: 0, valign: 'top', objectName: 'Closing title' });
  [['เริ่มจากสาธิตให้เห็นจริงในห้อง', HEX.green], ['ให้คะแนนกระบวนการ ไม่ใช่แค่ผลงาน', HEX.teal], ['สอนความเสี่ยงควบคู่ทักษะ', HEX.amber]].forEach(([t, col], i) => {
    const y = 3.95 + i * 0.78;
    rr(s, { x: 6.5, y, w: 6.2, h: 0.62, rectRadius: 0.31, noShadow: true, fill: { color: HEX.white, transparency: 90 }, line: { color: col, width: 1.5 }, objectName: 'Takeaway pill ' + (i + 1) });
    circle(s, { x: 6.62, y: y + 0.11, w: 0.4, h: 0.4, fill: { color: col }, objectName: 'Takeaway num dot ' + (i + 1) });
    T(s, String(i + 1), { x: 6.62, y: y + 0.11, w: 0.4, h: 0.4, fontSize: 15, bold: true, color: HEX.ink, align: 'center', valign: 'middle', objectName: 'Takeaway num ' + (i + 1) });
    T(s, t, { x: 7.2, y, w: 5.4, h: 0.62, fontSize: 18, color: HEX.white, valign: 'middle', objectName: 'Takeaway text ' + (i + 1) });
  });
  T(s, 'REFERENCE DECK · ใช้เป็นต้นแบบการจัดวาง ไม่ใช่เนื้อหาสำเร็จรูป', { x: 6.5, y: 6.6, w: 6.3, h: 0.35, fontSize: 12, color: HEX.slate, objectName: 'Closing footer' });

  await pres.writeFile({ fileName: OUT });
  console.log('wrote', OUT);
})();
