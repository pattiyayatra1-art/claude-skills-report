const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const { applyTheme } = require("/root/.claude/skills/synced/ecdf4cc6-c971-413a-bf4a-2677bfafbdc3_b2b5884a-3434-4d31-a4f9-ab5369a135d9/pptx/scripts/apply_theme.js");

const THEME = {
  name: "Template 1 - Light Photo",
  headFontFace: "Prompt",
  bodyFontFace: "Sarabun",
  colors: {
    dk1: "1B2A2F", lt1: "FFFFFF", dk2: "0B4F4A", lt2: "EAF1EF",
    accent1: "0B4F4A", accent2: "F2A33A", accent3: "2E8B7F",
    accent4: "7FB7AE", accent5: "5B7C99", accent6: "A8B5B2",
    hlink: "0B6E99", folHlink: "6B5B95",
  },
};

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "Template 1 - Light + Full-bleed Photo";
pres.author = "Template";
const C = pres.SchemeColor;
const W = 13.333, H = 7.5, M = 0.6;
const IMG = (n) => `/tmp/claude-0/-home-user-claude-skills-report/5fb4d156-7248-5c57-96c1-85852f886c34/scratchpad/build/img/${n}.jpg`;

async function icon(Comp, color = "#FFFFFF") {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { color, size: "256" }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

// ---------- Layouts ----------
const footer = (color) => ({ text: { text: "ชื่อบริษัท · Company Name", options: { x: M, y: 6.95, w: 6, h: 0.3, fontSize: 10, color, isTextBox: true, margin: 0, objectName: "Footer" } } });
const sn = { x: W - M - 0.6, y: 6.95, w: 0.6, h: 0.3, fontSize: 10, color: C.text2, align: "right" };

pres.defineSlideMaster({
  title: "COVER", background: { color: "FFFFFF" },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.9, y: 2.3, w: 6.6, h: 2.2, fontSize: 44, bold: true, color: C.background1, valign: "bottom", align: "left", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "subtitle", type: "body", x: 0.9, y: 4.7, w: 6.6, h: 1.1, fontSize: 20, color: C.background1, valign: "top", align: "left", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "DIVIDER", background: { color: "FFFFFF" },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 7.7, y: 3.2, w: 4.9, h: 1.9, fontSize: 36, bold: true, color: C.background1, valign: "top", align: "left", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "subtitle", type: "body", x: 7.7, y: 5.2, w: 4.9, h: 1.2, fontSize: 18, color: C.background1, valign: "top", align: "left", margin: 0 }, text: "" } },
  ],
});
["CONTENT", "CONTENT2"].forEach((nm, k) => pres.defineSlideMaster({
  title: nm, background: { path: IMG(k ? "bg_b" : "bg_a") },
  slideNumber: sn,
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.45, w: W - 2 * M, h: 0.9, fontSize: 36, bold: true, color: C.text2, valign: "middle", align: "left", margin: 0 }, text: "" } },
    footer(C.text2),
  ],
}));
pres.defineSlideMaster({
  title: "HALF", background: { path: IMG("bg_a") },
  slideNumber: { x: M + 5.3, y: 6.95, w: 0.6, h: 0.3, fontSize: 10, color: C.text2, align: "right" },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.8, w: 5.9, h: 1.7, fontSize: 36, bold: true, color: C.text2, valign: "top", align: "left", margin: 0 }, text: "" } },
    footer(C.text2),
  ],
});
pres.defineSlideMaster({
  title: "CLOSING", background: { color: "FFFFFF" },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.9, y: 2.6, w: 8, h: 1.5, fontSize: 54, bold: true, color: C.background1, valign: "bottom", align: "left", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "subtitle", type: "body", x: 0.9, y: 4.3, w: 8, h: 1.2, fontSize: 20, color: C.background1, valign: "top", align: "left", margin: 0 }, text: "" } },
  ],
});


// two-tone title: first part dark teal, second part lighter teal (or amber on dark)
const TT = (a, b, c2) => [{ text: a }, { text: b, options: { color: c2 || C.accent3 } }];

// helper: full-bleed photo + tint overlay
function photo(slide, name, x, y, w, h, alt) {
  slide.addImage({ path: IMG(name), x, y, w, h, sizing: { type: "cover", w, h }, altText: alt, objectName: "Photo " + alt });
}

// helper: decorative corner shapes on content slides (added first, so they sit behind everything)
function deco(slide) {
  slide.addShape(pres.ShapeType.ellipse, { x: W - 1.15, y: -0.55, w: 1.6, h: 1.6, fill: { color: C.accent2, transparency: 25 }, line: { type: "none" }, objectName: "Deco circle accent" });
  slide.addShape(pres.ShapeType.ellipse, { x: W - 2.35, y: 0.55, w: 0.28, h: 0.28, fill: { color: C.accent1 }, line: { type: "none" }, objectName: "Deco dot" });
}
const _add = pres.addSlide.bind(pres);
let _n = 0;
pres.addSlide = (o) => { if (o && o.masterName === "CONTENT") o = Object.assign({}, o, { masterName: _n++ % 2 ? "CONTENT2" : "CONTENT" }); const sl = _add(o); if (o && (o.masterName === "CONTENT" || o.masterName === "CONTENT2")) deco(sl); return sl; };

(async () => {
  const ic = {
    shield: await icon(fa.FaShieldAlt), globe: await icon(fa.FaGlobe), hand: await icon(fa.FaHandshake),
    cogs: await icon(fa.FaCogs), mobile: await icon(fa.FaMobileAlt), sitemap: await icon(fa.FaSitemap),
    tie: await icon(fa.FaUserTie), seed: await icon(fa.FaSeedling), heart: await icon(fa.FaHeartbeat), check: await icon(fa.FaCheckCircle),
    target: await icon(fa.FaBullseye), chart: await icon(fa.FaChartLine), users: await icon(fa.FaUsers),
    bulb: await icon(fa.FaLightbulb), flag: await icon(fa.FaFlagCheckered), leaf: await icon(fa.FaLeaf),
    gear: await icon(fa.FaCog), search: await icon(fa.FaSearch), rocket: await icon(fa.FaRocket),
  };

  // 1 COVER
  let s = pres.addSlide({ masterName: "COVER" });
  photo(s, "p1", 0, 0, W, H, "cover background");
  s.addShape(pres.ShapeType.rect, { x: 0, y: 0, w: 8.3, h: H, fill: { color: C.accent1, transparency: 22 }, line: { type: "none" }, objectName: "Cover overlay" });
  s.addShape(pres.ShapeType.ellipse, { x: 7.4, y: 1.2, w: 4.8, h: 4.8, fill: { type: "none" }, line: { color: C.accent2, width: 3 }, objectName: "Cover ring" });
  s.addShape(pres.ShapeType.ellipse, { x: 10.6, y: 5.2, w: 3.6, h: 3.6, fill: { color: C.accent2, transparency: 15 }, line: { type: "none" }, objectName: "Cover circle accent" });
  s.addShape(pres.ShapeType.ellipse, { x: 11.9, y: 0.7, w: 0.5, h: 0.5, fill: { color: C.background1 }, line: { type: "none" }, objectName: "Cover dot" });
  s.addText([{ text: "ชื่อหัวข้อการนำเสนอ", options: { breakLine: true } }, { text: "Presentation Title", options: { color: C.accent2 } }], { placeholder: "title" });
  s.addText("ชื่อผู้นำเสนอ · หน่วยงาน · วันที่", { placeholder: "subtitle" });
  s.addNotes("เปลี่ยนภาพพื้นหลัง: คลิกขวาที่ภาพ > Change Picture. ใช้ภาพสัดส่วน 16:9 ความละเอียด 1920x1080 ขึ้นไป");

  // 2 AGENDA
  s = pres.addSlide({ masterName: "CONTENT" });
  s.addText(TT("สารบัญ", " / Agenda"), { placeholder: "title" });
  const ag = [["ภาพรวม", "Overview", ic.target], ["สถานการณ์", "Situation", ic.search], ["กลยุทธ์", "Strategy", ic.bulb], ["แผนงาน", "Action plan", ic.rocket], ["ผลลัพธ์", "Outcomes", ic.chart]];
  const colW = (W - 2 * M) / 5;
  ag.forEach(([th, en, im], i) => {
    const cx = M + colW * i + colW / 2;
    s.addShape(pres.ShapeType.ellipse, { x: cx - 0.6, y: 2.4, w: 1.2, h: 1.2, fill: { color: i === 2 ? C.accent2 : C.accent1 }, line: { type: "none" }, objectName: "Agenda circle " + (i + 1) });
    s.addImage({ data: im, x: cx - 0.3, y: 2.7, w: 0.6, h: 0.6, altText: en + " icon", objectName: "Agenda icon " + (i + 1) });
    s.addText(th, { x: cx - colW / 2 + 0.1, y: 3.9, w: colW - 0.2, h: 0.5, fontSize: 20, bold: true, color: C.text2, align: "center", isTextBox: true, margin: 0, objectName: "Agenda label " + (i + 1) });
    s.addText(en, { x: cx - colW / 2 + 0.1, y: 4.4, w: colW - 0.2, h: 0.4, fontSize: 14, color: C.text1, align: "center", isTextBox: true, margin: 0, objectName: "Agenda sub " + (i + 1) });
  });
  s.addNotes("แทนไอคอน/ข้อความได้ตามหัวข้อจริง. ลดเหลือ 3-4 หัวข้อได้โดยลบกลุ่มทั้งชุด (วงกลม+ไอคอน+ข้อความ)");

  // 3 DIVIDER
  s = pres.addSlide({ masterName: "DIVIDER" });
  photo(s, "p2", 0, 0, 7.1, H, "section photo");
  s.addShape(pres.ShapeType.rect, { x: 7.1, y: 0, w: W - 7.1, h: H, fill: { color: C.accent1 }, line: { type: "none" }, objectName: "Divider panel" });
  s.addShape(pres.ShapeType.ellipse, { x: 6.35, y: 0.8, w: 1.2, h: 1.2, fill: { color: C.accent2 }, line: { color: C.background1, width: 5 }, objectName: "Divider seam circle" });
  s.addShape(pres.ShapeType.ellipse, { x: W - 2.2, y: 5.7, w: 3.4, h: 3.4, fill: { color: C.accent3, transparency: 60 }, line: { type: "none" }, objectName: "Divider deco circle" });
  s.addText("01", { x: 7.7, y: 1.3, w: 4.9, h: 1.8, fontSize: 96, bold: true, color: C.accent2, isTextBox: true, margin: 0, objectName: "Section number" });
  s.addText([{ text: "ชื่อหัวข้อหลัก", options: { breakLine: true } }, { text: "Section Title", options: { color: C.accent2 } }], { placeholder: "title" });
  s.addText("ประโยคอธิบายสั้น ๆ ของหัวข้อนี้", { placeholder: "subtitle" });

  // 4 HALF photo + bullets
  s = pres.addSlide({ masterName: "HALF" });
  photo(s, "p4", 7.0, 0, W - 7.0, H, "half-bleed photo");
  s.addText(TT("ประเด็นสำคัญ", "ของหัวข้อ"), { placeholder: "title" });
  s.addText([
    { text: "ประเด็นที่หนึ่ง: อธิบายสั้น กระชับ ไม่เกิน 2 บรรทัด", options: { bullet: true, breakLine: true } },
    { text: "ประเด็นที่สอง: ใช้ตัวเลขหรือข้อเท็จจริงสนับสนุน", options: { bullet: true, breakLine: true } },
    { text: "ประเด็นที่สาม: เชื่อมโยงกับเป้าหมายของงาน", options: { bullet: true } },
  ], { x: M, y: 2.8, w: 5.9, h: 3.4, fontSize: 18, color: C.text1, paraSpaceAfter: 14, valign: "top", isTextBox: true, margin: 0, objectName: "Body bullets" });

  // 5 THREE CARDS
  s = pres.addSlide({ masterName: "CONTENT" });
  s.addText(TT("3 ", "ขั้นตอนหลัก"), { placeholder: "title" });
  const cards = [["วิเคราะห์", "สรุปสถานการณ์และปัญหาที่ต้องแก้ไขด้วยข้อมูลที่ตรวจสอบได้", ic.search], ["ออกแบบ", "กำหนดแนวทางและแผนงานที่สอดคล้องกับเป้าหมาย", ic.bulb], ["ลงมือทำ", "ดำเนินการตามแผน วัดผล และปรับปรุงต่อเนื่อง", ic.rocket]];
  const cw = 3.8, gap = (W - 2 * M - 3 * cw) / 2;
  cards.forEach(([h, b, im], i) => {
    const x = M + i * (cw + gap);
    s.addShape(pres.ShapeType.roundRect, { x, y: 1.9, w: cw, h: 4.4, rectRadius: 0.12, fill: { color: C.background2 }, line: { type: "none" }, objectName: "Card " + (i + 1) });
    s.addShape(pres.ShapeType.ellipse, { x: x + 0.4, y: 2.3, w: 1.0, h: 1.0, fill: { color: C.accent1 }, line: { type: "none" }, objectName: "Card circle " + (i + 1) });
    s.addImage({ data: im, x: x + 0.65, y: 2.55, w: 0.5, h: 0.5, altText: h + " icon", objectName: "Card icon " + (i + 1) });
    s.addText(String(i + 1), { x: x + cw - 1.2, y: 2.2, w: 0.8, h: 1.0, fontSize: 54, bold: true, color: C.accent2, align: "right", isTextBox: true, margin: 0, objectName: "Card number " + (i + 1) });
    s.addText(h, { x: x + 0.4, y: 3.7, w: cw - 0.8, h: 0.6, fontSize: 24, bold: true, color: C.text2, isTextBox: true, margin: 0, objectName: "Card title " + (i + 1) });
    s.addText(b, { x: x + 0.4, y: 4.4, w: cw - 0.8, h: 1.6, fontSize: 16, color: C.text1, valign: "top", isTextBox: true, margin: 0, objectName: "Card body " + (i + 1) });
  });

  // 6 STATS + CHART
  s = pres.addSlide({ masterName: "CONTENT" });
  s.addText(TT("ตัวเลข", "ที่ต้องจำ"), { placeholder: "title" });
  [["68%", "อัตราความสำเร็จของโครงการ"], ["1,450", "จำนวนผู้เข้าร่วมทั้งหมด"], ["x2.4", "การเติบโตเทียบกับปีก่อน"]].forEach(([n, l], i) => {
    const y = 1.8 + i * 1.65;
    s.addText(n, { x: M, y, w: 4.6, h: 1.0, fontSize: 60, bold: true, color: i === 0 ? C.accent2 : C.accent1, isTextBox: true, margin: 0, valign: "bottom", objectName: "Stat " + (i + 1) });
    s.addText(l, { x: M, y: y + 1.0, w: 4.6, h: 0.45, fontSize: 16, color: C.text1, isTextBox: true, margin: 0, objectName: "Stat label " + (i + 1) });
  });
  const months = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค."];
  const vals = [18, 22, 25, 31, 46, 38, 41, 44];
  s.addChart(pres.charts.BAR, [{ name: "ยอดขาย", labels: months, values: vals }], {
    x: 5.8, y: 1.7, w: 6.9, h: 4.9, barDir: "col", barGapWidthPct: 45,
    chartColors: vals.map((v, i) => (i === 4 ? "F2A33A" : "7FB7AE")),
    showTitle: true, title: "ยอดขายรายเดือน (ล้านบาท)", titleFontSize: 16, titleColor: "0B4F4A", titleFontFace: "+mn-lt",
    showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 14, dataLabelColor: "1B2A2F", dataLabelFontFace: "+mn-lt",
    catAxisLabelColor: "1B2A2F", catAxisLabelFontSize: 14, catAxisLabelFontFace: "+mn-lt",
    valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: false,
    objectName: "Bar chart",
  });
  s.addNotes("คลิกขวาที่กราฟ > Edit Data เพื่อแก้ตัวเลข. แท่งสีส้มคือแท่งที่ต้องการเน้น (แก้สีได้ที่ Format Data Point)");

  // 7 PHOTO MOSAIC + points
  s = pres.addSlide({ masterName: "CONTENT" });
  s.addText(TT("วัตถุประสงค์", " / Purpose"), { placeholder: "title" });
  photo(s, "p3", M, 1.7, 3.6, 4.9, "mosaic large");
  photo(s, "p4", M + 3.8, 1.7, 2.4, 2.4, "mosaic small top");
  s.addImage({ path: IMG("p5"), x: M + 3.8, y: 4.3, w: 2.3, h: 2.3, rounding: true, altText: "mosaic circle", objectName: "Photo mosaic circle" });
  [["1", "เป้าหมายหลัก", "อธิบายสิ่งที่ต้องการบรรลุให้ชัดเจน"], ["2", "ขอบเขตงาน", "ระบุกลุ่มเป้าหมายและช่วงเวลา"], ["3", "ผลที่คาดหวัง", "วัดผลได้ด้วยตัวชี้วัดที่กำหนด"]].forEach(([n, h, b], i) => {
    const y = 1.9 + i * 1.6;
    s.addShape(pres.ShapeType.ellipse, { x: 7.4, y, w: 0.8, h: 0.8, fill: { color: i === 1 ? C.accent2 : C.accent1 }, line: { type: "none" }, objectName: "Point circle " + n });
    s.addText(n, { x: 7.4, y, w: 0.8, h: 0.8, fontSize: 24, bold: true, color: C.background1, align: "center", valign: "middle", isTextBox: true, margin: 0, objectName: "Point number " + n });
    s.addText(h, { x: 8.5, y: y - 0.05, w: 4.2, h: 0.5, fontSize: 22, bold: true, color: C.text2, isTextBox: true, margin: 0, objectName: "Point title " + n });
    s.addText(b, { x: 8.5, y: y + 0.45, w: 4.2, h: 0.8, fontSize: 16, color: C.text1, valign: "top", isTextBox: true, margin: 0, objectName: "Point body " + n });
  });

  // 8 QUOTE
  s = pres.addSlide({ masterName: "HALF" });
  photo(s, "p5", 7.0, 0, W - 7.0, H, "quote photo");
  s.addText("“คำพูดสำคัญหรือข้อความที่ต้องการเน้นให้จำ”", { placeholder: "title" });
  s.addText("ชื่อผู้กล่าว\nตำแหน่ง / ที่มา", { x: M, y: 3.0, w: 5.9, h: 1.0, fontSize: 18, color: C.text1, isTextBox: true, margin: 0, valign: "top", objectName: "Quote attribution" });

  // 9 PROCESS
  s = pres.addSlide({ masterName: "CONTENT" });
  s.addText(TT("แผนการ", "ดำเนินงาน"), { placeholder: "title" });
  const st = [["ไตรมาส 1", "เตรียมการ", "วางแผนและตั้งทีม"], ["ไตรมาส 2", "พัฒนา", "สร้างต้นแบบและทดสอบ"], ["ไตรมาส 3", "เปิดตัว", "ใช้งานจริงและสื่อสาร"], ["ไตรมาส 4", "ขยายผล", "ประเมินและต่อยอด"]];
  const pw = (W - 2 * M) / 4;
  s.addShape(pres.ShapeType.line, { x: M + pw / 2, y: 2.55, w: pw * 3, h: 0, line: { color: C.accent4, width: 3 }, objectName: "Timeline line" });
  st.forEach(([q, h, b], i) => {
    const cx = M + pw * i + pw / 2;
    s.addShape(pres.ShapeType.ellipse, { x: cx - 0.45, y: 2.1, w: 0.9, h: 0.9, fill: { color: i === 2 ? C.accent2 : C.accent1 }, line: { color: C.background1, width: 4 }, objectName: "Step circle " + (i + 1) });
    s.addText(String(i + 1), { x: cx - 0.45, y: 2.1, w: 0.9, h: 0.9, fontSize: 24, bold: true, color: C.background1, align: "center", valign: "middle", isTextBox: true, margin: 0, objectName: "Step number " + (i + 1) });
    s.addShape(pres.ShapeType.roundRect, { x: cx - pw / 2 + 0.15, y: 3.4, w: pw - 0.3, h: 2.8, rectRadius: 0.1, fill: { color: C.background2 }, line: { type: "none" }, objectName: "Step card " + (i + 1) });
    s.addText(q, { x: cx - pw / 2 + 0.4, y: 3.6, w: pw - 0.8, h: 0.4, fontSize: 14, color: C.accent3, bold: true, isTextBox: true, margin: 0, objectName: "Step period " + (i + 1) });
    s.addText(h, { x: cx - pw / 2 + 0.4, y: 4.05, w: pw - 0.8, h: 0.55, fontSize: 22, bold: true, color: C.text2, isTextBox: true, margin: 0, objectName: "Step title " + (i + 1) });
    s.addText(b, { x: cx - pw / 2 + 0.4, y: 4.7, w: pw - 0.8, h: 1.3, fontSize: 16, color: C.text1, valign: "top", isTextBox: true, margin: 0, objectName: "Step body " + (i + 1) });
  });

  const T = (sl, text, o) => sl.addText(text, Object.assign({ isTextBox: true, margin: 0 }, o));

  // A DONUT KPIs
  s = pres.addSlide({ masterName: "CONTENT" });
  s.addText(TT("สัดส่วน", "และประสิทธิภาพ"), { placeholder: "title" });
  [[68, "0B4F4A", "ความพึงพอใจ", "ผู้ตอบแบบสำรวจที่พอใจมาก"], [40, "F2A33A", "ยอดขายออนไลน์", "สัดส่วนต่อยอดขายรวม"], [55, "2E8B7F", "ลูกค้าประจำ", "ซื้อซ้ำภายใน 90 วัน"]].forEach(([v, col, h, b], i) => {
    const x = M + i * 4.2 + 0.2;
    s.addChart(pres.charts.DOUGHNUT, [{ name: h, labels: ["ค่าที่วัดได้", "ส่วนที่เหลือ"], values: [v, 100 - v] }], {
      x, y: 1.7, w: 3.4, h: 3.4, holeSize: 72, chartColors: [col, "EAF1EF"], showLegend: false, showTitle: false,
      showLabel: false, showValue: false, showPercent: false, dataBorder: { pt: 2, color: "FFFFFF" }, objectName: "Donut " + (i + 1),
    });
    T(s, v + "%", { x, y: 2.95, w: 3.4, h: 0.9, fontSize: 44, bold: true, color: col === "F2A33A" ? C.text1 : C.text2, align: "center", valign: "middle", objectName: "Donut value " + (i + 1) });
    T(s, h, { x, y: 5.3, w: 3.4, h: 0.5, fontSize: 22, bold: true, color: C.text2, align: "center", objectName: "Donut label " + (i + 1) });
    T(s, b, { x, y: 5.85, w: 3.4, h: 0.6, fontSize: 14, color: C.text1, align: "center", valign: "top", objectName: "Donut caption " + (i + 1) });
  });
  s.addNotes("คลิกขวาที่โดนัท > Edit Data แก้ค่าตัวเลข แล้วแก้ข้อความตรงกลางให้ตรงกัน");

  // B HEXAGON FOCUS AREAS
  s = pres.addSlide({ masterName: "CONTENT" });
  s.addText(TT("ประเด็นเชิงกลยุทธ์", " / Focus Areas"), { placeholder: "title" });
  s.addShape(pres.ShapeType.rect, { x: 0, y: 1.8, w: W, h: 1.9, fill: { color: C.background2 }, line: { type: "none" }, objectName: "Focus band" });
  const hx = [["ความปลอดภัย", "มาตรฐานและการป้องกันความเสี่ยง", ic.shield], ["ตลาดโลก", "ขยายสู่ตลาดต่างประเทศ", ic.globe], ["พันธมิตร", "สร้างเครือข่ายความร่วมมือ", ic.hand], ["ระบบอัตโนมัติ", "ลดงานซ้ำและเพิ่มความเร็ว", ic.cogs], ["ดิจิทัล", "แพลตฟอร์มและแอปพลิเคชัน", ic.mobile], ["ความยั่งยืน", "ลดผลกระทบต่อสิ่งแวดล้อม", ic.seed]];
  const hp = (W - 2 * M) / 6;
  hx.forEach(([h, b, im], i) => {
    const cx = M + hp * i + hp / 2;
    s.addShape(pres.ShapeType.hexagon, { x: cx - 0.8, y: 2.0, w: 1.6, h: 1.5, fill: { color: i % 2 ? C.accent2 : C.accent1 }, line: { color: C.background1, width: 4 }, objectName: "Hex " + (i + 1) });
    s.addImage({ data: im, x: cx - 0.3, y: 2.45, w: 0.6, h: 0.6, altText: h + " icon", objectName: "Hex icon " + (i + 1) });
    T(s, h, { x: cx - hp / 2 + 0.05, y: 4.0, w: hp - 0.1, h: 0.5, fontSize: 18, bold: true, color: C.text2, align: "center", objectName: "Hex label " + (i + 1) });
    T(s, b, { x: cx - hp / 2 + 0.1, y: 4.55, w: hp - 0.2, h: 1.2, fontSize: 14, color: C.text1, align: "center", valign: "top", objectName: "Hex caption " + (i + 1) });
  });

  s.addShape(pres.ShapeType.roundRect, { x: M, y: 5.55, w: W - 2 * M, h: 1.0, rectRadius: 0.12, fill: { color: C.accent1 }, line: { type: "none" }, objectName: "Focus summary band" });
  T(s, "สรุป: ทั้ง 6 ประเด็นเชื่อมโยงกับเป้าหมายหลักขององค์กร", { x: M + 0.4, y: 5.55, w: W - 2 * M - 0.8, h: 1.0, fontSize: 20, bold: true, color: C.background1, valign: "middle", objectName: "Focus summary text" });

  // C CYCLE
  s = pres.addSlide({ masterName: "CONTENT" });
  s.addText(TT("วงจรการทำงาน", " / Cycle"), { placeholder: "title" });
  const cx0 = W / 2, cy0 = 4.15, R = 1.9;
  s.addShape(pres.ShapeType.ellipse, { x: cx0 - R, y: cy0 - R, w: 2 * R, h: 2 * R, fill: { type: "none" }, line: { color: C.accent4, width: 3, dashType: "dash" }, objectName: "Cycle ring" });
  s.addShape(pres.ShapeType.ellipse, { x: cx0 - 0.95, y: cy0 - 0.95, w: 1.9, h: 1.9, fill: { color: C.accent1 }, line: { color: C.background1, width: 5 }, objectName: "Cycle center" });
  T(s, "แกนหลัก\nCore", { x: cx0 - 0.95, y: cy0 - 0.95, w: 1.9, h: 1.9, fontSize: 18, bold: true, color: C.background1, align: "center", valign: "middle", objectName: "Cycle center text" });
  const cyc = [["รวบรวมข้อมูล", "สำรวจและเก็บข้อมูลจากแหล่งที่เชื่อถือได้", ic.search, 0, -1, "r"], ["ทดลอง", "ทดสอบแนวคิดในวงจำกัด", ic.bulb, 1, 0, "r"], ["วัดผล", "เทียบผลกับตัวชี้วัดที่ตั้งไว้", ic.chart, 0, 1, "r"], ["ปรับปรุง", "นำบทเรียนกลับไปพัฒนาต่อ", ic.cogs, -1, 0, "l"]];
  cyc.forEach(([h, b, im, dx, dy, side], i) => {
    const px = cx0 + dx * R, py = cy0 + dy * R;
    s.addShape(pres.ShapeType.ellipse, { x: px - 0.6, y: py - 0.6, w: 1.2, h: 1.2, fill: { color: i === 1 ? C.accent2 : C.accent3 }, line: { color: C.background1, width: 4 }, objectName: "Cycle node " + (i + 1) });
    s.addImage({ data: im, x: px - 0.28, y: py - 0.28, w: 0.56, h: 0.56, altText: h + " icon", objectName: "Cycle icon " + (i + 1) });
    const lx = side === "r" ? px + 0.8 : px - 0.8 - 3.2;
    T(s, h, { x: lx, y: py - 0.5, w: 3.2, h: 0.5, fontSize: 20, bold: true, color: C.text2, align: side === "r" ? "left" : "right", objectName: "Cycle label " + (i + 1) });
    T(s, b, { x: lx, y: py, w: 3.2, h: 0.8, fontSize: 14, color: C.text1, align: side === "r" ? "left" : "right", valign: "top", objectName: "Cycle caption " + (i + 1) });
  });

  // D HIERARCHY
  s = pres.addSlide({ masterName: "CONTENT" });
  s.addText(TT("โครงสร้าง", "องค์กร"), { placeholder: "title" });
  const bw = 3.4, kids = [["ฝ่ายผลิต", "วางแผนการผลิต", "ควบคุมคุณภาพ"], ["ฝ่ายขาย", "ลูกค้าองค์กร", "ตลาดออนไลน์"], ["ฝ่ายสนับสนุน", "บัญชีและการเงิน", "บุคคลและธุรการ"]];
  const kx = (i) => M + 0.2 + i * 4.2 + bw / 2 + 0.1;
  s.addShape(pres.ShapeType.roundRect, { x: W / 2 - 1.9, y: 1.65, w: 3.8, h: 0.9, rectRadius: 0.1, fill: { color: C.accent1 }, line: { type: "none" }, objectName: "Org top" });
  T(s, "ผู้อำนวยการ", { x: W / 2 - 1.9, y: 1.65, w: 3.8, h: 0.9, fontSize: 20, bold: true, color: C.background1, align: "center", valign: "middle", objectName: "Org top text" });
  const lc = { color: "7FB7AE", width: 2.5 };
  s.addShape(pres.ShapeType.line, { x: W / 2, y: 2.55, w: 0, h: 0.5, line: lc, objectName: "Org line top" });
  s.addShape(pres.ShapeType.line, { x: kx(0), y: 3.05, w: kx(2) - kx(0), h: 0, line: lc, objectName: "Org line bar" });
  kids.forEach(([h, a, b], i) => {
    s.addShape(pres.ShapeType.line, { x: kx(i), y: 3.05, w: 0, h: 0.4, line: lc, objectName: "Org line " + (i + 1) });
    s.addShape(pres.ShapeType.roundRect, { x: kx(i) - bw / 2, y: 3.45, w: bw, h: 0.85, rectRadius: 0.1, fill: { color: i === 1 ? C.accent2 : C.accent3 }, line: { type: "none" }, objectName: "Org child " + (i + 1) });
    T(s, h, { x: kx(i) - bw / 2, y: 3.45, w: bw, h: 0.85, fontSize: 18, bold: true, color: i === 1 ? C.text1 : C.background1, align: "center", valign: "middle", objectName: "Org child text " + (i + 1) });
    [a, b].forEach((t, j) => {
      s.addShape(pres.ShapeType.roundRect, { x: kx(i) - bw / 2 + 0.3, y: 4.65 + j * 0.95, w: bw - 0.6, h: 0.75, rectRadius: 0.1, fill: { color: C.background2 }, line: { type: "none" }, objectName: "Org leaf " + (i + 1) + "." + (j + 1) });
      T(s, t, { x: kx(i) - bw / 2 + 0.3, y: 4.65 + j * 0.95, w: bw - 0.6, h: 0.75, fontSize: 16, color: C.text2, align: "center", valign: "middle", objectName: "Org leaf text " + (i + 1) + "." + (j + 1) });
    });
  });

  // E CHEVRON PROCESS
  s = pres.addSlide({ masterName: "CONTENT" });
  s.addText(TT("ขั้นตอนการทำงาน ", "5 ระยะ"), { placeholder: "title" });
  const chv = [["ศึกษา", "รวบรวมข้อมูลเบื้องต้น", ic.search, C.accent1], ["วางแผน", "กำหนดเป้าหมายและงบประมาณ", ic.flag, C.accent3], ["ออกแบบ", "สร้างต้นแบบและรับฟังความเห็น", ic.bulb, C.accent5], ["ดำเนินการ", "ลงมือทำตามแผนงาน", ic.rocket, C.accent2], ["ประเมินผล", "วัดผลและสรุปบทเรียน", ic.chart, C.accent1]];
  const cwid = 2.75, step = (W - 2 * M - cwid) / 4;
  chv.forEach(([h, b, im, col], i) => {
    const x = M + i * step;
    s.addShape(pres.ShapeType.chevron, { x, y: 1.9, w: cwid, h: 1.2, fill: { color: col }, line: { color: C.background1, width: 3 }, objectName: "Chevron " + (i + 1) });
    T(s, h, { x: x + 0.55, y: 1.9, w: cwid - 1.1, h: 1.2, fontSize: 18, bold: true, color: i === 3 ? C.text1 : C.background1, align: "center", valign: "middle", objectName: "Chevron text " + (i + 1) });
    const mx = x + cwid / 2;
    s.addShape(pres.ShapeType.ellipse, { x: mx - 0.5, y: 3.5, w: 1.0, h: 1.0, fill: { color: col }, line: { type: "none" }, objectName: "Chevron icon circle " + (i + 1) });
    s.addImage({ data: im, x: mx - 0.25, y: 3.75, w: 0.5, h: 0.5, altText: h + " icon", objectName: "Chevron icon " + (i + 1) });
    T(s, b, { x: mx - 1.1, y: 4.8, w: 2.2, h: 1.2, fontSize: 14, color: C.text1, align: "center", valign: "top", objectName: "Chevron caption " + (i + 1) });
  });

  // F BIG CIRCLE PHOTO + ICON LIST
  s = pres.addSlide({ masterName: "CONTENT" });
  s.addText(TT("ศูนย์นวัตกรรม", " / Innovation Center"), { placeholder: "title" });
  s.addShape(pres.ShapeType.ellipse, { x: -1.9, y: 1.75, w: 6.9, h: 6.9, fill: { type: "none" }, line: { color: C.accent2, width: 3 }, objectName: "Circle ring" });
  s.addImage({ path: IMG("p4"), x: -1.6, y: 2.05, w: 6.3, h: 6.3, rounding: true, sizing: { type: "cover", w: 6.3, h: 6.3 }, altText: "circle photo", objectName: "Photo big circle" });
  [["วิจัยและพัฒนา", "ทีมนักวิจัยทำงานร่วมกับพันธมิตร", ic.bulb], ["ควบคุมคุณภาพ", "มาตรฐานสากลทุกขั้นตอน", ic.check], ["สุขภาพและความปลอดภัย", "ผ่านการรับรองจากหน่วยงานที่เกี่ยวข้อง", ic.heart], ["ผู้เชี่ยวชาญ", "บุคลากรกว่า 50 คน", ic.tie]].forEach(([h, b, im], i) => {
    const y = 1.85 + i * 1.2;
    s.addShape(pres.ShapeType.ellipse, { x: 5.9, y, w: 0.9, h: 0.9, fill: { color: i % 2 ? C.accent2 : C.accent1 }, line: { type: "none" }, objectName: "List circle " + (i + 1) });
    s.addImage({ data: im, x: 6.15, y: y + 0.25, w: 0.4, h: 0.4, altText: h + " icon", objectName: "List icon " + (i + 1) });
    T(s, h, { x: 7.1, y: y - 0.02, w: 5.6, h: 0.5, fontSize: 20, bold: true, color: C.text2, objectName: "List title " + (i + 1) });
    T(s, b, { x: 7.1, y: y + 0.48, w: 5.6, h: 0.45, fontSize: 14, color: C.text1, valign: "top", objectName: "List body " + (i + 1) });
  });

  // 10 CLOSING
  s = pres.addSlide({ masterName: "CLOSING" });
  photo(s, "p6", 0, 0, W, H, "closing background");
  s.addShape(pres.ShapeType.rect, { x: 0, y: 0, w: W, h: H, fill: { color: C.text2, transparency: 35 }, line: { type: "none" }, objectName: "Closing overlay" });
  s.addText([{ text: "ขอบคุณครับ/ค่ะ", options: { breakLine: true } }, { text: "Thank you", options: { color: C.accent2 } }], { placeholder: "title" });
  s.addText("อีเมล · โทรศัพท์ · เว็บไซต์", { placeholder: "subtitle" });

  await pres.writeFile({ fileName: "template1-light-photo.pptx" });
  await applyTheme("template1-light-photo.pptx", THEME);
  console.log("done");
})();
