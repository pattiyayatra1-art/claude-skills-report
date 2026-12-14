// Post-process a pptxgenjs deck: fix duplicate shape ids, add a unique transition per slide and
// auto-playing entrance animations (staggered) targeted by shape name (objectName).
// Usage: node animate.js in.pptx out.pptx
let JSZip; try { JSZip = require('jszip'); } catch (e) { JSZip = require(require.resolve('jszip', { paths: [require.resolve('pptxgenjs')] })); }
const fs = require('fs');

// ---------- transitions (one per slide, no repeats) ----------
const MC = 'http://schemas.openxmlformats.org/markup-compatibility/2006';
const P14 = 'http://schemas.microsoft.com/office/powerpoint/2010/main';
const P159 = 'http://schemas.microsoft.com/office/powerpoint/2015/09/main';
const base = (inner, spd = 'slow') => `<p:transition spd="${spd}">${inner}</p:transition>`;
const p14 = (inner, dur = 1400) => `<mc:AlternateContent xmlns:mc="${MC}"><mc:Choice xmlns:p14="${P14}" Requires="p14"><p:transition spd="slow" p14:dur="${dur}">${inner}</p:transition></mc:Choice><mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>`;
const morph = (dur = 1800) => `<mc:AlternateContent xmlns:mc="${MC}"><mc:Choice xmlns:p159="${P159}" xmlns:p14="${P14}" Requires="p159"><p:transition spd="slow" p14:dur="${dur}"><p159:morph option="byObject"/></p:transition></mc:Choice><mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>`;
const TRANSITIONS = {
  1: ['Fade', base('<p:fade/>')],
  2: ['Push (ขึ้น)', base('<p:push dir="u"/>')],
  3: ['Wipe (ขวา)', base('<p:wipe dir="r"/>')],
  4: ['Prism', p14('<p14:prism/>')],
  5: ['Morph', morph()],
  6: ['Split (แนวตั้ง)', base('<p:split orient="vert" dir="out"/>')],
  7: ['Pull (ซ้าย)', base('<p:pull dir="l"/>')],
  8: ['Pan (ขึ้น)', p14('<p14:pan dir="u"/>')],
  9: ['Conveyor', p14('<p14:conveyor dir="l"/>')],
  10: ['Zoom', base('<p:zoom/>')],
  11: ['Gallery', p14('<p14:gallery dir="l"/>')],
  12: ['Fly Through', p14('<p14:flythrough/>')]
};

// ---------- entrance effects ----------
let ID = 0; const nid = () => ++ID;
const tgt = (spid) => `<p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl>`;
const filt = (f, spid, dur) => `<p:animEffect transition="in" filter="${f}"><p:cBhvr><p:cTn id="${nid()}" dur="${dur}"/>${tgt(spid)}</p:cBhvr></p:animEffect>`;
const prop = (attr, from, to, spid, dur) => `<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="${nid()}" dur="${dur}" fill="hold"/>${tgt(spid)}<p:attrNameLst><p:attrName>${attr}</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst><p:tav tm="0"><p:val><p:strVal val="${from}"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="${to}"/></p:val></p:tav></p:tavLst></p:anim>`;
const FX = {
  fade: [10, 0, (s, d) => filt('fade', s, d)],
  wipeR: [22, 8, (s, d) => filt('wipe(left)', s, d)],
  wipeUp: [22, 4, (s, d) => filt('wipe(down)', s, d)],
  float: [42, 0, (s, d) => filt('fade', s, d) + prop('ppt_y', '#ppt_y+0.08', '#ppt_y', s, d)],
  slideL: [47, 0, (s, d) => filt('fade', s, d) + prop('ppt_x', '#ppt_x-0.08', '#ppt_x', s, d)],
  slideR: [47, 0, (s, d) => filt('fade', s, d) + prop('ppt_x', '#ppt_x+0.08', '#ppt_x', s, d)],
  zoom: [53, 16, (s, d) => filt('fade', s, d) + prop('ppt_w', '0', '#ppt_w', s, d) + prop('ppt_h', '0', '#ppt_h', s, d)],
  circle: [6, 32, (s, d) => filt('circle(in)', s, d)],
  wheel: [21, 1, (s, d) => filt('wheel(1)', s, d)],
  blinds: [3, 10, (s, d) => filt('blinds(horizontal)', s, d)],
  split: [16, 21, (s, d) => filt('barn(inVertical)', s, d)],
  dissolve: [9, 0, (s, d) => filt('dissolve', s, d)],
  strips: [18, 12, (s, d) => filt('strips(downRight)', s, d)],
  box: [4, 16, (s, d) => filt('box(in)', s, d)]
};
function effectPar(spid, fx, at, dur) {
  const [pid, sub, beh] = FX[fx];
  return `<p:par><p:cTn id="${nid()}" fill="hold"><p:stCondLst><p:cond delay="${at}"/></p:stCondLst><p:childTnLst>`
    + `<p:par><p:cTn id="${nid()}" presetID="${pid}" presetClass="entr" presetSubtype="${sub}" fill="hold" grpId="0" nodeType="withEffect"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>`
    + `<p:set><p:cBhvr><p:cTn id="${nid()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>${tgt(spid)}<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>`
    + beh(spid, dur) + `</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>`;
}

// ---------- per-slide plans: [name regex, effect, start ms, stagger ms per match] ----------
const TT = [[/^Tag (pill|num|label)$/, 'fade', 0, 0]];
const row = (prefix, n, fx, at, step) => [...Array(n)].map((_, i) => [new RegExp(prefix(i + 1)), fx, at + i * step, 0]);
const PLANS = {
  1: [[/^Cover glow$/, 'fade', 0, 0], [/^Kicker$/, 'fade', 100, 0], [/^Text 0$/, 'wipeR', 300, 500], [/^Date pill/, 'zoom', 1100, 0],
    ...row(i => `^Cover KPI (${i} (circle|icon)|(num|label) ${i})$`, 3, 'float', 1400, 220)],
  2: [...TT, [/^Text 4$/, 'wipeR', 150, 0],
    ...row(i => `^(Summary ${i} (holder|icon)|Summary (number|text) ${i}|Divider ${i})$`, 4, 'float', 500, 220),
    [/^Panel (bolt circle|bolt)$/, 'zoom', 1300, 0], [/^Panel (label|statement)$/, 'split', 1450, 0], [/^Ask pill/, 'zoom', 1900, 0],
    [/^Mini phase/, 'wipeR', 2150, 0], [/^Panel photo$/, 'dissolve', 2350, 0], [/^Source$/, 'fade', 2600, 0]],
  3: [...TT, [/^Text 4$/, 'wipeR', 150, 0], [/^Problem (photo|overlay|overlay low)$/, 'circle', 500, 0], [/^Problem (label|statement)$/, 'fade', 1000, 0],
    ...row(i => `^(Metric ${i} (circle|icon)|Metric (number|label|divider) ${i})$`, 3, 'slideL', 1300, 260), [/^Source$/, 'fade', 2200, 0]],
  4: [...TT, [/^Text 4$/, 'wipeR', 150, 0], [/^Insight number$/, 'zoom', 500, 0], [/^Insight caption$/, 'fade', 750, 0], [/^Share cell \d+$/, 'dissolve', 900, 0],
    ...row(i => `^(Evidence ${i} (circle|icon)|Evidence (number|text|divider) ${i})$`, 3, 'strips', 1500, 260),
    [/^So-what (box|text)$/, 'split', 2400, 0], [/^Source$/, 'fade', 2700, 0]],
  5: [[/^Text 0$/, 'wipeR', 100, 400], [/^Agenda label$/, 'fade', 800, 0],
    ...row(i => `^Agenda (dot|num|item) ${i}$`, 4, 'slideL', 1000, 200), [/^Ghost number$/, 'zoom', 1900, 0]],
  6: [...TT, [/^Text 4$/, 'wipeR', 150, 0], [/^Chart subtitle$/, 'fade', 400, 0], [/^Chart \d+$/, 'wipeUp', 500, 0],
    [/^(Bleed panel|Connector)$/, 'fade', 600, 0], ...row(i => `^(Step (dot|num) ${i}|Callout (number|label) ${i})$`, 3, 'float', 900, 260),
    [/^Growth arrow$/, 'wipeR', 1700, 0], [/^Growth pill/, 'zoom', 2100, 0], [/^Summary (bar|dot|icon|text)$/, 'wipeR', 2400, 0], [/^Source$/, 'fade', 2700, 0]],
  7: [...TT, [/^Text 4$/, 'wipeR', 150, 0], [/^Policy (circle|icon|label)$/, 'zoom', 400, 0],
    [/^Header (EV3\.0|icon EV3\.0|text EV3\.0)$/, 'slideL', 600, 0], [/^Header (EV3\.5|icon EV3\.5|text EV3\.5)$/, 'slideR', 800, 0],
    ...row(i => `^(Row label ${i}|Cell (text )?EV3\\.[05] r${i})$`, 3, 'blinds', 1100, 300), [/^Update (callout|text)$/, 'split', 2100, 0], [/^Source$/, 'fade', 2400, 0]],
  8: [...TT, [/^Text 4$/, 'wipeR', 150, 0],
    ...row(i => `^(Ring ${i}|Step ${i} (circle|icon)|Badge (num )?${i})$`, 4, 'zoom', 400, 380),
    ...row(i => `^(Step (title|desc) ${i}|Flow ${i})$`, 4, 'fade', 600, 380),
    [/^Lane 2 label$/, 'fade', 2000, 0], ...row(i => `^Opportunity (card|watermark|icon|text) ${i}$`, 4, 'float', 2200, 200), [/^Source$/, 'fade', 3100, 0]],
  9: [...TT, [/^Text 4$/, 'wipeR', 150, 0], [/^(Timeline road|Road center line)$/, 'wipeR', 400, 0], [/^Road scenery/, 'fade', 800, 0],
    ...['2020', '2022', '2024', '2025', '2026', '2027'].map((y, i) => [new RegExp(`^(Milestone ${y} (circle|icon)|Year ${y}|Event ${y})$`), 'zoom', 1000 + i * 220, 0]),
    [/^Window (highlight|label)$/, 'dissolve', 2400, 0], [/^Now (car circle|car|label)$/, 'slideL', 2700, 0], [/^Summary (bar|dot|icon|text)$/, 'wipeR', 3000, 0], [/^Source$/, 'fade', 3300, 0]],
  10: [...TT, [/^Text 4$/, 'wipeR', 150, 0], [/^Chart subtitle$/, 'fade', 400, 0], [/^Chart \d+$/, 'wipeR', 500, 0], [/^Chart note$/, 'fade', 1200, 0],
    [/^Battery (photo|overlay)$/, 'circle', 1400, 0], [/^(Battery icon|Pack (label|2013|2025|note))$/, 'fade', 1700, 0],
    [/^Region (card|title)$/, 'fade', 2000, 0], ...row(i => `^Region (label|value|bar) ${i}$`, 3, 'wipeR', 2200, 200), [/^Source$/, 'fade', 2900, 0]],
  11: [...TT, [/^Text 4$/, 'wipeR', 150, 0], ...row(i => `^(Rec card ${i}|Rec watermark ${i}|Rec ${i} (holder|icon)|Rec (title|text) ${i})$`, 3, 'box', 400, 320),
    [/^(Ask band|Partnership photo|Ask label|Ask text)$/, 'wipeR', 1500, 0], ...row(i => `^Phase (chip|label|text) ${i}$`, 3, 'float', 1900, 220), [/^Source$/, 'fade', 2700, 0]],
  12: [[/^Closing glow$/, 'fade', 0, 0], [/^Kicker$/, 'fade', 100, 0], [/^Text 0$/, 'wheel', 300, 0],
    ...row(i => `^Takeaway (circle|number|text) ${i}$`, 3, 'slideL', 1000, 320), [/^Thanks$/, 'fade', 2100, 0], [/^Sources list$/, 'fade', 2300, 0]]
};

// ---------- generic plan for ANY new deck (used when PLANS has no matching entry for a slide) ----------
// Rotates the effect per slide so no two neighbouring slides animate the same way.
const AUTO_FX = ['float', 'slideL', 'zoom', 'wipeR', 'box', 'strips', 'circle', 'slideR', 'blinds', 'dissolve', 'split', 'wheel'];
const SKIP = /(texture|glow|scene|photo|panel|disc|background|overlay|slide number|ring|curve|diagonal|accent|^$)/i;
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function autoPlan(n, shapes) {
  const fx = AUTO_FX[(n - 1) % AUTO_FX.length], plan = [[/^(Tag (pill|num|label)|Kicker)$/, 'fade', 0, 0], [/^Text \d+$/, n % 2 ? 'wipeR' : 'fade', 150, 350]];
  const seen = new Set(); let t = 650;
  shapes.filter(s => !/^(Text \d+|Tag (pill|num|label)|Kicker)$/.test(s.name) && !SKIP.test(s.name)).forEach(s => {
    if (seen.has(s.name) || seen.size >= 30) return; seen.add(s.name);
    plan.push([new RegExp('^' + esc(s.name) + '$'), /^Source|^Sources/.test(s.name) ? 'fade' : fx, t, 0]); t += 140;
  });
  return plan;
}
// Custom PLANS[n] is used only when it really targets this deck's shapes; otherwise (or with ANIM_AUTO=1) the generic plan.
function planFor(n, shapes) {
  const custom = PLANS[n];
  const fits = custom && shapes.some(s => !/^(Tag|Text \d)/.test(s.name) && custom.some(([re]) => re.test(s.name)));
  return process.env.ANIM_AUTO !== '1' && fits ? custom : autoPlan(n, shapes);
}
module.exports = { PLANS, FX, planFor };
if (require.main === module) (async () => {
  const [inF, outF] = process.argv.slice(2);
  const z = await JSZip.loadAsync(fs.readFileSync(inF));
  const report = [];
  for (let n = 1; z.file(`ppt/slides/slide${n}.xml`); n++) {
    const p = `ppt/slides/slide${n}.xml`;
    let x = await z.file(p).async('string');
    // 1) make every cNvPr id unique (pptxgenjs reuses id 25 for the slide-number placeholder)
    const seen = new Set(); let maxId = Math.max(...[...x.matchAll(/<p:cNvPr id="(\d+)"/g)].map(m => +m[1]));
    x = x.replace(/<p:cNvPr id="(\d+)"/g, (m, id) => { if (seen.has(id)) { const nidv = ++maxId; seen.add(String(nidv)); return `<p:cNvPr id="${nidv}"`; } seen.add(id); return m; });
    // 2) map names -> ids (document order) and shape kinds
    const shapes = [...x.matchAll(/<p:(sp|pic|graphicFrame)>[\s\S]*?<p:cNvPr id="(\d+)" name="([^"]*)"/g)].map(m => ({ kind: m[1], id: m[2], name: m[3] }));
    // 3) build timing
    ID = 2; const pars = []; const used = new Set(); const bld = [];
    for (const [re, fx, at, stag] of planFor(n, shapes)) {
      shapes.filter(s => re.test(s.name) && !used.has(s.id)).forEach((s, k) => {
        used.add(s.id); pars.push(effectPar(s.id, fx, at + k * stag, fx === 'dissolve' ? 400 : 600));
        if (s.kind === 'sp') bld.push(`<p:bldP spid="${s.id}" grpId="0" animBg="1"/>`);
        if (s.kind === 'graphicFrame') bld.push(`<p:bldGraphic spid="${s.id}" grpId="0"><p:bldAsOne/></p:bldGraphic>`);
      });
    }
    ID = 2; // ids restart inside builder already; recompute final ids sequentially for safety
    let timing = '';
    if (pars.length) {
      let body = pars.join('');
      let k = 3; body = body.replace(/<p:cTn id="\d+"/g, () => `<p:cTn id="${k++}"`);
      timing = `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>`
        + `<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>`
        + `<p:par><p:cTn id="${k++}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>`
        + body + `</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn>`
        + `<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>`
        + `<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>`
        + `</p:childTnLst></p:cTn></p:par></p:tnLst>${bld.length ? `<p:bldLst>${bld.join('')}</p:bldLst>` : ''}</p:timing>`;
    }
    const [tName, tXml] = TRANSITIONS[n] || TRANSITIONS[((n - 1) % 12) + 1];
    x = x.replace(/<p:transition[\s\S]*?<\/p:transition>|<mc:AlternateContent[\s\S]*?<\/mc:AlternateContent>|<p:timing>[\s\S]*?<\/p:timing>/g, '');
    x = x.replace('</p:clrMapOvr>', '</p:clrMapOvr>' + tXml + timing);
    z.file(p, x);
    report.push(`S${n}: transition=${tName}, animated=${used.size}`);
  }
  fs.writeFileSync(outF, await z.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  console.log(report.join('\n'));
})().catch(e => { console.error(e); process.exit(1); });


