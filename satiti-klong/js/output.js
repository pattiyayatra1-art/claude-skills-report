// ตารางผลลัพธ์ → HTML, ข้อความสำหรับวาง, Word และ Excel
import { zip } from './zip.js';
import { writeXlsx } from './data.js';
import { esc, chartPng } from './charts.js';
const cell = c => (c !== null && typeof c === 'object' ? c : { t: c ?? '' });
// กางเซลล์ที่รวมกันให้เป็นตารางสี่เหลี่ยม
export function layout(b) {
  const rows = [...b.head.map(r => [r, 1]), ...b.body.map(r => [r, 0])], G = []; let w = 0;
  rows.forEach(([r, hd], i) => { G[i] ||= []; let c = 0; r.forEach(x => { const o = { ...cell(x), hd }; while (G[i][c]) c++; for (let a = 0; a < (o.rs || 1); a++) for (let d = 0; d < (o.cs || 1); d++) (G[i + a] ||= [])[c + d] = a || d ? { of: o, a, d } : o; c += o.cs || 1; }); w = Math.max(w, G[i].length); });
  const nh = b.head.length, left = Array.from({ length: w }, (_, c) => G.slice(nh, rows.length).some(r => r[c] && (r[c].of || r[c]).h)); // คอลัมน์ป้ายชิดซ้ายทั้งหัวและเนื้อ
  return { G: G.slice(0, rows.length), w, nh, left };
}
export function tableHtml(b, paste) {
  const L = layout(b), st = paste ? (o, i) => ` style="padding:2px 8px;text-align:${o.h || (o.hd && L.left[i]) ? 'left' : o.hd ? 'center' : 'right'};${o.hd ? 'border-bottom:1px solid #000;font-weight:bold' : ''}"` : () => '', tr = (r, i) => `<tr>${r.map((o, c) => (!o || o.of ? '' : `<${o.hd || o.h ? 'th' : 'td'}${o.cs > 1 ? ` colspan="${o.cs}"` : ''}${o.rs > 1 ? ` rowspan="${o.rs}"` : ''}${o.hd ? ` scope="${o.cs > 1 ? 'colgroup' : 'col'}"` : o.h ? ' scope="row"' : ''}${(k => (k ? ` class="${k}"` : ''))([o.hd && o.cs > 1 && !L.left[c] && 'span', o.hd && L.left[c] && 'l', o.b && 'b'].filter(Boolean).join(' '))}${st(o, c)}>${esc(o.t)}</${o.hd || o.h ? 'th' : 'td'}>`)).join('')}</tr>`;
  return `<table${paste ? ' style="border-collapse:collapse;border-top:1px solid #000;border-bottom:1px solid #000"' : ''}><thead>${L.G.slice(0, L.nh).map(tr).join('')}</thead><tbody>${L.G.slice(L.nh).map(tr).join('')}</tbody></table>`;
}
const plain = b => layout(b).G.map(r => [...r].map(o => (!o || o.of ? '' : String(o.t))));
export const tableTsv = b => [b.title, ...plain(b).map(r => r.join('\t')), ...b.notes].join('\n');
export async function copyBlock(b) {
  const text = b.type === 'table' ? tableTsv(b) : b.text;
  if (b.type === 'table' && window.ClipboardItem && navigator.clipboard?.write) try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([text], { type: 'text/plain' }), 'text/html': new Blob([`<p>${esc(b.title)}</p>${tableHtml(b, 1)}${b.notes.map(n => `<p>${esc(n)}</p>`).join('')}`], { type: 'text/html' }) })]); return; } catch { /* บางเบราว์เซอร์คัดลอกได้เฉพาะข้อความ */ }
  await navigator.clipboard.writeText(text);
}
const num = s => { const t = String(s).replace(/−/g, '-').replace(/,/g, ''); return /^-?(\d+\.?\d*|\.\d+)$/.test(t) ? +t : s; };
export function outputsXlsx(outs) { const used = new Set(); return writeXlsx(outs.map((o, i) => { let name = `${i + 1} ${o.title}`.replace(/[\\/?*[\]:]/g, ' ').slice(0, 28); while (used.has(name)) name += '_'; used.add(name); return { name, table: [[o.title], ...o.blocks.flatMap(b => (b.type === 'table' ? [[], [b.title], ...plain(b).map(r => r.map(num)), ...b.notes.map(n => [n])] : b.type === 'text' ? [[], ...b.text.split('\n').map(t => [t])] : []))] }; })); }

// ---------- Word ---------- ตารางเส้นแนวนอนสามเส้นตามแบบรายงานวิชาการ
const X = s => esc(s).replace(/[\0-\x08\x0b\x0c\x0e-\x1f]/g, '');
const run = (t, { b, sz = 32, i } = {}) => `<w:r><w:rPr><w:rFonts w:ascii="TH Sarabun New" w:hAnsi="TH Sarabun New" w:cs="TH Sarabun New" w:eastAsia="TH Sarabun New"/>${b ? '<w:b/><w:bCs/>' : ''}${i ? '<w:i/><w:iCs/>' : ''}<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/><w:lang w:val="en-US" w:bidi="th-TH"/></w:rPr><w:t xml:space="preserve">${X(t)}</w:t></w:r>`;
const para = (inner, { jc, after = 0, before = 0, keep, style } = {}) => `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ''}${keep ? '<w:keepNext/>' : ''}<w:spacing w:before="${before}" w:after="${after}" w:line="240" w:lineRule="auto"/>${jc ? `<w:jc w:val="${jc}"/>` : ''}</w:pPr>${inner}</w:p>`;
function docTable(b) {
  // กว้างขั้นต่ำของคอลัมน์ = คำที่ยาวที่สุด (ตัวเลขห้ามตัดกลาง) แล้วลดขนาดอักษรจนพอดีหน้า
  const L = layout(b), W = 9026, wide = s => [...s].filter(c => !/\p{M}/u.test(c)).length, seg = new Intl.Segmenter('th', { granularity: 'word' }), long = s => (/^[\d.,<−*ᵃ-]+$/.test(s) ? wide(s) : Math.max(1, ...s.split(/\s+/).flatMap(w => (/[ก-๙]/.test(w) ? [...seg.segment(w)].map(x => wide(x.segment)) : [wide(w)]))));
  const col = f => Array.from({ length: L.w }, (_, c) => Math.max(2, ...L.G.map(r => { const o = r[c]; return !o || o.of || o.cs > 1 ? 0 : f(String(o.t)) * (o.hd || o.b ? 1.08 : 1); }))), mn = col(long), mx = col(s => Math.min(34, wide(s))), sum = a => a.reduce((x, y) => x + y, 0), px = z => z * 10 * 0.47; let sz = 28; while (sz > 18 && sum(mn) * px(sz) + L.w * 120 > W) sz -= 2;
  const need = mn.map(m => m * px(sz) + 120), more = mx.map((m, i) => Math.max(0, (m - mn[i]) * px(sz))), left = Math.max(0, W - sum(need)), k = Math.min(1, left / (sum(more) || 1)), w0 = need.map((n, i) => n + more[i] * k), cw = w0.map(w => Math.round(w * W / sum(w0))), line = '<w:top w:val="single" w:sz="8" w:space="0" w:color="000000"/>', bot = '<w:bottom w:val="single" w:sz="8" w:space="0" w:color="000000"/>';
  const rows = L.G.map((r, i) => { let out = ''; for (let c = 0; c < L.w; c++) { const o = r[c], src = o?.of || o || { t: '' }; if (o?.of && o.d) continue; const cs = src.cs || 1, vm = src.rs > 1 ? (o.of ? '<w:vMerge/>' : '<w:vMerge w:val="restart"/>') : '', lastHd = i + 1 === L.nh || (src.hd && src.rs > 1 && i + 1 >= L.nh), b2 = lastHd || i === L.G.length - 1 || (src.hd && cs > 1); out += `<w:tc><w:tcPr><w:tcW w:w="${cw.slice(c, c + cs).reduce((a, x) => a + x, 0)}" w:type="dxa"/>${cs > 1 ? `<w:gridSpan w:val="${cs}"/>` : ''}${vm}<w:tcBorders>${i === 0 ? line : ''}${b2 ? bot : ''}</w:tcBorders><w:vAlign w:val="${src.hd ? 'bottom' : 'top'}"/></w:tcPr>${para(o?.of ? '' : run(String(src.t), { sz, b: src.hd || src.b }), { jc: src.h || (src.hd && L.left[c]) ? 'left' : src.hd ? 'center' : 'right', keep: i < L.G.length - 1 && L.G.length < 20 })}</w:tc>`; } return `<w:tr><w:trPr><w:cantSplit/>${i < L.nh ? '<w:tblHeader/>' : ''}</w:trPr>${out}</w:tr>`; });
  return para(run(b.title, { b: 1 }), { before: 200, after: 60, keep: 1 }) + `<w:tbl><w:tblPr><w:tblW w:w="${W}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="60" w:type="dxa"/><w:right w:w="60" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cw.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${rows.join('')}</w:tbl>` + (b.notes.length ? b.notes.map(n => para(run(n, { sz: 26 }))).join('') : para(''));
}
export async function outputsDocx(outs, png = chartPng) {
  const files = {}, rel = []; let body = '', k = 0;
  for (const o of outs) {
    body += para(run(o.title, { b: 1, sz: 36 }), { before: 280, after: 80, keep: 1, style: 'Heading1' });
    for (const b of o.blocks) if (b.type === 'table') body += docTable(b); else if (b.type === 'text') body += b.text.split('\n').filter(s => s.trim()).map(s => para(run(s.trim()), { before: 80, after: 40, jc: 'thaiDistribute' })).join(''); else {
      const im = await png(b), id = ++k, cx = Math.round(Math.min(5400000, im.w * 9525)), cy = Math.round(cx * im.h / im.w); files[`word/media/image${id}.png`] = im.bytes; rel.push(`<Relationship Id="rImg${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image${id}.png"/>`);
      body += para(run(b.title, { b: 1 }), { before: 200, after: 60, keep: 1 }) + para(`<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="กราฟ ${id}" descr="${X(b.title)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="image${id}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rImg${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`, { after: 120 });
    }
  }
  const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', CT = 'application/vnd.openxmlformats-';
  return zip({ '[Content_Types].xml': `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="${CT}package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="${CT}officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${CT}officedocument.wordprocessingml.styles+xml"/></Types>`,
    '_rels/.rels': `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`, 'word/_rels/document.xml.rels': `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rSt" Type="${R}/styles" Target="styles.xml"/>${rel.join('')}</Relationships>`,
    'word/styles.xml': `${H}<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="TH Sarabun New" w:hAnsi="TH Sarabun New" w:cs="TH Sarabun New"/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:outlineLvl w:val="0"/></w:pPr></w:style></w:styles>`,
    'word/document.xml': `${H}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`, ...files });
}
