const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const { applyTheme } = require("/root/.claude/skills/synced/ecdf4cc6-c971-413a-bf4a-2677bfafbdc3_b2b5884a-3434-4d31-a4f9-ab5369a135d9/pptx/scripts/apply_theme.js");

const THEME = {
  name: "Template 1 - Light Photo",
  headFontFace: "Tahoma",
  bodyFontFace: "Tahoma",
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
pres.defineSlideMaster({
  title: "CONTENT", background: { color: "FFFFFF" },
  slideNumber: sn,
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.45, w: W - 2 * M, h: 0.9, fontSize: 36, bold: true, color: C.text2, valign: "middle", align: "left", margin: 0 }, text: "" } },
    footer(C.text2),
  ],
});
pres.defineSlideMaster({
  title: "HALF", background: { color: "FFFFFF" },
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

// helper: full-bleed photo + tint overlay
function photo(slide, name, x, y, w, h, alt) {
  slide.addImage({ path: IMG(name), x, y, w, h, sizing: { type: "cover", w, h }, altText: alt, objectName: "Photo " + alt });
}

(async () => {
  const ic = {
    target: await icon(fa.FaBullseye), chart: await icon(fa.FaChartLine), users: await icon(fa.FaUsers),
    bulb: await icon(fa.FaLightbulb), flag: await icon(fa.FaFlagCheckered), leaf: await icon(fa.FaLeaf),
    gear: await icon(fa.FaCog), search: await icon(fa.FaSearch), rocket: await icon(fa.FaRocket),
  };

  // 1 COVER
  let s = pres.addSlide({ masterName: "COVER" });
  photo(s, "p1", 0, 0, W, H, "cover background");
  s.addShape(pres.ShapeType.rect, { x: 0, y: 0, w: 8.3, h: H, fill: { color: C.accent1, transparency: 22 }, line: { type: "none" }, objectName: "Cover overlay" });
  s.addText("ชื่อหัวข้อการนำเสนอ\nPresentation Title", { placeholder: "title" });
  s.addText("ชื่อผู้นำเสนอ · หน่วยงาน · วันที่", { placeholder: "subtitle" });
  s.addNotes("เปลี่ยนภาพพื้นหลัง: คลิกขวาที่ภาพ > Change Picture. ใช้ภาพสัดส่วน 16:9 ความละเอียด 1920x1080 ขึ้นไป");

  // 2 AGENDA
  s = pres.addSlide({ masterName: "CONTENT" });
  s.addText("สารบัญ / Agenda", { placeholder: "title" });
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
  s.addText("01", { x: 7.7, y: 1.3, w: 4.9, h: 1.8, fontSize: 96, bold: true, color: C.accent2, isTextBox: true, margin: 0, objectName: "Section number" });
  s.addText("ชื่อหัวข้อหลัก\nSection Title", { placeholder: "title" });
  s.addText("ประโยคอธิบายสั้น ๆ ของหัวข้อนี้", { placeholder: "subtitle" });

  // 4 HALF photo + bullets
  s = pres.addSlide({ masterName: "HALF" });
  photo(s, "p4", 7.0, 0, W - 7.0, H, "half-bleed photo");
  s.addText("ประเด็นสำคัญของหัวข้อ", { placeholder: "title" });
  s.addText([
    { text: "ประเด็นที่หนึ่ง: อธิบายสั้น กระชับ ไม่เกิน 2 บรรทัด", options: { bullet: true, breakLine: true } },
    { text: "ประเด็นที่สอง: ใช้ตัวเลขหรือข้อเท็จจริงสนับสนุน", options: { bullet: true, breakLine: true } },
    { text: "ประเด็นที่สาม: เชื่อมโยงกับเป้าหมายของงาน", options: { bullet: true } },
  ], { x: M, y: 2.8, w: 5.9, h: 3.4, fontSize: 18, color: C.text1, paraSpaceAfter: 14, valign: "top", isTextBox: true, margin: 0, objectName: "Body bullets" });

  // 5 THREE CARDS
  s = pres.addSlide({ masterName: "CONTENT" });
  s.addText("3 ขั้นตอนหลัก", { placeholder: "title" });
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
  s.addText("ตัวเลขที่ต้องจำ", { placeholder: "title" });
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
  s.addText("วัตถุประสงค์ / Purpose", { placeholder: "title" });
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
  s.addText("แผนการดำเนินงาน", { placeholder: "title" });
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

  // 10 CLOSING
  s = pres.addSlide({ masterName: "CLOSING" });
  photo(s, "p6", 0, 0, W, H, "closing background");
  s.addShape(pres.ShapeType.rect, { x: 0, y: 0, w: W, h: H, fill: { color: C.text2, transparency: 35 }, line: { type: "none" }, objectName: "Closing overlay" });
  s.addText("ขอบคุณครับ/ค่ะ\nThank you", { placeholder: "title" });
  s.addText("อีเมล · โทรศัพท์ · เว็บไซต์", { placeholder: "subtitle" });

  await pres.writeFile({ fileName: "template1-light-photo.pptx" });
  await applyTheme("template1-light-photo.pptx", THEME);
  console.log("done");
})();
