// spec.js -> raw .pptx: native, editable text on top of the last frame of every photo world. Usage: node build.js raw.pptx
const pptxgen = require('pptxgenjs'), sharp = require('sharp'), fs = require('fs'), { S, C, W, H, name } = require('./spec'), F = 'Leelawadee UI', none = { type: 'none' }, IM = __dirname + '/img/', TMP = __dirname + '/tmp/';
fs.mkdirSync(TMP, { recursive: true });
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
// the part of a board picture the camera ends on, w x h pixels
async function frame(f, h0, to, w = 2000, h = 1125) { const m = await sharp(IM + f).metadata(), r = m.width / 1333.3, bw = w / 1.5 / to[2] * r, bh = h / 1.5 / to[2] * r;
  const left = Math.round(cl(to[0] * r - bw / 2, 0, m.width - bw)), top = Math.round(cl(to[1] * r - bh / 2, 0, m.height - bh)); return sharp(IM + f).extract({ left, top, width: Math.min(m.width - left, Math.round(bw)), height: Math.min(m.height - top, Math.round(bh)) }).resize(w, h, { fit: 'fill' }).toBuffer(); }
const shade = (w, h) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x2="0" y2="1"><stop offset=".2" stop-color="#${C.d2}" stop-opacity=".2"/><stop offset=".52" stop-color="#${C.d2}" stop-opacity=".88"/><stop offset="1" stop-color="#${C.d2}" stop-opacity=".94"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/></svg>`);
const save = async (buf, file, sh) => { let p = sharp(buf); if (sh) { const m = await p.metadata(); p = p.composite([{ input: shade(m.width, m.height) }]); } await p.jpeg({ quality: 90 }).toFile(TMP + file); return TMP + file; };
const runs = (e) => typeof e.t === 'string' ? e.t : e.t.map((q, i) => ({ text: q[0], options: { fontFace: F, fontSize: q[4] || e.fs, color: q[1], bold: q[2] === undefined ? !!e.b : !!q[2], softBreakBefore: i > 0 && !q[3], ...(e.t.length > 1 && !e.t.some(z => z[3]) && (e.b || e.ls) ? { lineSpacing: Math.round((q[4] || e.fs) * (e.ls || 1.2)) } : {}) } }));
(async () => {
  const pres = new pptxgen(); pres.layout = 'LAYOUT_WIDE'; pres.theme = { headFontFace: F, bodyFontFace: F }; pres.title = name;
  for (const [n, d] of S.entries()) {
    const w = d.w, ti = d.items.find(e => e.title); pres.defineSlideMaster({ title: 'M' + n, background: { color: d.bg }, objects: [{ placeholder: { options: { name: 'title', type: 'title', fontFace: F, bold: true, margin: 0, align: ti.al || 'left', valign: 'top', x: ti.x, y: ti.y, w: ti.w, h: ti.h, fontSize: ti.fs, color: ti.col }, text: '' } }] });
    const s = pres.addSlide({ masterName: 'M' + n }), O = (e, o) => Object.assign({ x: e.x, y: e.y, w: e.w, h: e.h, objectName: e.name }, o), pic = (nm, path, x, y, w, h, altText) => s.addImage({ path, x, y, w, h, altText, objectName: nm });
    const put = (e) => {
      if (e.title) s.addText(runs(e), { placeholder: 'title' });
      else if (e.k === 't') s.addText(runs(e), O(e, { fontFace: F, margin: 0, color: e.col, bold: !!e.b, valign: e.va || 'top', align: e.al || 'left', isTextBox: true, fontSize: e.fs, wrap: e.fs < 80 }));
      else if (e.k === 'r') s.addShape('rect', O(e, { fill: { color: e.col }, line: none }));
      else if (e.k === 'o') s.addShape('ellipse', O(e, { fill: { color: e.col }, line: { color: e.line, width: e.lw || 1.5 } }));
      else if (e.k === 'l') s.addShape('line', O(e, { line: { color: e.col, width: e.wt } }));
      else if (e.k === 'i') pic(e.name, IM + e.f, e.x, e.y, e.w, e.h, e.alt);
      else if (e.k === 's') { let x = e.x; e.s.forEach((st, i) => { const o = { fontFace: F, margin: 0, isTextBox: true, fontSize: e.fs, bold: true, color: e.col, align: 'center', wrap: false }; if (!Array.isArray(st)) { s.addText(st, Object.assign({}, o, { valign: 'bottom', lineSpacing: e.p * 72, x, y: e.y, w: e.dot, h: e.p, objectName: `${e.name} mark ${i}` })); x += e.dot; return; }
        const m = st.length; s.addText(st.map((v, j) => ({ text: String(v), options: { breakLine: j < m - 1 } })), Object.assign({}, o, { valign: 'bottom', lineSpacing: e.p * 72, x, y: e.y - (m - 1) * e.p, w: e.cw, h: m * e.p, objectName: `${e.name} digit ${i}` })); x += e.cw; }); }
      else if (e.k === 'tb') { const cell = (t, o) => ({ text: Array.isArray(t) ? t[0] : t, options: Object.assign({ fontFace: F, fontSize: e.fs, color: C.ink, valign: 'middle', fill: { color: C.p }, bold: Array.isArray(t) }, o) });
        s.addTable(e.rows.map((r, i) => r.map((t, j) => cell(t, Object.assign({ align: e.right && j ? 'right' : 'left' }, i ? {} : { bold: true, color: 'FFFFFF', fill: { color: C.d } })))), { x: e.x, y: e.y, w: e.w, colW: e.colW, rowH: e.rowH, border: [none, none, { type: 'solid', pt: 0.75, color: C.line }, none], margin: [0.05, 0.1, 0.05, 0.1], objectName: e.name }); }
    };
    const reels = d.items.filter(e => e.k === 's'), mids = d.items.filter(e => e.mid); let back;
    if (w && !w.bars) { back = await save(await frame(w.dim && !w.dim.rev ? w.dim.img : w.img, w.h, w.to), `w${n}.jpg`, w.shade); pic('World', back, 0, 0, W, H, w.alt); }
    if (w && w.second) pic('World half', await save(await sharp(IM + w.second.img).resize(1000, 1125, { fit: 'cover' }).toBuffer(), `h${n}.jpg`, 1), W / 2, 0, W / 2, H, w.second.alt);
    if (w && w.bars) { const m = await sharp(IM + w.img).metadata(), r = Math.min(m.width / W, m.height / H), oy = (m.height - H * r) / 2, ox = (m.width - W * r) / 2; for (const [i, b] of w.bars.entries()) pic('Bar ' + (i + 1), await save(await sharp(IM + w.img).extract({ left: Math.round(ox + b[0] * r), top: Math.round(oy + b[1] * r), width: Math.round(b[2] * r), height: Math.round(b[3] * r) }).toBuffer(), `b${n}_${i}.jpg`), b[0], b[1], b[2], b[3], w.alt); }
    reels.forEach(put);
    if (reels.length) { const a = Math.min(...reels.map(e => e.y)), b = Math.max(...reels.map(e => e.y + e.p)); // masks: only one digit of each strip may show
      for (const [nm, y, h] of [['Mask top', 0, a], ['Mask bottom', b, H - b]]) if (back) { const f = `${TMP}m${n}${nm.slice(-3)}.jpg`; await sharp(back).extract({ left: 0, top: Math.round(y * 150), width: 2000, height: Math.min(1125 - Math.round(y * 150), Math.round(h * 150)) }).jpeg({ quality: 90 }).toFile(f); pic(nm, f, 0, y, W, h, ''); } else s.addShape('rect', { x: 0, y, w: W, h, fill: { color: d.bg }, line: none, objectName: nm }); }
    mids.forEach(put); if (w && w.front) pic('World front', IM + w.front.img, 0, (w.front.y || 0) / 100, W, (w.front.h || 750) / 100, w.front.alt);
    d.items.filter(e => e.k !== 's' && !e.mid).forEach(put); s.addNotes(d.notes || '');
  }
  await pres.writeFile({ fileName: process.argv[2] });
})().catch(e => { console.error(e); process.exit(1); });
