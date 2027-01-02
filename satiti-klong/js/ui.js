// ชิ้นส่วนหน้าจอที่ใช้ร่วมกัน: สร้างอิลิเมนต์ กล่องโต้ตอบ เมนู ข้อความแจ้ง และกล่องเลือกตัวแปร
import { esc } from './charts.js';
import { label } from './data.js';
import { levels } from './procs.js';
export { esc };
export const $ = s => document.querySelector(s);
export function h(tag, at = {}, ...kids) { const e = document.createElement(tag); for (const [k, v] of Object.entries(at)) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else if (k in e && !k.startsWith('aria') && k !== 'list' && typeof v !== 'string') e[k] = v; else if (k === 'value') e.value = v; else e.setAttribute(k === 'cls' ? 'class' : k, v === true ? '' : v); } e.append(...kids.flat(9).filter(x => x !== null && x !== undefined && x !== false)); return e; }
const P = { undo: 'M8 5 4 9l4 4M4 9h9a5 5 0 0 1 0 10h-3', redo: 'm16 5 4 4-4 4M20 9h-9a5 5 0 0 0 0 10h3', x: 'M6 6l12 12M18 6 6 18', copy: 'M9 9h10v11H9zM5 15V4h10', edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', plus: 'M12 5v14M5 12h14', check: 'm5 12 5 5 9-10' };
export const icon = n => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;
export const ib = (n, t, fn, at = {}) => h('button', { type: 'button', cls: 'ic', 'aria-label': t, title: t, html: icon(n), onclick: fn, ...at });

let tt; export function toast(msg, act) { const t = $('#toast'); t.replaceChildren(h('p', {}, h('span', {}, msg), act && h('button', { type: 'button', onclick: () => { t.replaceChildren(); act[1](); } }, act[0]))); clearTimeout(tt); tt = setTimeout(() => t.replaceChildren(), act ? 8000 : 4500); }

// ---------- กล่องโต้ตอบ ----------
export function dialog({ title, sub, body, ok = 'ตกลง', onOk, wide, extra }) {
  const back = document.activeElement, err = h('p', { cls: 'err', role: 'alert' }), d = h('dialog', { cls: wide ? 'wide' : '', 'aria-label': title });
  const form = h('form', { method: 'dialog', onsubmit: e => { e.preventDefault(); err.textContent = ''; try { if (onOk() !== false) d.close(); } catch (x) { err.textContent = x.message; err.scrollIntoView({ block: 'nearest' }); } } },
    h('header', {}, h('div', {}, h('h2', {}, title), sub && h('p', {}, sub)), ib('x', 'ปิด', () => d.close())), h('div', { cls: 'body' }, body), h('footer', {}, err, extra, onOk && h('button', { type: 'button', cls: 'btn', onclick: () => d.close() }, 'ยกเลิก'), onOk && h('button', { type: 'submit', cls: 'btn pri' }, ok)));
  d.append(form); d.addEventListener('close', () => { d.remove(); if (back?.isConnected) back.focus(); }); d.addEventListener('mousedown', e => { if (e.target === d) d.close(); }); document.body.append(d); d.showModal(); (form.querySelector('.body input:not([type=checkbox]),.body select,.body textarea,.body button') && matchMedia('(pointer:fine)').matches ? form.querySelector('.body input:not([type=checkbox]),.body select,.body textarea,.body button') : form.querySelector('header button')).focus(); return d;
}
export const field = (l, el, hint) => { el.id ||= 'f' + Math.random().toString(36).slice(2, 8); return h('div', { cls: 'fld' }, h('label', { for: el.id }, l), el, hint && h('small', {}, hint)); };
export const select = (opts, val, on) => { const s = h('select', { onchange: on && (e => on(e.target.value)) }, opts.map(([v, t]) => h('option', { value: String(v) }, t))); if (val !== undefined) s.value = String(val); return s; };
export const check = (l, on, fn) => { const i = h('input', { type: 'checkbox', checked: !!on, onchange: e => fn?.(e.target.checked) }); return h('label', { cls: 'chk' }, i, h('span', {}, l)); };

// ---------- เมนู ----------
let open = null; export function closeMenu() { if (open) { open.btn?.setAttribute('aria-expanded', 'false'); open.el.remove(); open = null; } }
export function menu(btn, build, at) {
  if (open?.btn === btn && !at) return closeMenu(); closeMenu(); const el = h('div', { cls: 'menu', role: 'menu' }); build(el); document.body.append(el); btn?.setAttribute('aria-expanded', 'true'); open = { btn, el };
  const r = at || btn.getBoundingClientRect(), m = 8, w = el.offsetWidth, y = at ? at.y : r.bottom; el.style.left = Math.max(m, Math.min(at ? at.x : r.left, innerWidth - w - m)) + 'px'; el.style.top = Math.max(m, at ? Math.min(y, innerHeight - el.offsetHeight - m) : y) + 'px'; el.style.maxHeight = innerHeight - parseFloat(el.style.top) - m + 'px'; (el.querySelector('input') && matchMedia('(pointer:fine)').matches ? el.querySelector('input') : el.querySelector('[role=menuitem]'))?.focus({ preventScroll: true });
  el.addEventListener('keydown', e => { const I = [...el.querySelectorAll('[role=menuitem]:not([hidden])')], i = I.indexOf(document.activeElement), go = { ArrowDown: i + 1, ArrowUp: i < 0 ? I.length - 1 : i - 1, Home: 0, End: I.length - 1 }[e.key]; if (go !== undefined && !(e.target.tagName === 'INPUT' && /Home|End/.test(e.key))) { e.preventDefault(); I[(go + I.length) % I.length]?.focus(); } if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); btn?.focus(); } if (e.key === 'Tab') closeMenu(); });
}
export const item = (t, sub, fn, off) => h('button', { type: 'button', role: 'menuitem', tabindex: -1, disabled: !!off, onclick: () => { closeMenu(); fn(); } }, h('span', {}, t), sub && h('small', {}, sub));
addEventListener('pointerdown', e => { if (open && !open.el.contains(e.target) && !open.btn?.contains(e.target)) closeMenu(); }); addEventListener('resize', closeMenu);

// ---------- เลือกตัวแปรลงช่อง ----------
const KIND = { nominal: 'กลุ่ม', ordinal: 'อันดับ', scale: 'ตัวเลข' };
export const kind = v => (v.type === 'str' ? 'ข้อความ' : KIND[v.measure]);
export function varForm(ds, slots, opts, init = {}) { // คืน {el, get(), on(fn)}
  const st = { act: 0, q: '', last: -1 }, sl = Object.fromEntries(slots.map(s => [s.k, (init[s.k] || []).map(id => ds.vars.findIndex(v => v.id === id)).filter(j => j >= 0)])), op = Object.fromEntries(opts.map(o => [o.k, init[o.k] ?? o.def])); let hook = () => {};
  const can = (s, v) => s.type !== 'num' || v.type === 'num', boxes = h('div', { cls: 'slots' }), list = h('div', { cls: 'vlist', role: 'group', 'aria-label': 'ตัวแปรในชุดข้อมูล' }), optEl = h('div', { cls: 'opts' });
  st.act = Math.max(0, slots.findIndex(s => sl[s.k].length < s.min));
  const vis = () => { const q = st.q.toLowerCase(); return ds.vars.map((v, j) => j).filter(j => !q || (ds.vars[j].name + ' ' + ds.vars[j].label).toLowerCase().includes(q)); };
  function put(j, on) { const s = slots[st.act], a = sl[s.k], i = a.indexOf(j); if (!can(s, ds.vars[j])) return; if (i >= 0) { if (on !== true) a.splice(i, 1); } else { for (const o of slots) if (o !== s) { const k = sl[o.k].indexOf(j); if (k >= 0) sl[o.k].splice(k, 1); } if (s.max && a.length >= s.max) { if (s.max > 1) return; a.length = 0; } a.push(j); } }
  const next = () => { const s = slots[st.act]; if (s.max && sl[s.k].length >= s.max) { const i = slots.findIndex((x, k) => k !== st.act && sl[x.k].length < Math.max(1, x.min) && (x.min > 0 || k > st.act)); if (i >= 0) { st.act = i; st.last = -1; } } };
  function draw() {
    boxes.replaceChildren(...slots.map((s, i) => h('div', { cls: 'slot' + (i === st.act ? ' on' : '') }, h('button', { type: 'button', cls: 'sh', 'aria-pressed': String(i === st.act), onclick: () => { st.act = i; st.last = -1; draw(); } }, h('b', {}, s.label), h('span', {}, s.max === 1 ? (s.min ? '1 ตัว' : 'ไม่บังคับ') : s.min > 1 ? `อย่างน้อย ${s.min} ตัว` : s.min ? 'กี่ตัวก็ได้' : 'ไม่บังคับ')), h('div', { cls: 'chips' }, sl[s.k].map(j => h('button', { type: 'button', cls: 'chip', title: 'เอาออก', 'aria-label': `เอา ${label(ds.vars[j])} ออก`, onclick: () => { st.act = i; sl[s.k].splice(sl[s.k].indexOf(j), 1); draw(); } }, h('span', {}, label(ds.vars[j])), h('i', { html: icon('x') }))), !sl[s.k].length && h('em', {}, i === st.act ? 'เลือกจากรายชื่อตัวแปร' : 'ยังไม่ได้เลือก')))));
    const s = slots[st.act], used = new Map(slots.flatMap((x, i) => sl[x.k].map(j => [j, i]))), top = list.scrollTop;
    list.replaceChildren(...vis().map(j => { const v = ds.vars[j], u = used.get(j), ok = can(s, v); return h('button', { type: 'button', cls: u === st.act ? 'in' : u !== undefined ? 'else' : '', disabled: !ok, 'aria-pressed': String(u === st.act), title: ok ? v.name : 'ช่องนี้ใช้ได้เฉพาะตัวแปรตัวเลข', onclick: e => { if (e.shiftKey && st.last >= 0) { const [a, b] = [st.last, j].sort((x, y) => x - y); for (let k = a; k <= b; k++) put(k, true); } else put(j); st.last = j; next(); draw(); } }, h('i', { html: u === st.act ? icon('check') : '' }), h('span', {}, label(v), v.label && h('small', {}, v.name)), h('small', {}, kind(v))); })); list.scrollTop = top; if (!list.children.length) list.append(h('p', {}, 'ไม่พบตัวแปรนี้'));
    all.hidden = s.max === 1; drawOpts(); hook();
  }
  function drawOpts() {
    optEl.replaceChildren(...opts.map(o => { if (o.type === 'check') return check(o.label, op[o.k], v => { op[o.k] = v; }); if (o.type === 'select') return field(o.label, select(o.opts, op[o.k], v => { op[o.k] = v; }));
      if (o.type === 'level') { const g = sl[o.of][0]; if (g === undefined) return null; let L = []; try { L = levels(ds, g); } catch { return null; } if (!L.some(l => String(l.v) === String(op[o.k]))) op[o.k] = L[o.nth] ? L[o.nth].v : undefined; if (L.length < 3) { op[o.k] = L[o.nth]?.v; return null; } return field(o.label, select(L.map(l => [l.v, l.t]), op[o.k], v => { op[o.k] = v; })); }
      return field(o.label, h('input', { type: o.type === 'number' ? 'number' : 'text', step: o.step ? String(o.step) : 'any', inputmode: o.type === 'number' ? 'decimal' : 'text', value: String(op[o.k] ?? ''), oninput: e => { op[o.k] = e.target.value; } })); }).filter(Boolean)); optEl.hidden = !optEl.children.length;
  }
  const all = h('button', { type: 'button', cls: 'lnk', onclick: () => { vis().forEach(j => put(j, true)); draw(); } }, 'เลือกทั้งหมดที่เห็น'), q = h('input', { type: 'search', placeholder: 'ค้นหาตัวแปร', 'aria-label': 'ค้นหาตัวแปร', oninput: e => { st.q = e.target.value; draw(); }, onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); const j = vis()[0]; if (j !== undefined) { put(j); next(); draw(); } } } });
  draw(); return { el: h('div', { cls: 'vf' }, h('div', { cls: 'vl' }, h('div', { cls: 'vq' }, q, all), list), h('div', { cls: 'vr' }, boxes, optEl)), on: f => { hook = f; f(); }, get: () => ({ ...op, ...Object.fromEntries(Object.entries(sl).map(([k, a]) => [k, [...a]])) }), ids: () => ({ ...op, ...Object.fromEntries(Object.entries(sl).map(([k, a]) => [k, a.map(j => ds.vars[j].id)])) }) };
}
