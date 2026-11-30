// Template 1 v4 - Light + Photo, circle shape language. See DESIGN-NOTES.md
const pptxgen = require("pptxgenjs");
const JSZip = require("jszip");
const fs = require("fs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const { applyTheme } = require("/root/.claude/skills/synced/ecdf4cc6-c971-413a-bf4a-2677bfafbdc3_b2b5884a-3434-4d31-a4f9-ab5369a135d9/pptx/scripts/apply_theme.js");

const OUT = process.argv[2] || "template1-light-photo.pptx";
const HERE = __dirname;
const THEME = {
  name: "Template 1 - Light Photo",
  headFontFace: "Prompt",
  bodyFontFace: "Sarabun",
  colors: {
    dk1: "1B2A2F", lt1: "FFFFFF", dk2: "0B4F4A", lt2: "EAF1EF",
    accent1: "0B4F4A", accent2: "F2A33A", accent3: "5E6E6B",
    accent4: "7FB7AE", accent5: "D5E4E0", accent6: "B7700D",
    hlink: "0B6E99", folHlink: "6B5B95",
  },
};
const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "Template 1 - Light + Photo";
const C = pres.SchemeColor;
const PREVIEW = process.env.PREVIEW === "1";
const REG = {};
const _def = pres.defineSlideMaster.bind(pres);
pres.defineSlideMaster = (o) => {
  REG[o.title] = (o.objects || []).filter((x) => x.placeholder && String(x.placeholder.text).startsWith("PIC:"))
    .map((x) => { const p = x.placeholder.options; return { name: p.name, geom: x.placeholder.text.slice(4), x: p.x, y: p.y, w: p.w, h: p.h }; });
  return _def(o);
};
const _add = pres.addSlide.bind(pres);
pres.addSlide = (o) => { const sl = _add(o); sl.__layout = o.masterName; return sl; };
let PREVIEW_IMG = null;
function photos(s) {
  (REG[s.__layout] || []).forEach((p, i) => {
    if (!PREVIEW) return s.addText("", { placeholder: p.name });
    const o = { data: PREVIEW_IMG, x: p.x, y: p.y, w: p.w, h: p.h, sizing: { type: "cover", w: p.w, h: p.h }, altText: "photo placeholder", objectName: "Preview " + p.geom + " " + (i + 1) };
    if (p.geom === "ellipse") o.rounding = true;
    s.addImage(o);
  });
}
const W = 13.333, H = 7.5, M = 0.6;
// semantic colours
const TEAL = C.accent1, AMBER = C.accent2, MUTED = C.accent3, MIST = C.background2, INK = C.text1, WHITE = C.background1;

async function png(svgOrComp, color, size = 256) {
  const svg = typeof svgOrComp === "string" ? svgOrComp
    : ReactDOMServer.renderToStaticMarkup(React.createElement(svgOrComp, { color, size: String(size) }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

// ---------- layouts ----------
const PIC = (name, geom, x, y, w, h) => ({ placeholder: { options: { name, type: "body", x, y, w, h, fontSize: 14, color: MUTED, align: "center", valign: "middle" }, text: "PIC:" + geom } });
const PH = (name, x, y, w, h, o) => ({ placeholder: { options: Object.assign({ name, type: name === "title" ? "title" : "body", x, y, w, h, margin: 0, align: "left", valign: "top" }, o), text: "" } });
const EYEBROW = (x, y, w, color) => PH("eyebrow", x, y, w, 0.32, { fontSize: 14, bold: true, color, charSpacing: 1.5 });
const TITLE = (x, y, w, color, size = 36, h = 0.85) => PH("title", x, y, w, h, { fontSize: size, bold: true, color, valign: "middle" });

function layouts(ring) {
  const num = (dark) => ({ x: W - M - 0.52, y: 0.42, w: 0.52, h: 0.52, fontSize: 12, bold: true, color: dark ? WHITE : TEAL, align: "center", valign: "middle" });
  const ringImg = { image: { data: ring, x: W - M - 0.52, y: 0.42, w: 0.52, h: 0.52 } };
  const std = (title, extra = [], bg = "FFFFFF") => pres.defineSlideMaster({
    title, background: { color: bg }, slideNumber: num(false),
    objects: [ringImg, ...extra],
  });
  // dark full-panel cover / closing: teal panel left, circle photo bleeding right
  pres.defineSlideMaster({
    title: "COVER", background: { color: "FFFFFF" },
    objects: [
      { rect: { x: 0, y: 0, w: 7.6, h: H, fill: { color: TEAL } } },
      PIC("photo", "ellipse", 6.5, -0.6, 8.7, 8.7),
      EYEBROW(0.8, 1.55, 5.4, AMBER),
      TITLE(0.8, 2.0, 5.6, WHITE, 44, 2.4),
      PH("subtitle", 0.8, 4.55, 5.4, 1.0, { fontSize: 18, color: WHITE }),
    ],
  });
  pres.defineSlideMaster({
    title: "DIVIDER", background: { color: "0B4F4A" },
    objects: [EYEBROW(0.8, 2.25, 6, AMBER), TITLE(0.8, 2.7, 6.8, WHITE, 44, 1.9), PH("subtitle", 0.8, 4.75, 6.2, 1.0, { fontSize: 18, color: WHITE })],
  });
  std("CONTENT", [EYEBROW(M, 0.42, 10.5, C.accent6), TITLE(M, 0.74, 10.8, TEAL)]);
  std("AGENDA", [PIC("photo", "ellipse", -3.9, -0.35, 8.2, 8.2), EYEBROW(5.2, 0.42, 6.2, C.accent6), TITLE(5.2, 0.74, 6.4, TEAL)]);
  std("TEXT_CIRCLE", [EYEBROW(M, 0.42, 10.5, C.accent6), TITLE(M, 0.74, 10.8, TEAL), PIC("photo", "ellipse", 7.5, 1.55, 5.3, 5.3)]);
  std("ARCHES", [EYEBROW(M, 0.42, 10.5, C.accent6), TITLE(M, 0.74, 10.8, TEAL),
    ...[0, 1, 2].map((i) => PIC("photo" + (i + 1), "arch", M + i * (3.65 + 0.59), 1.9, 3.65, 2.7))]);
  std("ARCH_RIGHT", [EYEBROW(M, 0.42, 7.6, C.accent6), TITLE(M, 0.74, 7.8, TEAL), PIC("photo", "arch", 8.75, 1.05, 4.0, 6.6)]);
  pres.defineSlideMaster({
    title: "STATS", background: { color: "FFFFFF" }, slideNumber: num(false),
    objects: [{ rect: { x: 0, y: 0, w: 5.1, h: H, fill: { color: TEAL } } }, ringImg, EYEBROW(M, 0.42, 4.2, AMBER), TITLE(M, 0.74, 4.3, WHITE, 32, 1.3)],
  });
  std("QUOTE", [PIC("photo", "ellipse", -1.3, 0.9, 6.6, 6.6)]);
  std("TEAM", [EYEBROW(M, 0.42, 10.5, C.accent6), TITLE(M, 0.74, 10.8, TEAL),
    ...[0, 1, 2, 3].map((i) => PIC("photo" + (i + 1), "ellipse", M + i * 3.033 + (3.033 - 2.5) / 2, 1.95, 2.5, 2.5))]);
}

// ---------- helpers ----------
const T = (s, text, o) => s.addText(text, Object.assign({ isTextBox: true, margin: 0, valign: "top" }, o));
const shadow = () => ({ type: "outer", color: "0B4F4A", opacity: 0.14, blur: 12, offset: 3, angle: 90 });
function iconCircle(s, img, x, y, d, fill, name, alt) {
  s.addShape(pres.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: fill }, line: { type: "none" }, objectName: name + " circle" });
  const k = d * 0.46;
  s.addImage({ data: img, x: x + (d - k) / 2, y: y + (d - k) / 2, w: k, h: k, altText: alt, objectName: name + " icon" });
}
function takeaway(s, img, text, y = 5.85) {
  s.addShape(pres.ShapeType.roundRect, { x: M, y, w: W - 2 * M, h: 0.95, rectRadius: 0.08, fill: { color: MIST }, line: { type: "none" }, objectName: "Takeaway band" });
  iconCircle(s, img, M + 0.25, y + 0.17, 0.62, TEAL, "Takeaway", "key point icon");
  T(s, text, { x: M + 1.1, y, w: W - 2 * M - 1.4, h: 0.95, fontSize: 18, bold: true, color: TEAL, valign: "middle", objectName: "Takeaway text" });
}
const photoNote = "ช่องภาพ: คลิกไอคอนรูปภาพตรงกลางช่อง แล้วเลือกภาพ ภาพจะถูกตัดตามรูปทรงให้อัตโนมัติ (ภาพแนวนอนความละเอียด 1920 px ขึ้นไป)";

(async () => {
  const ring = await png('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><circle cx="128" cy="128" r="116" fill="none" stroke="#F2A33A" stroke-width="14"/></svg>');
  const w = (c) => png(c, "#FFFFFF");
  const t = (c) => png(c, "#0B4F4A");
  const ic = {
    check: await t(fa.FaCheck), bulb: await w(fa.FaLightbulb), seed: await w(fa.FaSeedling), chip: await w(fa.FaMicrochip),
    hand: await w(fa.FaHandsHelping), flag: await w(fa.FaFlag), drop: await t(fa.FaTint), sun: await t(fa.FaSun),
    chart: await t(fa.FaChartLine), truck: await t(fa.FaTruck), shield: await t(fa.FaShieldAlt), users: await t(fa.FaUsers),
    mail: await w(fa.FaEnvelope), phone: await w(fa.FaPhoneAlt), web: await w(fa.FaGlobeAsia), quote: null,
  };
  PREVIEW_IMG = await png('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200"><rect width="1200" height="1200" fill="#DCE8E5"/><g transform="translate(600 600)" fill="none" stroke="#9FC3BB" stroke-width="16" stroke-linejoin="round"><rect x="-90" y="-70" width="180" height="140" rx="14"/><circle cx="-35" cy="-22" r="18"/><path d="M-90 55 L-25 -5 L20 35 L50 10 L90 45"/></g></svg>');
  layouts(ring);

  // 1 COVER
  let s = pres.addSlide({ masterName: "COVER" });
  photos(s);
  s.addText("COMPANY NAME · 2026", { placeholder: "eyebrow" });
  s.addText([{ text: "เกษตรอัจฉริยะ", options: { breakLine: true } }, { text: "เพื่ออนาคตที่ยั่งยืน", options: { color: AMBER } }], { placeholder: "title" });
  s.addText("แผนกลยุทธ์ปี 2026–2028", { placeholder: "subtitle" });
  T(s, "ชื่อผู้นำเสนอ  |  ตำแหน่ง  |  15 มกราคม 2026", { x: 0.8, y: 6.35, w: 5.6, h: 0.4, fontSize: 14, color: WHITE, objectName: "Presenter" });
  s.addNotes(photoNote);

  // 2 AGENDA
  s = pres.addSlide({ masterName: "AGENDA" });
  photos(s);
  s.addText("AGENDA", { placeholder: "eyebrow" });
  s.addText("หัวข้อการนำเสนอ", { placeholder: "title" });
  [["ภาพรวมองค์กร", "วิสัยทัศน์ ภารกิจ และจุดแข็ง"], ["สถานการณ์ตลาด", "แนวโน้มและโอกาสที่สำคัญ"], ["กลยุทธ์หลัก", "3 เสาหลักของการเติบโต"], ["แผนดำเนินงาน", "ไทม์ไลน์ 4 ระยะ"], ["เป้าหมายและตัวชี้วัด", "ผลลัพธ์ที่วัดได้"]].forEach(([h, d], i) => {
    const y = 1.95 + i * 0.98;
    T(s, String(i + 1).padStart(2, "0"), { x: 5.2, y, w: 0.9, h: 0.7, fontSize: 28, bold: true, color: TEAL, fontFace: "Prompt", objectName: "Agenda no " + (i + 1) });
    T(s, h, { x: 6.25, y: y + 0.02, w: 6.4, h: 0.4, fontSize: 20, bold: true, color: INK, objectName: "Agenda item " + (i + 1) });
    T(s, d, { x: 6.25, y: y + 0.42, w: 6.4, h: 0.32, fontSize: 14, color: MUTED, objectName: "Agenda desc " + (i + 1) });
    if (i < 4) s.addShape(pres.ShapeType.line, { x: 5.2, y: y + 0.88, w: 7.5, h: 0, line: { color: "D5E4E0", width: 1 }, objectName: "Agenda rule " + (i + 1) });
  });
  s.addNotes(photoNote);

  // 3 DIVIDER
  s = pres.addSlide({ masterName: "DIVIDER" });
  T(s, "01", { x: 6.4, y: 0.6, w: 7.2, h: 6.9, fontSize: 330, bold: true, color: WHITE, transparency: 90, align: "right", valign: "bottom", fontFace: "Prompt", objectName: "Section watermark" });
  s.addText("SECTION 01", { placeholder: "eyebrow" });
  s.addText([{ text: "ภาพรวม", options: { breakLine: true } }, { text: "องค์กร", options: { color: AMBER } }], { placeholder: "title" });
  s.addText("วิสัยทัศน์ ภารกิจ และสิ่งที่ทำให้เราแตกต่าง", { placeholder: "subtitle" });

  // 4 ABOUT (text + circle photo + overlapping stat card)
  s = pres.addSlide({ masterName: "TEXT_CIRCLE" });
  photos(s);
  s.addText("ABOUT US", { placeholder: "eyebrow" });
  s.addText("เกี่ยวกับเรา", { placeholder: "title" });
  T(s, "ผู้นำด้านเทคโนโลยีการเกษตรที่ช่วยให้เกษตรกรผลิตได้มากขึ้นด้วยทรัพยากรน้อยลง", { x: M, y: 1.95, w: 6.2, h: 1.0, fontSize: 20, bold: true, color: TEAL, objectName: "Lead" });
  T(s, "เราพัฒนาระบบเซนเซอร์ การวิเคราะห์ข้อมูล และบริการให้คำปรึกษาแบบครบวงจร ตั้งแต่การวางแผนเพาะปลูกจนถึงการเก็บเกี่ยว", { x: M, y: 3.05, w: 6.2, h: 1.1, fontSize: 16, color: INK, objectName: "Body" });
  ["ลดการใช้น้ำเฉลี่ย 30%", "ทีมผู้เชี่ยวชาญกว่า 120 คน", "ดูแลพื้นที่เพาะปลูก 50,000 ไร่"].forEach((p, i) => {
    const y = 4.35 + i * 0.6;
    s.addShape(pres.ShapeType.ellipse, { x: M, y: y + 0.03, w: 0.36, h: 0.36, fill: { color: MIST }, line: { type: "none" }, objectName: "Check circle " + (i + 1) });
    s.addImage({ data: ic.check, x: M + 0.09, y: y + 0.12, w: 0.18, h: 0.18, altText: "check", objectName: "Check icon " + (i + 1) });
    T(s, p, { x: M + 0.55, y, w: 5.6, h: 0.42, fontSize: 16, color: INK, valign: "middle", objectName: "Point " + (i + 1) });
  });
  s.addShape(pres.ShapeType.roundRect, { x: 6.75, y: 5.3, w: 2.7, h: 1.3, rectRadius: 0.08, fill: { color: WHITE }, line: { type: "none" }, shadow: shadow(), objectName: "Stat card" });
  T(s, "20+", { x: 7.0, y: 5.38, w: 2.3, h: 0.7, fontSize: 36, bold: true, color: AMBER, fontFace: "Prompt", valign: "middle", objectName: "Stat card value" });
  T(s, "ปีแห่งประสบการณ์", { x: 7.0, y: 6.05, w: 2.3, h: 0.4, fontSize: 14, color: INK, objectName: "Stat card label" });
  s.addNotes(photoNote);

  // 5 THREE PILLARS (arches + icon overlapping photo edge)
  s = pres.addSlide({ masterName: "ARCHES" });
  photos(s);
  s.addText("OUR STRATEGY", { placeholder: "eyebrow" });
  s.addText("3 เสาหลักของการเติบโต", { placeholder: "title" });
  [["นวัตกรรม", "พัฒนาเทคโนโลยีที่ใช้งานได้จริงในแปลงเกษตร", ic.chip], ["ความยั่งยืน", "ลดการใช้น้ำ ปุ๋ย และพลังงานในทุกขั้นตอน", ic.seed], ["พันธมิตร", "ทำงานร่วมกับเกษตรกรและสถาบันวิจัย", ic.hand]].forEach(([h, b, im], i) => {
    const x = M + i * (3.65 + 0.59);
    iconCircle(s, im, x + 0.3, 4.15, 0.9, TEAL, "Pillar " + (i + 1), h + " icon");
    s.addShape(pres.ShapeType.ellipse, { x: x + 0.3, y: 4.15, w: 0.9, h: 0.9, fill: { type: "none" }, line: { color: WHITE, width: 4 }, objectName: "Pillar ring " + (i + 1) });
    T(s, h, { x, y: 5.25, w: 3.65, h: 0.45, fontSize: 20, bold: true, color: TEAL, objectName: "Pillar title " + (i + 1) });
    T(s, b, { x, y: 5.75, w: 3.5, h: 0.9, fontSize: 16, color: INK, objectName: "Pillar body " + (i + 1) });
  });
  s.addNotes(photoNote);

  // 6 STATS + CHART
  s = pres.addSlide({ masterName: "STATS" });
  s.addText("PERFORMANCE 2025", { placeholder: "eyebrow" });
  s.addText("ผลการดำเนินงาน", { placeholder: "title" });
  [["฿1,450", "ล้าน", "รายได้รวมทั้งปี", true], ["68%", "", "ลูกค้าใช้บริการต่อเนื่อง", false], ["x2.4", "", "การเติบโตเทียบปีก่อน", false]].forEach(([v, u, l, key], i) => {
    const y = 2.35 + i * 1.6;
    T(s, [{ text: v, options: { fontSize: 48 } }, { text: u ? " " + u : "", options: { fontSize: 20 } }], { x: M, y, w: 4.2, h: 0.85, bold: true, color: key ? AMBER : WHITE, fontFace: "Prompt", valign: "bottom", objectName: "Stat " + (i + 1) });
    T(s, l, { x: M, y: y + 0.88, w: 4.2, h: 0.4, fontSize: 16, color: WHITE, objectName: "Stat label " + (i + 1) });
  });
  T(s, "รายได้รายเดือน (ล้านบาท)", { x: 5.75, y: 1.0, w: 6.0, h: 0.45, fontSize: 20, bold: true, color: TEAL, objectName: "Chart heading" });
  T(s, "พฤษภาคมสูงสุดของปี จากแคมเปญต้นฤดูเพาะปลูก", { x: 5.75, y: 1.47, w: 6.5, h: 0.4, fontSize: 14, color: MUTED, objectName: "Chart caption" });
  const vals = [92, 98, 105, 118, 164, 131, 127, 122, 116, 120, 125, 132];
  s.addChart(pres.charts.BAR, [{ name: "รายได้", labels: ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."], values: vals }], {
    x: 5.6, y: 2.0, w: 7.2, h: 4.9, barDir: "col", barGapWidthPct: 40,
    chartColors: vals.map((v) => (v === 164 ? "F2A33A" : "BFD8D2")),
    showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 12, dataLabelColor: "5E6E6B", dataLabelFontFace: "+mn-lt",
    catAxisLabelColor: "5E6E6B", catAxisLabelFontSize: 13, catAxisLabelFontFace: "+mn-lt", catAxisLineShow: false,
    valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: false, showTitle: false,
    objectName: "Revenue chart",
  });
  s.addNotes("แก้ตัวเลข: คลิกขวาที่กราฟ > Edit Data. สีส้มใช้เน้นค่าที่สำคัญที่สุดเพียงค่าเดียว (Format Data Point)");

  // 7 CAPABILITIES (icon grid + tall arch photo)
  s = pres.addSlide({ masterName: "ARCH_RIGHT" });
  photos(s);
  s.addText("CAPABILITIES", { placeholder: "eyebrow" });
  s.addText("บริการของเรา", { placeholder: "title" });
  [["ระบบน้ำอัจฉริยะ", "ควบคุมการให้น้ำตามความชื้นดินจริง", ic.drop], ["พลังงานแสงอาทิตย์", "ลดต้นทุนพลังงานในฟาร์ม", ic.sun], ["วิเคราะห์ข้อมูล", "พยากรณ์ผลผลิตด้วยข้อมูลย้อนหลัง", ic.chart], ["โลจิสติกส์", "ส่งผลผลิตถึงตลาดภายใน 24 ชม.", ic.truck], ["มาตรฐานความปลอดภัย", "รับรอง GAP และ Organic", ic.shield], ["อบรมเกษตรกร", "หลักสูตรภาคปฏิบัติปีละ 40 รุ่น", ic.users]].forEach(([h, b, im], i) => {
    const x = M + (i % 2) * 3.95, y = 2.1 + Math.floor(i / 2) * 1.7;
    iconCircle(s, im, x, y, 0.85, MIST, "Capability " + (i + 1), h + " icon");
    T(s, h, { x: x + 1.05, y: y + 0.02, w: 2.75, h: 0.4, fontSize: 18, bold: true, color: TEAL, objectName: "Capability title " + (i + 1) });
    T(s, b, { x: x + 1.05, y: y + 0.45, w: 2.75, h: 0.75, fontSize: 14, color: INK, objectName: "Capability body " + (i + 1) });
  });
  s.addNotes(photoNote);

  // 8 TIMELINE
  s = pres.addSlide({ masterName: "CONTENT" });
  s.addText("ROADMAP", { placeholder: "eyebrow" });
  s.addText("แผนดำเนินงาน 2026", { placeholder: "title" });
  const steps = [["ไตรมาส 1", "สำรวจพื้นที่", "เก็บข้อมูลดินและน้ำในพื้นที่นำร่อง 5 จังหวัด"], ["ไตรมาส 2", "ติดตั้งระบบ", "ติดตั้งเซนเซอร์และระบบน้ำในแปลงนำร่อง"], ["ไตรมาส 3", "ขยายผล", "ขยายสู่เกษตรกรเครือข่าย 1,000 ราย"], ["ไตรมาส 4", "ประเมินผล", "วัดผลผลิตและต้นทุน เทียบกับปีฐาน"]];
  const pw = (W - 2 * M) / 4;
  s.addShape(pres.ShapeType.line, { x: M + pw / 2, y: 3.05, w: pw * 3, h: 0, line: { color: "BFD8D2", width: 2 }, objectName: "Timeline line" });
  steps.forEach(([q, h, b], i) => {
    const x = M + pw * i, cx = x + pw / 2, active = i === 2;
    T(s, q, { x, y: 2.15, w: pw, h: 0.35, fontSize: 14, bold: true, color: active ? C.accent6 : MUTED, align: "center", objectName: "Step period " + (i + 1) });
    s.addShape(pres.ShapeType.ellipse, { x: cx - 0.32, y: 2.73, w: 0.64, h: 0.64, fill: { color: active ? AMBER : TEAL }, line: { color: WHITE, width: 4 }, objectName: "Step dot " + (i + 1) });
    T(s, String(i + 1), { x: cx - 0.32, y: 2.73, w: 0.64, h: 0.64, fontSize: 16, bold: true, color: active ? INK : WHITE, align: "center", valign: "middle", fontFace: "Prompt", objectName: "Step no " + (i + 1) });
    T(s, h, { x: x + 0.2, y: 3.75, w: pw - 0.4, h: 0.45, fontSize: 20, bold: true, color: TEAL, align: "center", objectName: "Step title " + (i + 1) });
    T(s, b, { x: x + 0.25, y: 4.25, w: pw - 0.5, h: 1.2, fontSize: 16, color: INK, align: "center", objectName: "Step body " + (i + 1) });
  });
  takeaway(s, await png(fa.FaFlag, "#FFFFFF"), "ขณะนี้อยู่ระหว่างไตรมาส 3: ขยายผลสู่เกษตรกรเครือข่าย");
  s.addNotes("จุดสีส้มคือระยะปัจจุบัน ย้ายสีส้มไปยังระยะที่กำลังดำเนินการ");

  // 9 DONUT KPIs
  s = pres.addSlide({ masterName: "CONTENT" });
  s.addText("KEY RESULTS", { placeholder: "eyebrow" });
  s.addText("ตัวชี้วัดหลัก", { placeholder: "title" });
  [[68, "ความพึงพอใจของเกษตรกร", "จากแบบสำรวจ 2,400 ราย"], [42, "พื้นที่ที่ใช้ระบบน้ำอัจฉริยะ", "เทียบกับพื้นที่ทั้งหมด"], [85, "ส่งมอบตรงเวลา", "คำสั่งซื้อทั้งปี 2025"]].forEach(([v, h, b], i) => {
    const x = M + i * 4.04 + 0.32;
    s.addChart(pres.charts.DOUGHNUT, [{ name: h, labels: ["ผล", "ส่วนที่เหลือ"], values: [v, 100 - v] }], {
      x, y: 1.85, w: 3.4, h: 2.75, holeSize: 74, chartColors: ["0B4F4A", "EAF1EF"], showLegend: false, showTitle: false,
      showLabel: false, showValue: false, showPercent: false, dataBorder: { pt: 0, color: "FFFFFF" }, objectName: "Donut " + (i + 1),
    });
    T(s, v + "%", { x, y: 2.75, w: 3.4, h: 0.9, fontSize: 36, bold: true, color: TEAL, align: "center", valign: "middle", fontFace: "Prompt", objectName: "Donut value " + (i + 1) });
    T(s, h, { x: x - 0.2, y: 4.72, w: 3.8, h: 0.4, fontSize: 18, bold: true, color: INK, align: "center", objectName: "Donut label " + (i + 1) });
    T(s, b, { x: x - 0.2, y: 5.12, w: 3.8, h: 0.35, fontSize: 14, color: MUTED, align: "center", objectName: "Donut caption " + (i + 1) });
  });
  takeaway(s, await png(fa.FaLightbulb, "#FFFFFF"), "ทุกตัวชี้วัดสูงกว่าเป้าหมายปี 2025 ที่ตั้งไว้");
  s.addNotes("คลิกขวาที่โดนัท > Edit Data แล้วแก้ตัวเลขกลางวงให้ตรงกัน");

  // 10 QUOTE
  s = pres.addSlide({ masterName: "QUOTE" });
  photos(s);
  T(s, "“", { x: 6.1, y: 0.75, w: 1.5, h: 1.5, fontSize: 140, bold: true, color: AMBER, fontFace: "Sarabun", objectName: "Quote mark" });
  T(s, "เทคโนโลยีที่ดีที่สุด คือเทคโนโลยีที่เกษตรกรใช้ได้จริงทุกวัน", { x: 6.2, y: 2.3, w: 6.5, h: 2.0, fontSize: 32, bold: true, color: TEAL, fontFace: "Prompt", objectName: "Quote text" });
  T(s, "ชื่อ นามสกุล", { x: 6.2, y: 4.6, w: 6.0, h: 0.45, fontSize: 18, bold: true, color: INK, objectName: "Quote name" });
  T(s, "ประธานเจ้าหน้าที่บริหาร", { x: 6.2, y: 5.05, w: 6.0, h: 0.4, fontSize: 14, color: MUTED, objectName: "Quote role" });
  s.addNotes(photoNote);

  // 11 TEAM
  s = pres.addSlide({ masterName: "TEAM" });
  photos(s);
  s.addText("OUR TEAM", { placeholder: "eyebrow" });
  s.addText("ทีมผู้บริหาร", { placeholder: "title" });
  [["ชื่อ นามสกุล", "ประธานเจ้าหน้าที่บริหาร"], ["ชื่อ นามสกุล", "ผู้อำนวยการฝ่ายเทคโนโลยี"], ["ชื่อ นามสกุล", "ผู้อำนวยการฝ่ายปฏิบัติการ"], ["ชื่อ นามสกุล", "ผู้อำนวยการฝ่ายการเงิน"]].forEach(([n, r], i) => {
    const x = M + i * 3.033;
    T(s, n, { x, y: 4.75, w: 3.033, h: 0.45, fontSize: 20, bold: true, color: TEAL, align: "center", objectName: "Team name " + (i + 1) });
    T(s, r, { x, y: 5.2, w: 3.033, h: 0.4, fontSize: 14, color: MUTED, align: "center", objectName: "Team role " + (i + 1) });
    T(s, "ประสบการณ์ด้านเกษตรและเทคโนโลยีกว่า 15 ปี", { x: x + 0.35, y: 5.7, w: 3.033 - 0.7, h: 0.8, fontSize: 14, color: INK, align: "center", objectName: "Team bio " + (i + 1) });
  });
  s.addNotes(photoNote + " ใช้ภาพบุคคลครึ่งตัว หน้าอยู่กลางภาพ");

  // 12 CLOSING (reuses cover layout)
  s = pres.addSlide({ masterName: "COVER" });
  photos(s);
  s.addText("CONTACT US", { placeholder: "eyebrow" });
  s.addText([{ text: "ขอบคุณ", options: { breakLine: true } }, { text: "Thank you", options: { color: AMBER } }], { placeholder: "title" });
  [["name@company.com", ic.mail], ["02-000-0000", ic.phone], ["www.company.com", ic.web]].forEach(([v, im], i) => {
    const y = 4.75 + i * 0.6;
    s.addImage({ data: im, x: 0.8, y: y + 0.07, w: 0.28, h: 0.28, altText: "contact icon", objectName: "Contact icon " + (i + 1) });
    T(s, v, { x: 1.25, y, w: 5.0, h: 0.42, fontSize: 18, color: WHITE, valign: "middle", objectName: "Contact " + (i + 1) });
  });
  s.addNotes(photoNote);

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  await fixPicturePlaceholders(OUT);
  console.log("done");
})();

// ---- post-process: turn "PIC:" body placeholders into real, shaped picture placeholders ----
const GEOM = {
  ellipse: '<a:prstGeom prst="ellipse"><a:avLst/></a:prstGeom>',
  arch: '<a:prstGeom prst="round2SameRect"><a:avLst><a:gd name="adj1" fmla="val 50000"/><a:gd name="adj2" fmla="val 0"/></a:avLst></a:prstGeom>',
  rect: '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>',
};
const FILL = '<a:solidFill><a:srgbClr val="EAF1EF"/></a:solidFill>';
function shapeSp(block, geom) {
  return block
    .replace(/<p:ph\b([\s\S]*?)(\/?>)/, (m, a, e) => '<p:ph type="pic"' + a.replace(/\s*type="[^"]*"/, "") + e)
    .replace(/<a:prstGeom prst="rect">[\s\S]*?<\/a:prstGeom>/, GEOM[geom])
    .replace("<a:noFill/>", FILL);
}
async function fixPicturePlaceholders(file) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  const layoutPics = {}; // layout path -> {idx: geom}
  for (const p of Object.keys(zip.files).filter((f) => /^ppt\/slideLayouts\/slideLayout\d+\.xml$/.test(f))) {
    let xml = await zip.file(p).async("string");
    const map = {};
    xml = xml.replace(/<p:sp>[\s\S]*?<\/p:sp>/g, (b) => {
      const m = b.match(/PIC:(\w+)/);
      if (!m) return b;
      const idx = b.match(/idx="(\d+)"/)[1];
      map[idx] = m[1];
      return shapeSp(b, m[1])
        .replace(/PIC:\w+/, "คลิกไอคอนเพื่อใส่ภาพ")
        .replace(/<a:bodyPr([^>]*)>/, '<a:bodyPr$1 anchor="ctr">')
        .replace(/<a:pPr indent="0" marL="0">/g, '<a:pPr indent="0" marL="0" algn="ctr">');
    });
    layoutPics[p] = map;
    zip.file(p, xml);
  }
  for (const p of Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))) {
    const rel = await zip.file(p.replace("slides/", "slides/_rels/") + ".rels").async("string");
    const lay = "ppt/slideLayouts/" + rel.match(/slideLayouts\/(slideLayout\d+\.xml)/)[1];
    const map = layoutPics[lay] || {};
    let xml = await zip.file(p).async("string");
    xml = xml.replace(/<p:sp>[\s\S]*?<\/p:sp>/g, (b) => {
      const m = b.match(/<p:ph[^>]*idx="(\d+)"/);
      return m && map[m[1]] ? shapeSp(b, map[m[1]]) : b;
    });
    xml = xml.replace(/<p:pic>[\s\S]*?<\/p:pic>/g, (b) => (/name="Preview arch/.test(b) ? b.replace(/<a:prstGeom prst="rect">[\s\S]*?<\/a:prstGeom>/, GEOM.arch) : b));
    zip.file(p, xml);
  }
  const out = new JSZip(); // copy files only: no folder entries
  for (const f of Object.keys(zip.files)) if (!zip.files[f].dir) out.file(f, await zip.file(f).async("nodebuffer"), { createFolders: false });
  fs.writeFileSync(file, await out.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}
