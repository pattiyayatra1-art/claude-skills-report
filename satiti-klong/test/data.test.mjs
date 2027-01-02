import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
import * as D from '../js/data.js'; import { readSav, writeSav } from '../js/sav.js';
const srt = o => (Array.isArray(o) ? o.map(srt) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map(k => [k, srt(o[k])])) : o);
let n = 0, bad = 0; const is = (nm, a, b) => { n++; const A = JSON.stringify(srt(a)), B = JSON.stringify(srt(b)); if (A !== B) { bad++; console.log('✗', nm, A, '≠', B); } }, throws = (nm, f) => { n++; try { f(); bad++; console.log('✗ ควรแจ้งข้อผิดพลาด', nm); } catch (e) { if (!/[ก-๙]/.test(e.message)) { bad++; console.log('✗', nm, e.message); } } };
const ds = D.fromTable(D.parseCsv('เพศ,อายุ,"ข้อ 1. ความพึงพอใจต่อการบริการของพนักงาน",รายได้\n1,20,มาก,"12,500.5"\n2,,มากที่สุด,9000\n1,35,"มี ""คำพูด"", ด้วย",๑๒๐\n'));
is('ชื่อ', ds.vars.map(v => v.name), ['เพศ', 'อายุ', 'V3', 'รายได้']); is('แถว', ds.rows, [[1, 20, 'มาก', 12500.5], [2, null, 'มากที่สุด', 9000], [1, 35, 'มี "คำพูด", ด้วย', 120]]); is('ระดับวัด', ds.vars.map(v => v.measure), ['nominal', 'scale', 'nominal', 'scale']);
is('TIS-620', D.decodeText(new Uint8Array([0xA1, 0xD2])), 'กา'); is('tab', D.parseCsv('a\tb\n1\t2'), [['a', 'b'], ['1', '2']]);
const V = ['q1', 'q2', 'q3', 'x'].map(s => D.newVar(s)); V[3].missing = [99]; V.push(D.newVar('s', { type: 'str' })); const ev = (s, r) => D.compile(s, V)(r), r = [4, null, 2, 99, 'ก'];
is('mean', ev('MEAN(q1 TO q3)', r), 3); is('mean.3', ev('MEAN.3(q1 TO q3)', r), null); is('6-q', ev('6 - q1', r), 2); is('บวกกับค่าว่าง', ev('q1+q2', r), null); is('user missing', ev('x + 1', r), null); is('ลำดับ', ev('2+3*2**2-4/2', r), 12); is('-2**2', ev('-2**2', r), -4); is('ตรรกะ', ev('q1>=4 AND NOT q3=1', r), 1); is('or+missing', ev('q1=4 OR q2=1', r), 1); is('ข้อความ', ev("s = 'ก'", r), 1); is('หารศูนย์', ev('1/0', r), null); is('nvalid', ev('NVALID(q1,q2,x)', r), 1);
for (const s of ['q9+1', 'q1+', 'foo(q1)', 'q1 q2', '', 'constructor(q1)', '(q1', 's+1', 'q1;alert(1)']) throws(s, () => ev(s, r));
is('likert', D.autoCodes(['มาก', 'น้อยที่สุด', null, 'มากที่สุด']), [['น้อยที่สุด', 1, 'น้อยที่สุด'], ['มาก', 4, 'มาก'], ['มากที่สุด', 5, 'มากที่สุด']]); is('likert เลขนำ', D.autoCodes(['5 มากที่สุด', '4 มาก']), [['4 มาก', 4, 'มาก'], ['5 มากที่สุด', 5, 'มากที่สุด']]);
const x = D.writeXlsx([{ name: 'ข้อมูล', table: D.dataTable(ds) }]), sh = await D.readXlsx(x); is('xlsx ไปกลับ', await sh[0].table(), D.dataTable(ds).map(r => r)); is('csv ไปกลับ', D.fromTable(D.parseCsv(D.toCsv(ds))).rows, ds.rows);
ds.vars[0].values = { 1: 'ชาย', 2: 'หญิง' }; ds.vars[0].missing = [9]; const sav = await readSav(writeSav(ds)); is('sav ไปกลับ', sav.rows, ds.rows); is('sav ตัวแปร', sav.vars, ds.vars);
// เทียบกับ pyreadstat / openpyxl เมื่อระบุ PYTHON
if (process.env.PYTHON) {
  const T = fs.mkdtempSync('/tmp/sk-'); fs.writeFileSync(T + '/o.sav', writeSav(ds)); fs.writeFileSync(T + '/o.xlsx', x);
  const o = JSON.parse(execFileSync(process.env.PYTHON, ['-c', `
import sys,json,pyreadstat,pandas as pd,openpyxl,datetime
t=sys.argv[1]; d,m=pyreadstat.read_sav(t+'/o.sav',user_missing=True); wb=openpyxl.load_workbook(t+'/o.xlsx')
df=pd.DataFrame({'id':[1.0,2.0,None]*50,'long':['ก'*120+'z','b'*600,'']*50,'s':['ab','ไทย','']*50,'neg':[-3.5,1e9,200.0]*50,'day':[datetime.date(2026,12,1),datetime.date(1999,1,31),None]*50})
kw=dict(column_labels={'id':'รหัส'},variable_value_labels={'id':{1:'หนึ่ง',2:'สอง'}},variable_measure={'id':'ordinal'},missing_ranges={'neg':[{'lo':150,'hi':250}]})
pyreadstat.write_sav(df,t+'/a.sav',**kw); pyreadstat.write_sav(df,t+'/z.sav',compress=True,**kw); pyreadstat.write_sav(df,t+'/r.sav',row_compress=True,**kw)
w=openpyxl.Workbook(); w.active.append(['วันที่','ค่า','ว่าง','ข้อความ']); w.active.append([datetime.datetime(2026,12,1),1.5,None,'a & b <c>']); w.active.append([datetime.datetime(2026,12,2),2,None,'ดี']); w.save(t+'/p.xlsx')
print(json.dumps(dict(cols=list(d.columns),rows=json.loads(d.to_json(orient='values')),labels=m.column_names_to_labels,vl={k:{str(int(a)):b for a,b in v.items()} for k,v in m.variable_value_labels.items()},meas=m.variable_measure,x=[list(r) for r in wb.active.iter_rows(values_only=True)])))`, T]).toString());
  is('pyreadstat ชื่อ', o.cols, ds.vars.map(v => v.name)); is('pyreadstat แถว', o.rows, ds.rows); is('pyreadstat ป้าย', o.labels['V3'], ds.vars[2].label); is('pyreadstat ค่า', o.vl['เพศ'], { 1: 'ชาย', 2: 'หญิง' }); is('pyreadstat measure', Object.values(o.meas), ds.vars.map(v => v.measure)); is('openpyxl', o.x, D.dataTable(ds));
  for (const k of ['a', 'z', 'r']) { const s = await readSav(fs.readFileSync(`${T}/${k}.sav`)); is(k + ' n', s.rows.length, 150); is(k + ' แถว', s.rows.slice(0, 3), [[1, 'ก'.repeat(120) + 'z', 'ab', -3.5, '2026-12-01'], [2, 'b'.repeat(600), 'ไทย', 1e9, '1999-01-31'], [null, null, null, 200, null]]); is(k + ' ตัวแปร', [s.vars[0].label, s.vars[0].values, s.vars[0].measure, s.vars[3].missing], ['รหัส', { 1: 'หนึ่ง', 2: 'สอง' }, 'ordinal', [200]]); }
  const px = await (await D.readXlsx(fs.readFileSync(T + '/p.xlsx')))[0].table(); is('openpyxl อ่าน', px, [['วันที่', 'ค่า', 'ว่าง', 'ข้อความ'], ['2026-12-01', 1.5, null, 'a & b <c>'], ['2026-12-02', 2, null, 'ดี']]);
  fs.rmSync(T, { recursive: true });
}
console.log(`${n - bad}/${n} ผ่าน`); process.exit(bad ? 1 : 0);
