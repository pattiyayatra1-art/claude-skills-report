// ชุดข้อมูล: ตัวแปร + แถว, นำเข้า/ส่งออก CSV กับ Excel, และสูตรคำนวณ
import { unzip, zip } from './zip.js';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\0-\x08\x0b\x0c\x0e-\x1f]/g, '');
const unesc = s => s.replace(/&(?:lt|gt|quot|apos|amp|#x?[\da-f]+);/gi, m => ({ '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&amp;': '&' }[m] || String.fromCodePoint(m[2] === 'x' ? parseInt(m.slice(3), 16) : parseInt(m.slice(2), 10))));

export const newVar = (name, o = {}) => ({ name, label: '', type: 'num', dec: 0, values: {}, missing: [], measure: 'scale', ...o });
export const validName = s => /^[\p{L}@#$][\p{L}\p{M}\p{N}_.@#$]*$/u.test(s) && !/\.$/.test(s) && new TextEncoder().encode(s).length <= 64 && !/^(and|or|not|to|all|by|eq|ne|lt|le|gt|ge|with)$/i.test(s);
export function uniqueName(base, vars) { const has = n => vars.some(v => v.name.toLowerCase() === n.toLowerCase()); if (!has(base)) return base; let i = 2; while (has(base + '_' + i)) i++; return base + '_' + i; }
export const toNum = s => { if (typeof s === 'number') return isFinite(s) ? s : null; const t = String(s).trim().replace(/[๐-๙]/g, c => c.charCodeAt(0) - 0x0E50); if (!/^[+-]?(\d{1,3}(,\d{3})+|\d+)?(\.\d*)?(e[+-]?\d+)?$/i.test(t) || !/\d/.test(t)) return null; return +t.replace(/,/g, ''); };
export const isMissing = (v, x) => x === null || x === undefined || v.missing.some(m => m === x || (v.type === 'num' && +m === x));
export const label = v => v.label || v.name;
export const valLabel = (v, x) => (x === null ? '' : v.values[x] !== undefined ? v.values[x] : v.type === 'num' ? String(+(+x).toFixed(Math.max(v.dec, 4))) : String(x));

// ตาราง 2 มิติ (แถวแรกเป็นหัว) → ชุดข้อมูล
export function fromTable(T, header = true) {
  T = T.filter(r => r.some(c => c !== null && c !== undefined && String(c).trim() !== '')); if (!T.length) throw new Error('ไม่พบข้อมูลในไฟล์');
  const w = T.reduce((m, r) => Math.max(m, r.length), 0), head = header ? T[0] : [], body = header ? T.slice(1) : T, vars = []; if (w > 3000) throw new Error('มีคอลัมน์มากเกินไป (สูงสุด 3,000)');
  const cols = Array.from({ length: w }, (_, j) => {
    const raw = body.map(r => { const c = r[j]; return c === null || c === undefined || String(c).trim() === '' ? null : c; }), h = String(head[j] ?? '').trim(), clean = h.replace(/\s+/g, '_'), nums = raw.map(x => (x === null ? null : toNum(x))), numeric = raw.every((x, i) => x === null || nums[i] !== null) && raw.some(x => x !== null);
    const v = newVar(uniqueName(validName(clean) && clean.length <= 24 ? clean : 'V' + (j + 1), vars)); if (h && h !== v.name) v.label = h;
    if (!numeric) { v.type = 'str'; v.measure = 'nominal'; vars.push(v); return raw.map(x => (x === null ? null : String(x).trim())); }
    const u = [...new Set(nums.filter(x => x !== null))], int = u.every(Number.isInteger); v.dec = int ? 0 : Math.min(4, u.reduce((m, x) => Math.max(m, (String(x).split('.')[1] || '').length), 0));
    v.measure = int && u.length <= 2 && u.every(x => x >= 0 && x <= 9) ? 'nominal' : int && u.every(x => x >= 0 && x <= 7) ? 'ordinal' : 'scale'; vars.push(v); return nums;
  });
  return { vars, rows: body.map((_, i) => cols.map(c => c[i])) };
}
export function decodeText(buf) { const u = new Uint8Array(buf); if (u[0] === 0xFF && u[1] === 0xFE) return new TextDecoder('utf-16le').decode(u); try { return new TextDecoder('utf-8', { fatal: true }).decode(u); } catch { return new TextDecoder('windows-874').decode(u); } }
export function parseCsv(s, forced) {
  s = s.replace(/^\uFEFF/, ''); const first = s.slice(0, 5000).split(/\r?\n/)[0], auto = ['\t', ';', ','].map(c => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0], sep = forced || auto, out = []; let row = [], cur = '', q = false;
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '"') { if (s[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; } else if (c === '"' && cur === '') q = true; else if (c === sep) { row.push(cur); cur = ''; } else if (c === '\n') { row.push(cur); out.push(row); row = []; cur = ''; } else if (c !== '\r') cur += c; }
  if (cur !== '' || row.length) { row.push(cur); out.push(row); } return out;
}
const attr = (s, k) => { const m = s.match(new RegExp(`(?:^|\\s)${k}="([^"]*)"`)); return m ? unesc(m[1]) : null; };
export async function readXlsx(buf) { // คืน [{name, table()}]
  const z = unzip(new Uint8Array(buf)), wb = await z.text('xl/workbook.xml'); if (!wb) throw new Error('ไฟล์นี้ไม่ใช่ Excel แบบ .xlsx (ถ้าเป็น .xls ให้เปิดใน Excel แล้วบันทึกเป็น .xlsx)');
  const rels = await z.text('xl/_rels/workbook.xml.rels') || '', R = new Map([...rels.matchAll(/<Relationship\s[^>]*>/g)].map(m => [attr(m[0], 'Id'), attr(m[0], 'Target')])), is1904 = /date1904="(1|true)"/.test(wb);
  const txt = x => [...x.replace(/<(?:\w+:)?rPh[\s\S]*?<\/(?:\w+:)?rPh>/g, '').matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map(m => unesc(m[1])).join(''), ssx = await z.text('xl/sharedStrings.xml') || '', SS = [...ssx.matchAll(/<(?:\w+:)?si(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?si>/g)].map(m => txt(m[1]));
  const st = await z.text('xl/styles.xml') || '', cust = new Map([...st.matchAll(/<(?:\w+:)?numFmt\s[^>]*>/g)].map(m => [attr(m[0], 'numFmtId'), attr(m[0], 'formatCode')])), xfs = (st.match(/<(?:\w+:)?cellXfs[\s\S]*?<\/(?:\w+:)?cellXfs>/) || [''])[0], dates = [...xfs.matchAll(/<(?:\w+:)?xf\s[^>]*>/g)].map(m => { const id = attr(m[0], 'numFmtId'), f = cust.get(id); return f ? /[ymdh]/i.test(f.replace(/"[^"]*"|\[[^\]]*\]|\\./g, '')) : +id >= 14 && +id <= 22; });
  const day = n => { const d = new Date(Math.round((n - (is1904 ? 24107 : 25569)) * 86400) * 1000); return isNaN(d) ? String(n) : d.toISOString().slice(0, n % 1 ? 16 : 10).replace('T', ' '); };
  return [...wb.matchAll(/<(?:\w+:)?sheet\s[^>]*>/g)].map(m => ({ name: attr(m[0], 'name'), async table() {
    const t = R.get(attr(m[0], 'r:id')) || '', x = await z.text(t.startsWith('/') ? t.slice(1) : 'xl/' + t); if (!x) throw new Error('เปิดแผ่นงานนี้ไม่ได้'); const T = [];
    for (const r of x.matchAll(/<(?:\w+:)?row(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?row>/g)) { const row = []; for (const c of r[1].matchAll(/<(?:\w+:)?c(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) {
      const a = c[1] || '', ref = attr(a, 'r'), ty = attr(a, 't'); let j = row.length; if (ref) { j = 0; for (const ch of ref.replace(/\d/g, '')) j = j * 26 + ch.charCodeAt(0) - 64; j--; } if (j > 16384) continue; while (row.length < j) row.push(null);
      const raw = ((c[2] || '').match(/<(?:\w+:)?v(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?v>/) || [])[1]; row[j] = ty === 's' ? SS[+raw] ?? null : ty === 'inlineStr' ? txt(c[2] || '') : raw === undefined ? null : ty === 'str' ? unesc(raw) : ty === 'b' ? +raw : ty === 'e' ? null : dates[+(attr(a, 's') || 0)] ? day(+raw) : +raw; } T.push(row); }
    return T; } }));
}
const colName = j => { let s = ''; for (j++; j; j = Math.floor((j - 1) / 26)) s = String.fromCharCode(65 + (j - 1) % 26) + s; return s; };
export function writeXlsx(sheets) { // [{name, table}]
  const sh = t => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${t.map((r, i) => `<row r="${i + 1}">${r.map((c, j) => (c === null || c === undefined || c === '' ? '' : typeof c === 'number' ? `<c r="${colName(j)}${i + 1}"><v>${c}</v></c>` : `<c r="${colName(j)}${i + 1}" t="inlineStr"><is><t xml:space="preserve">${esc(c)}</t></is></c>`)).join('')}</row>`).join('')}</sheetData></worksheet>`, H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', P = 'http://schemas.openxmlformats.org/';
  const f = { '[Content_Types].xml': `${H}<Types xmlns="${P}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
    '_rels/.rels': `${H}<Relationships xmlns="${P}package/2006/relationships"><Relationship Id="rId1" Type="${P}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${H}<workbook xmlns="${P}spreadsheetml/2006/main" xmlns:r="${P}officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${H}<Relationships xmlns="${P}package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${P}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>` };
  sheets.forEach((s, i) => { f[`xl/worksheets/sheet${i + 1}.xml`] = sh(s.table); }); return zip(f);
}
export const dataTable = ds => [ds.vars.map(v => v.name), ...ds.rows];
export const codebookTable = ds => [['ชื่อตัวแปร', 'คำอธิบาย', 'ชนิด', 'ระดับการวัด', 'ความหมายของค่า', 'ค่าที่ถือว่าขาดหาย'], ...ds.vars.map(v => [v.name, v.label, v.type === 'num' ? 'ตัวเลข' : 'ข้อความ', { nominal: 'นามบัญญัติ', ordinal: 'อันดับ', scale: 'ช่วง/อัตราส่วน' }[v.measure], Object.entries(v.values).map(([k, l]) => `${k} = ${l}`).join('; '), v.missing.join(', ')])];
export const toCsv = ds => '\uFEFF' + dataTable(ds).map(r => r.map(c => (c === null ? '' : /[",\n\r]/.test(c) ? `"${String(c).replace(/"/g, '""')}"` : c)).join(',')).join('\r\n');

// ---------- สูตร ---------- แปลงเป็นต้นไม้แล้วคำนวณเอง ไม่ใช้ eval
const FN = { abs: Math.abs, sqrt: x => (x < 0 ? null : Math.sqrt(x)), ln: x => (x > 0 ? Math.log(x) : null), lg10: x => (x > 0 ? Math.log10(x) : null), exp: Math.exp, rnd: x => Math.sign(x) * Math.round(Math.abs(x)), trunc: Math.trunc, mod: (a, b) => (b ? a % b : null) };
const LIST = { sum: a => a.reduce((s, x) => s + x, 0), mean: a => a.reduce((s, x) => s + x, 0) / a.length, min: a => Math.min(...a), max: a => Math.max(...a), sd: a => { if (a.length < 2) return null; const m = a.reduce((s, x) => s + x, 0) / a.length; return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); }, variance: a => { const s = LIST.sd(a); return s === null ? null : s * s; } };
export const FUNCS = [...Object.keys(LIST), ...Object.keys(FN), 'nvalid', 'nmiss', 'missing'].map(s => s.toUpperCase());
export function compile(src, vars) {
  const tk = []; const re = /\s*(?:(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+)|"([^"]*)"|'([^']*)'|(\*\*|<=|>=|<>|~=|!=|==|[-+*/()=<>&|~,])|([\p{L}@#$][\p{L}\p{M}\p{N}_.@#$]*))/iuy; let at = 0;
  while (src.slice(at).trim()) { re.lastIndex = at; const m = re.exec(src); if (!m) throw new Error(`อ่านสูตรไม่ออกตรง “${src.slice(at).trim().slice(0, 12)}”`); tk.push(m[1] !== undefined ? { n: +m[1] } : m[2] !== undefined || m[3] !== undefined ? { s: m[2] ?? m[3] } : m[4] ? { o: m[4] } : { w: m[5] }); at = re.lastIndex; }
  if (!tk.length) throw new Error('ยังไม่ได้ใส่สูตร'); let i = 0; const idx = n => vars.findIndex(v => v.name.toLowerCase() === n.toLowerCase()), isO = (...o) => tk[i] && o.includes(tk[i].o), isW = w => tk[i]?.w && tk[i].w.toLowerCase() === w, need = o => { if (!isO(o)) throw new Error(`ขาดเครื่องหมาย ${o}`); i++; };
  const vr = j => r => (isMissing(vars[j], r[j]) ? null : r[j]), nn = f => r => { const x = f(r); if (typeof x === 'string') throw new Error('ใช้ข้อความคำนวณไม่ได้'); return x; };
  const bin = (a, b, f) => { const A = nn(a), B = nn(b); return r => { const x = A(r), y = B(r); if (x === null || y === null) return null; const z = f(x, y); return z === null || isFinite(z) ? z : null; }; };
  const or = () => { let a = and(); while (isO('|') || isW('or')) { i++; const x = a, b = and(); a = r => { const p = x(r), q = b(r); return p || q ? 1 : p === null || q === null ? null : 0; }; } return a; };
  const and = () => { let a = not(); while (isO('&') || isW('and')) { i++; const x = a, b = not(); a = r => { const p = x(r), q = b(r); return p === 0 || q === 0 ? 0 : p === null || q === null ? null : 1; }; } return a; };
  const not = () => { if (isO('~') || isW('not')) { i++; const a = not(); return r => { const x = a(r); return x === null ? null : x ? 0 : 1; }; } return cmp(); };
  const C = { '=': (a, b) => a === b, '==': (a, b) => a === b, '<>': (a, b) => a !== b, '~=': (a, b) => a !== b, '!=': (a, b) => a !== b, '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b }, CW = { eq: '=', ne: '<>', lt: '<', gt: '>', le: '<=', ge: '>=' };
  const cmp = () => { const a = add(), o = tk[i]?.o in C ? tk[i].o : CW[tk[i]?.w?.toLowerCase()]; if (!o) return a; i++; const b = add(), f = C[o]; return r => { const x = a(r), y = b(r); return x === null || y === null ? null : +f(x, y); }; };
  const add = () => { let a = term(); while (isO('+', '-')) { const o = tk[i++].o; a = bin(a, term(), o === '+' ? (x, y) => x + y : (x, y) => x - y); } return a; };
  const term = () => { let a = un(); while (isO('*', '/')) { const o = tk[i++].o; a = bin(a, un(), o === '*' ? (x, y) => x * y : (x, y) => (y ? x / y : null)); } return a; };
  const un = () => { if (isO('-')) { i++; const a = nn(un()); return r => { const x = a(r); return x === null ? null : -x; }; } if (isO('+')) { i++; return un(); } return pow(); };
  const pow = () => { const a = prim(); if (isO('**')) { i++; return bin(a, un(), (x, y) => x ** y); } return a; };
  const prim = () => {
    const t = tk[i++]; if (!t) throw new Error('สูตรยังไม่จบ'); if ('n' in t) return () => t.n; if ('s' in t) return () => t.s; if (t.o === '(') { const a = or(); need(')'); return a; } if (!t.w) throw new Error(`ไม่คาดว่าจะเจอ ${t.o} ตรงนี้`);
    if (isO('(')) {
      i++; const [nm, mn] = t.w.toLowerCase().split('.'), args = []; if (!isO(')')) for (;;) { if (tk[i]?.w && tk[i + 1]?.w?.toLowerCase() === 'to' && tk[i + 2]?.w) { const a = idx(tk[i].w), b = idx(tk[i + 2].w); if (a < 0 || b < a) throw new Error(`ช่วง ${tk[i].w} TO ${tk[i + 2].w} ไม่ถูกต้อง`); for (let j = a; j <= b; j++) args.push(vr(j)); i += 3; } else args.push(or()); if (isO(',')) i++; else break; } need(')');
      if (!args.length) throw new Error(`${t.w} ต้องมีตัวแปรในวงเล็บ`);
      if (Object.hasOwn(LIST, nm)) { const A = args.map(nn), m = mn ? +mn : nm === 'sd' || nm === 'variance' ? 2 : 1; return r => { const v = A.map(f => f(r)).filter(x => x !== null); return v.length < m || !v.length ? null : LIST[nm](v); }; }
      if (nm === 'nvalid' || nm === 'nmiss') return r => args.filter(f => (f(r) !== null) === (nm === 'nvalid')).length; if (nm === 'missing') return r => +(args[0](r) === null);
      if (Object.hasOwn(FN, nm)) { if (args.length !== FN[nm].length && !(FN[nm].length === 0)) throw new Error(`${t.w} ใส่จำนวนค่าไม่ถูก`); const A = args.map(nn); return r => { const v = A.map(f => f(r)); if (v.includes(null)) return null; const z = FN[nm](...v); return z === null || isFinite(z) ? z : null; }; }
      throw new Error(`ไม่รู้จักฟังก์ชัน ${t.w}`);
    }
    const j = idx(t.w); if (j < 0) throw new Error(`ไม่มีตัวแปรชื่อ ${t.w}`); return vr(j);
  };
  const f = or(); if (i < tk.length) throw new Error(`มีส่วนเกินในสูตรตรง “${tk[i].w ?? tk[i].o ?? tk[i].n ?? tk[i].s}”`); return f;
}

// คำตอบแบบข้อความที่พบบ่อยในแบบสอบถามไทย เรียงจากน้อยไปมาก
const SCALES = [['น้อยที่สุด', 'น้อย', 'ปานกลาง', 'มาก', 'มากที่สุด'], ['ไม่เห็นด้วยอย่างยิ่ง', 'ไม่เห็นด้วย', 'ไม่แน่ใจ', 'เห็นด้วย', 'เห็นด้วยอย่างยิ่ง'], ['ไม่เห็นด้วยอย่างยิ่ง', 'ไม่เห็นด้วย', 'เฉย ๆ', 'เห็นด้วย', 'เห็นด้วยอย่างยิ่ง'], ['ไม่เคย', 'นาน ๆ ครั้ง', 'บางครั้ง', 'บ่อยครั้ง', 'เป็นประจำ'], ['ควรปรับปรุง', 'พอใช้', 'ปานกลาง', 'ดี', 'ดีมาก']];
const norm = s => s.replace(/\s+/g, ''), LABS = new Map(); SCALES.forEach(s => s.forEach((w, i) => LABS.set(norm(w), i + 1)));
export function autoCodes(vals) { // [ค่าเดิม, รหัส, ป้าย]
  const u = [...new Set(vals.filter(x => x !== null))], lead = u.map(s => s.match(/^\(?(\d+)\s*[).:=\-–]?\s*(.*?)\)?$/));
  if (u.length && lead.every(Boolean) && new Set(lead.map(m => m[1])).size === u.length) return u.map((s, i) => [s, +lead[i][1], lead[i][2].trim() || s]).sort((a, b) => a[1] - b[1]);
  const sc = SCALES.find(s => { const n = s.map(norm); return u.length > 1 && u.every(x => n.includes(norm(x))); }); if (sc) return u.map(s => [s, sc.map(norm).indexOf(norm(s)) + 1, s]).sort((a, b) => a[1] - b[1]);
  return u.sort((a, b) => a.localeCompare(b, 'th')).map((s, i) => [s, i + 1, s]);
}
