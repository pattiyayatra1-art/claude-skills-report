import { Sim, track, cps, FINISH, wrap } from './sim.js';
import { View, KINDS } from './view.js';
import { Host, Guest, cleanCode } from './net.js';
import qrcode from './vendor/qrcode.mjs';

const $ = id => document.getElementById(id), all = (q, r = document) => [...r.querySelectorAll(q)], el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; };
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('poot.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('poot.' + k, JSON.stringify(v)); } catch { /* เก็บไม่ได้ก็เล่นต่อได้ */ } } };
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const clean = (s, d) => String(s || '').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 12) || d;
// ในหน้า claude.ai เบราว์เซอร์ปิด WebRTC ไว้ จึงซ่อนโหมดคนละเครื่อง ไม่ให้กดแล้วค้าง
const canNet = 'RTCPeerConnection' in window && !/claude/i.test(location.hostname);

let view;
try { view = new View($('cv'), $('labels')); } catch { $('msg').textContent = 'เครื่องนี้แสดงภาพ 3 มิติไม่ได้ ลองเปิดด้วย Chrome หรือ Safari รุ่นใหม่'; throw new Error('no webgl'); }

let sim, show = true, heard = 0, role = 'demo', crew = [], ctl = [], opts = { easy: store.get('easy', true) }, host, guest, pid, room = [], snaps = [], gt = 0, last, sendAt = 0;
try { pid = sessionStorage.pootId ||= Math.random().toString(36).slice(2, 12); } catch { pid = Math.random().toString(36).slice(2, 12); }

/* ---------- เสียง ---------- */
let ac, muted = store.get('mute', false), farts = [];
const wake = () => { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } if (ac.state === 'suspended') ac.resume(); };
addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
function tone(f, f2, d, type = 'triangle', v = .16, at = 0) { if (!ac || muted) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
function noise(d, f, v) { if (!ac || muted) return; const n = ac.sampleRate * d, b = ac.createBuffer(1, n, ac.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(ac.destination); s.start(); }
function fart(i, on) {
  const f = farts[i];
  if (on && !f && ac && !muted) {
    const o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(), q = ac.createBiquadFilter(), t = ac.currentTime, base = [62, 92, 118, 146][crew[i]?.kind || 0] * (.9 + Math.random() * .25);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(base * 1.25, t); o.frequency.exponentialRampToValueAtTime(base * .8, t + 2.4);
    l.type = 'square'; l.frequency.setValueAtTime(24 + Math.random() * 12, t); l.frequency.linearRampToValueAtTime(13, t + 2.2); lg.gain.value = .09;
    q.type = 'lowpass'; q.frequency.value = 520 + base * 4; q.Q.value = 5; g.gain.setValueAtTime(.11, t);
    l.connect(lg).connect(g.gain); o.connect(q).connect(g).connect(ac.destination); o.start(); l.start(); farts[i] = { o, l, g };
  } else if (!on && f) { const t = ac.currentTime; f.g.gain.cancelScheduledValues(t); f.g.gain.setTargetAtTime(0, t, .02); f.o.stop(t + .15); f.l.stop(t + .15); farts[i] = 0; }
}
const hush = () => farts.forEach((f, i) => f && fart(i, false));
const showMute = () => { $('mute').textContent = muted ? 'เปิดเสียง' : 'ปิดเสียง'; $('mute').setAttribute('aria-pressed', muted); };
$('mute').onclick = () => { $('mute').blur(); muted = !muted; store.set('mute', muted); if (muted) hush(); showMute(); }; showMute();

/* ---------- หน้าจอ ---------- */
function screen(s) { document.body.dataset.screen = s; document.body.classList.toggle('isguest', role === 'guest'); $('ask').hidden = true; fit(); }
function fit() { const b = $('view').getBoundingClientRect(); view.resize(Math.max(1, b.width), Math.max(1, b.height)); }
new ResizeObserver(fit).observe($('view'));
let tt; const toast = (s, bad) => { const t = $('toast'); t.textContent = s; t.className = 'on' + (bad ? ' bad' : ''); clearTimeout(tt); tt = setTimeout(() => t.className = bad ? 'bad' : '', 1900); };
const big = (b, p) => $('big').replaceChildren(...(b ? [el('b', { textContent: b })] : []), ...(p ? [el('p', { textContent: p })] : []));
function radio(box, items, val, pick) {
  box.replaceChildren(...items.map(([v, label, mk]) => { const b = el('button', { type: 'button' }); b.setAttribute('role', 'radio'); mk ? b.append(...mk) : b.textContent = label; b.onclick = () => { set(v); pick(v); }; b.v = v; return b; }));
  const set = v => [...box.children].forEach(b => b.setAttribute('aria-checked', b.v === v)); set(val); return set;
}
let me = { name: store.get('name', ''), kind: store.get('kind', 0) % 4 };
$('name').value = me.name; $('name').oninput = () => { me.name = $('name').value; store.set('name', me.name); };
radio($('kinds'), KINDS.map((k, i) => { const d = el('i'); d.style.setProperty('--c', k.c); return [i, k.th, [d, k.th]]; }), me.kind, v => { me.kind = v; store.set('kind', v); if (role === 'demo') demo(); });
const LV = [[true, 'ชิลล์ มีขอบกั้น'], [false, 'เดือด ตกได้จริง']], lvs = ['lv1', 'lv2'].map(i => radio($(i), LV, opts.easy, v => { opts.easy = v; store.set('easy', v); lvs.forEach(f => f(v)); }));
let heads = store.get('heads', 2);
const showBot = () => { $('bot').disabled = heads === 4; $('botText').textContent = heads === 4 ? 'เต็มกระด้งแล้ว' : 'เพิ่มเพื่อนบอทช่วยปู๊ด'; };
radio($('count'), [1, 2, 3, 4].map(n => [n, n + ' คน']), heads, v => { heads = v; store.set('heads', v); showBot(); }); showBot(); $('bot').checked = heads === 1;
if (!canNet) { $('net').hidden = true; $('same').classList.add('hot'); }

/* ---------- เริ่มเกม ---------- */
const BOTS = ['บอทบุญ', 'บอทป่วน', 'บอทเบิ้ม'];
function unique(list) { const used = new Set(); return list.map(p => { let k = p.kind; while (used.has(k)) k = (k + 1) % 4; used.add(k); return { ...p, kind: k }; }); }
function begin(list, easy) {                       // ใช้ทั้งเจ้าของห้องและโหมดเครื่องเดียว
  crew = unique(list); hush(); ctl = crew.map(() => ({ a: null, d: 0, f: 0 }));
  show = false; sim = new Sim(crew.length, easy); sim.wait = 4; crew.forEach((p, i) => sim.an[i].bot = !!p.bot);
  if (view.easy !== easy) view.buildLevel(easy); view.setCrew(crew); view.look = null; marks();
}
function demo() {
  role = 'demo'; begin([{ name: '', kind: me.kind, bot: 1 }, { name: '', kind: (me.kind + 1) % 4, bot: 1 }, { name: '', kind: (me.kind + 2) % 4, bot: 1 }], false); sim.wait = .1; show = true;
}
function marks() { const L = track[FINISH].s; all('em', $('bar')).forEach(e => e.remove()); cps.slice(1).forEach(i => { const e = el('em'); e.style.left = track[i].s / L * 100 + '%'; $('bar').append(e); }); }
function play() { pads(); screen('play'); try { navigator.wakeLock?.request('screen').catch(() => {}); } catch { /* ไม่รองรับ */ } }
function local() {
  role = 'local'; let list = Array.from({ length: heads }, (_, i) => ({ name: i ? '' : clean(me.name, ''), kind: i ? i : me.kind }));
  if ($('bot').checked && heads < 4) list.push({ name: BOTS[0], kind: 3, bot: 1 });
  if (heads === 1) list[0].me = 1;
  list = unique(list).map(p => ({ ...p, name: p.name || KINDS[p.kind].th }));   // เครื่องเดียวกัน เรียกตามชื่อสัตว์ จำง่ายกว่าเลข
  begin(list, opts.easy); play();
}
function hostStart() {
  const list = room.map(p => ({ ...p, me: p.pid === pid })); if ($('bot2').checked && list.length < 4) list.push({ name: BOTS[1], kind: 3, bot: 1 });
  begin(list, opts.easy); host.playing = true; list.forEach((p, i) => p.pid && p.pid !== pid && host.to(p.pid, goMsg(i))); play();
}
const goMsg = i => ({ t: 'go', easy: sim.easy, you: i, crew: crew.map(p => ({ name: p.name, kind: p.kind })) });

/* ---------- ปุ่มควบคุม ---------- */
const ARC = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" ${d > 0 ? '' : 'transform="scale(-1,1)"'}><path d="M4 12a8 8 0 1 1 3 6.2"/><path d="M4 6v6h6"/></svg>`;
let padEls = [], mouse = null, aimBy = 'mouse';
// คอม: เครื่องละคนใช้ WASD/ลูกศร/เมาส์ กับ Space ส่วนเครื่องเดียวหลายคนแบ่งคนละสามปุ่ม [เดินทวนเข็ม, ปู๊ด, เดินตามเข็ม] ใช้ตำแหน่งปุ่ม จึงไม่ขึ้นกับภาษาแป้นพิมพ์
const SETS = [['KeyA', 'KeyS', 'KeyD'], ['ArrowLeft', 'ArrowDown', 'ArrowRight'], ['KeyJ', 'KeyK', 'KeyL'], ['KeyV', 'KeyB', 'KeyN']], CAP = { ArrowLeft: '←', ArrowDown: '↓', ArrowRight: '→' };
const kbd = c => el('kbd', { textContent: CAP[c] || c.replace('Key', '') }), isPC = () => document.body.classList.contains('pc');
if (matchMedia('(hover:hover) and (pointer:fine)').matches) document.body.classList.add('pc');
function hold(b, on, off) { let id = null; b.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); if (id !== null) return; id = e.pointerId; try { b.setPointerCapture(id); } catch { /* บางเบราว์เซอร์ */ } on(e); }); const end = e => { if (e.pointerId !== id) return; id = null; off(e); }; ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => b.addEventListener(t, end)); b.addEventListener('contextmenu', e => e.preventDefault()); return () => id; }
function pads() {
  const mine = crew.map((p, i) => ({ p, i })).filter(({ p }) => role === 'local' ? !p.bot : p.me), shared = mine.length > 1, box = $('pads');
  box.classList.toggle('shared', shared); box.style.setProperty('--cols', shared ? 2 : 1); box.style.setProperty('--n', mine.length);
  padEls = mine.map(({ p, i }, n) => {
    const c = ctl[i], pad = el('div', { className: 'pad' }), col = KINDS[p.kind].c, poot = el('button', { type: 'button', className: 'poot' }, el('span', { textContent: 'ปู๊ด' })); pad.style.setProperty('--c', col);
    poot.setAttribute('aria-label', 'ปู๊ด ' + p.name); hold(poot, () => { c.f = 1; navigator.vibrate?.(12); }, () => c.f = 0);
    if (shared) {
      const [l, r] = [-1, 1].map(d => { const b = el('button', { type: 'button', className: 'turn', innerHTML: ARC(-d) }); b.setAttribute('aria-label', (d < 0 ? 'เดินทวนเข็ม ' : 'เดินตามเข็ม ') + p.name); hold(b, () => { c.d = d; b.classList.add('on'); }, () => { if (c.d === d) c.d = 0; b.classList.remove('on'); }); return b; });
      [l, poot, r].forEach((b, k) => b.append(kbd(SETS[n][k]))); pad.append(l, poot, r); return { i, poot, pad, l, r, set: SETS[n] };
    }
    const dial = el('div', { className: 'dial' }); dial.setAttribute('role', 'application'); dial.setAttribute('aria-label', 'ลากเลือกตำแหน่งเกาะขอบกระด้ง ใช้ปุ่มลูกศร WASD หรือเมาส์ก็ได้');
    const dots = crew.map((q, j) => { const d = el('i', { className: j === i ? 'me' : '' }); d.style.setProperty('--c', KINDS[q.kind].c); dial.append(d); return d; });
    const aim = e => { const b = dial.getBoundingClientRect(), x = e.clientX - b.x - b.width / 2, y = e.clientY - b.y - b.height / 2; if (Math.hypot(x, y) > b.width * .1) c.scr = Math.atan2(y, x); };
    const held = hold(dial, aim, () => c.scr = null); dial.addEventListener('pointermove', e => { if (e.pointerId === held()) aim(e); });
    dial.append(kbd('WASD')); poot.append(kbd('Space')); pad.append(dial, poot); return { i, poot, pad, dial, dots };
  });
  box.replaceChildren(...padEls.map(p => p.pad));
}
const keys = new Set();
const GAMEKEY = /^(Arrow(Left|Right|Up|Down)|Space|Key[WASDJKLVBN])$/, has = (...k) => k.some(c => keys.has(c)) ? 1 : 0;
function pressed(code) {                           // เปลี่ยนคีย์บอร์ดเป็นปุ่มของแต่ละคน
  if (!GAMEKEY.test(code)) return; const p = padEls[0]; if (!p) return;
  if (p.dial) { if (code === 'Space') ctl[p.i].f = has('Space'); else aimBy = 'key'; return; }
  const q = padEls.find(q => q.set.includes(code)); if (!q) return; const c = ctl[q.i], [l, f, r] = q.set.map(k => has(k)); c.d = r - l; c.f = f; q.l.classList.toggle('on', c.d < 0); q.r.classList.toggle('on', c.d > 0);
}
const letGo = () => { keys.clear(); mouse = null; ctl.forEach(c => { c.f = 0; c.d = 0; c.scr = null; }); all('.turn.on').forEach(b => b.classList.remove('on')); };
addEventListener('keydown', e => {
  if (document.body.dataset.screen !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape' && !e.repeat) { e.preventDefault(); $('ask').hidden ? $('quit').click() : $('askNo').click(); return; }
  if (!$('ask').hidden) return;
  if (e.code === 'KeyM' && !e.repeat) $('mute').click();
  if (!GAMEKEY.test(e.code)) return; e.preventDefault(); document.body.classList.add('pc'); if (!e.repeat) { keys.add(e.code); pressed(e.code); }
});
addEventListener('keyup', e => { if (!keys.delete(e.code)) return; e.preventDefault(); pressed(e.code); });
addEventListener('blur', letGo);
// เมาส์: ชี้รอบกระด้งเพื่อเลือกที่เกาะ กดซ้ายค้างเพื่อปู๊ด
$('cv').addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !padEls[0]?.dial) return; const b = $('cv').getBoundingClientRect(); mouse = { x: e.clientX - b.x, y: e.clientY - b.y }; aimBy = 'mouse'; });
hold($('cv'), e => { if (e.pointerType === 'mouse' && padEls[0]?.dial) ctl[padEls[0].i].f = 1; }, () => { if (padEls[0]?.dial) ctl[padEls[0].i].f = has('Space'); });
function readPads() {
  const p = padEls[0]; if (!p?.dial || !view.dir) return; const c = ctl[p.i], kx = has('ArrowRight', 'KeyD') - has('ArrowLeft', 'KeyA'), ky = has('ArrowDown', 'KeyS') - has('ArrowUp', 'KeyW');
  const s = kx || ky ? Math.atan2(ky, kx) : c.scr, { fx, fz } = view.dir;
  if (s === null || s === undefined) { c.a = mouse && aimBy === 'mouse' ? view.angleAt(mouse.x, mouse.y) : null; return; }
  const dx = Math.cos(s), up = -Math.sin(s); c.a = Math.atan2(fz * up + fx * dx, fx * up - fz * dx);
}
function paintPads(an) {
  for (const p of padEls) {
    const a = an[p.i]; if (!a) continue; p.poot.style.setProperty('--g', a.gas.toFixed(2)); p.poot.classList.toggle('on', !!a.on); p.poot.classList.toggle('lock', !!a.lock);
    p.dots?.forEach((d, j) => { const { fx, fz } = view.dir, x = Math.cos(an[j].a), z = Math.sin(an[j].a), r = -x * fz + z * fx, f = x * fx + z * fz; d.style.left = 50 + r * 38 + '%'; d.style.top = 50 - f * 38 + '%'; });
  }
}

/* ---------- เหตุการณ์ในเกม ---------- */
function happen(e) {
  const nm = i => crew[i]?.name || '';
  if (show) { if (e.k === 'dead') view.boom(e.why); if (e.k === 'win') { const was = role; demo(); role = was; } return; }
  if (e.k === 'go') { tone(520, 1040, .3, 'square', .08); big('ลุย!'); setTimeout(() => big(), 700); }
  else if (e.k === 'empty') { tone(700, 180, .28, 'sine', .12); toast(nm(e.i) + ' หมดลม!'); }
  else if (e.k === 'bump') tone(140, 60, .12, 'sine', .2);
  else if (e.k === 'cp') { [660, 880, 1100].forEach((f, i) => tone(f, f, .16, 'triangle', .14, i * .09)); toast('ถึงจุดเซฟ ' + e.i); }
  else if (e.k === 'dead') { view.boom(e.why); noise(.7, e.why === 'fall' ? 900 : 2200, .5); navigator.vibrate?.(120); toast(e.who >= 0 ? 'ตัวการ: ' + nm(e.who) : e.why === 'fall' ? 'น้ำพาตก ไม่มีใครผิด' : 'ทุเรียนมาเอง ไม่มีใครผิด', true); }
  else if (e.k === 'win') { view.confetti(); [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .3, 'triangle', .16, i * .13)); }
}
function finish(r) {
  hush(); padEls = []; const key = 'best' + (r.easy ? 1 : 0) + r.sum.length, old = store.get(key, null), rec = !old || r.time < old; if (rec) store.set(key, r.time);
  $('endTitle').textContent = `ถึงท่าใน ${clock(r.time)} ร่วงไป ${r.falls} ครั้ง` + (rec && old ? ' สถิติใหม่!' : '');
  const mb = Math.max(...r.sum.map(s => s.blame)), mu = Math.max(...r.sum.map(s => s.used));
  $('rank').replaceChildren(...r.sum.map((s, i) => { const t = mb && s.blame === mb ? 'ตัวพาร่วงประจำลำ' : s.used === mu ? 'เครื่องยนต์หลัก' : 'ลูกเรือสายชิลล์', li = el('li', {}, crew[i].name, el('span', { textContent: `${t} · พาร่วง ${s.blame}` })); li.style.setProperty('--c', KINDS[crew[i].kind].c); return li; }));
  setTimeout(() => { if (document.body.dataset.screen === 'play') { big(); screen('end'); } }, 1500);
}

/* ---------- ห้องออนไลน์ ---------- */
const fail = m => { leave(); $('msg').className = ''; $('msg').textContent = m; };
function seat(p) { const r = unique([...room, p]).at(-1); room.push({ pid: p.pid, name: p.name, kind: r.kind }); }
function showRoom(list, code) {
  $('room').textContent = code; $('crew').replaceChildren(...Array.from({ length: 4 }, (_, i) => { const p = list[i], li = el('li', { textContent: p ? p.name : 'ที่ว่าง', className: p ? '' : 'empty' }); if (p) li.style.setProperty('--c', KINDS[p.kind % 4 || 0].c); return li; }));
}
const roomMsg = () => ({ t: 'room', list: room.map(({ name, kind }) => ({ name, kind })), playing: !!host.playing });
function tellRoom() { showRoom(room, host.code); $('bot2').disabled = room.length === 4; host.all(roomMsg()); }
const link = code => location.href.split('#')[0] + '#' + code;
function drawQR(code) { const q = qrcode(0, 'M'); q.addData(link(code)); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
async function make() {
  $('msg').textContent = ''; $('make').disabled = true; $('make').textContent = 'กำลังเปิดห้อง…';
  host = new Host({
    msg(id, m) {
      if (host !== h) return;                      // ปิดห้องไปแล้ว ข้อความที่มาช้าไม่ต้องสนใจ
      const i = crew.findIndex(p => p.pid === id);
      if (m.t === 'hi') {
        if (!room.some(p => p.pid === id)) { if (room.length >= 4) { host.to(id, { t: 'full' }); return; } seat({ pid: id, name: clean(m.name, 'เพื่อน ' + room.length), kind: Math.abs(m.kind | 0) % 4 }); toast(room.at(-1).name + ' มาแล้ว'); }
        if (host.playing && i >= 0) { sim.an[i].bot = false; host.to(id, goMsg(i)); toast(crew[i].name + ' กลับมาแล้ว'); }
        tellRoom();
      } else if (m.t === 'i' && host.playing && i >= 0) ctl[i] = { a: m.a, d: 0, f: m.f ? 1 : 0 };
    },
    leave(id) {
      if (host !== h) return;
      const p = room.find(q => q.pid === id), i = crew.findIndex(q => q.pid === id); if (!p) return;
      if (host.playing && i >= 0) { sim.an[i].bot = true; ctl[i] = { a: null, d: 0, f: 0 }; toast(p.name + ' หลุด บอทปู๊ดแทน'); } else toast(p.name + ' ออกไปแล้ว');
      room = room.filter(q => q !== p); tellRoom();
    },
  });
  const h = host;
  try { await h.open(); if (host !== h) return; role = 'host'; room = []; seat({ pid, name: clean(me.name, 'เจ้าของห้อง'), kind: me.kind }); drawQR(h.code); tellRoom(); screen('lobby'); }
  catch (e) { if (host === h) fail(e.message); }
  finally { $('make').disabled = false; $('make').textContent = 'สร้างห้อง ชวนเพื่อนคนละเครื่อง'; }
}
async function join(code) {
  $('msg').textContent = ''; const b = $('join').querySelector('button'); b.disabled = true; b.textContent = 'กำลังเข้า…';
  const g = guest = new Guest(code, { id: pid, name: clean(me.name, ''), kind: me.kind }, {
    msg(m) {
      if (m.t === 'room') { if (document.body.dataset.screen !== 'play') { showRoom(m.list || [], code); if (document.body.dataset.screen !== 'end') screen('lobby'); all('[data-s=lobby] .guest')[0].textContent = m.playing ? 'เพื่อนกำลังเล่นอยู่ รอรอบถัดไป' : 'รอเจ้าของห้องกดเริ่ม'; } }
      else if (m.t === 'go') { hush(); show = false; sim = null; heard = 0; crew = m.crew.slice(0, 4).map((p, i) => ({ name: clean(p.name, '?'), kind: p.kind % 4 || 0, me: i === m.you })); ctl = crew.map(() => ({ a: null, d: 0, f: 0 })); snaps = []; last = null; opts.netEasy = !!m.easy; if (view.easy !== opts.netEasy) view.buildLevel(opts.netEasy); view.setCrew(crew); view.look = null; marks(); play(); }
      else if (m.t === 's') { heard = performance.now(); snaps.push(m.p); if (snaps.length > 40) snaps.shift(); m.e?.forEach(happen); }
      else if (m.t === 'end') finish(m.r);
      else if (m.t === 'full') fail('ห้องนี้เต็มแล้ว เล่นได้สูงสุด 4 คน');
      else if (m.t === 'bye') fail('เจ้าของห้องปิดห้องแล้ว');
    },
    lost(x) { if (x) { hush(); toast('สัญญาณหลุด กำลังต่อใหม่…', true); } else toast('ต่อกลับมาแล้ว'); },
    gone() { fail('ต่อกลับไปที่ห้องไม่ได้ ลองเข้าห้องใหม่อีกครั้ง'); },
  });
  try { await g.open(); if (guest !== g) return; role = 'guest'; drawQR(code); screen('lobby'); showRoom([], code); }
  catch (e) { if (guest === g) fail(e.message); }
  finally { b.disabled = false; b.textContent = 'เข้าห้อง'; }
}
function leave() { host?.close(); guest?.close(); host = guest = null; room = []; hush(); padEls = []; big(); demo(); screen('home'); $('msg').textContent = ''; }

/* ---------- ปุ่มเมนู ---------- */
$('make').onclick = make; $('same').onclick = () => { role = 'local'; screen('setup'); role = 'demo'; };
$('join').onsubmit = e => { e.preventDefault(); const c = cleanCode($('code').value); if (c.length < 5) { $('msg').className = ''; $('msg').textContent = 'รหัสห้องมี 5 ตัว ดูได้จากเครื่องเจ้าของห้อง'; return; } join(c); };
$('go1').onclick = local; $('go2').onclick = hostStart; $('again').onclick = () => role === 'host' ? hostStart() : local(); all('.back').forEach(b => b.onclick = leave);
$('quit').onclick = () => { $('askText').textContent = role === 'host' ? 'ออกแล้วห้องจะปิด เพื่อนจะหลุดด้วย' : 'ออกจากเกมนี้ไหม'; $('ask').hidden = false; letGo(); if (isPC()) $('askNo').focus(); }; $('askYes').onclick = leave; $('askNo').onclick = () => { $('ask').hidden = true; document.activeElement?.blur(); };
if (document.fullscreenEnabled && isPC()) { $('full').hidden = false; $('full').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); $('full').blur(); }; document.addEventListener('fullscreenchange', () => $('full').textContent = document.fullscreenElement ? 'ย่อจอ' : 'เต็มจอ'); }
$('copy').onclick = async () => { const u = link($('room').textContent); try { await navigator.clipboard.writeText(u); toast('คัดลอกลิงก์แล้ว ส่งในแชตได้เลย'); } catch { toast(u); } };

/* ---------- ลูปหลัก ---------- */
let prev = performance.now(), acc = 0, evq = [], ended = false;
function frame(now) { requestAnimationFrame(frame); if (!document.hidden) loop(now); }
// เจ้าของห้องสลับแท็บบนคอม เบราว์เซอร์จะหยุดวาดภาพ ใช้ตัวจับเวลาใน worker เดินเกมต่อให้เพื่อน (มือถืออาจพักทั้งหน้าอยู่ดี)
let ticker; document.addEventListener('visibilitychange', () => {
  hush(); if (!document.hidden) { ticker?.terminate(); ticker = null; prev = performance.now(); return; }
  if (role === 'host' && host?.playing && !ticker) try { ticker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)']))); ticker.onmessage = () => document.hidden && loop(performance.now()); } catch { /* ไม่รองรับก็หยุดรอแบบเดิม */ }
});
function loop(now) {
  const dt = Math.min(.1, (now - prev) / 1000); prev = now; const scr = document.body.dataset.screen; let s;
  if (role === 'guest' && !show && snaps.length) {
    const nw = snaps.at(-1)[0], want = nw - .09; gt += dt; if (Math.abs(want - gt) > .4) gt = want; else gt += (want - gt) * .08; gt = Math.min(gt, nw + .1);
    let b = snaps.findIndex(p => p[0] >= gt); if (b < 0) b = snaps.length - 1; const B = snaps[b], A = snaps[Math.max(0, b - 1)], u = B[0] > A[0] ? Math.max(0, Math.min(1, (gt - A[0]) / (B[0] - A[0]))) : 1, mix = (x, y) => x + (y - x) * u, jump = Math.hypot(B[3] - A[3], B[4] - A[4]) > 4;
    s = last = { t: gt, clock: B[1], phase: B[2], x: jump ? B[3] : mix(A[3], B[3]), z: jump ? B[4] : mix(A[4], B[4]), idx: B[5], cp: B[6], falls: B[7], wait: B[8], an: B[10].map((p, i) => ({ a: A[10][i][0] + wrap(p[0] - A[10][i][0]) * u, gas: p[1], on: p[2], lock: p[3] })) };
    if (scr === 'play' && heard && s.phase !== 'win' && now - heard > 2000) { heard = now; hush(); toast('รอเครื่องเจ้าของห้อง…', true); }
    readPads(); const me = padEls[0], c = me && ctl[me.i];
    if (c) { const k = (c.a === null ? 'x' : c.a.toFixed(1)) + c.f; if ((k !== c.k && now - sendAt > 30) || c.f !== c.pf) { guest.send({ t: 'i', a: c.a, f: c.f }); c.k = k; c.pf = c.f; sendAt = now; } }
  } else if (sim) {
    readPads(); acc = Math.min(acc + dt, .1);
    for (; acc >= 1 / 60; acc -= 1 / 60) { if (!show) ctl.forEach((c, i) => { if (!sim.an[i].bot) sim.input(i, c); }); sim.step(1 / 60); }
    const ev = sim.events; sim.events = [];
    if (role === 'host' && host?.playing) { evq.push(...ev); if (now - sendAt > 48 || ev.length) { host.all({ t: 's', p: sim.pack(), e: evq }); evq = []; sendAt = now; } }
    const cur = sim; ev.forEach(happen);
    if (!show && sim === cur && ev.some(e => e.k === 'win')) { const r = { time: sim.clock, falls: sim.falls, easy: sim.easy, sum: sim.summary() }; if (role === 'host') { host.playing = false; host.all({ t: 'end', r }); } finish(r); }
    s = { t: sim.t, clock: sim.clock, phase: sim.phase, x: sim.x + sim.vx * (sim.phase === 'run' ? acc : 0), z: sim.z + sim.vz * (sim.phase === 'run' ? acc : 0), idx: sim.idx, cp: sim.cp, falls: sim.falls, wait: sim.wait, an: sim.an };
  }
  if (!s || s.an.length !== crew.length) return;
  if (document.hidden) return;
  view.draw(s, dt, scr !== 'play');
  if (scr !== 'play') return;
  s.an.forEach((a, i) => fart(i, a.on && s.phase === 'run')); paintPads(s.an);
  const pc = Math.min(100, track[s.idx].s / track[FINISH].s * 100) + '%'; $('fill').style.width = $('pin').style.left = pc; const c = clock(s.clock), f = 'ร่วง ' + s.falls; if ($('time').textContent !== c) $('time').textContent = c; if ($('falls').textContent !== f) $('falls').textContent = f;
  if (s.phase === 'count') { const n = String(Math.max(1, Math.ceil(s.wait))); if ($('big').firstChild?.textContent !== n) { big(n, isPC() ? padEls[0]?.dial ? 'ชี้เมาส์หรือกด WASD เลือกที่เกาะ กดเมาส์ค้างหรือ Space เพื่อปู๊ด กระด้งจะพุ่งไปฝั่งตรงข้ามก้น' : 'ปุ่มซ้ายขวาเดินรอบขอบ ปุ่มกลางปู๊ด ดูปุ่มของแต่ละคนด้านล่าง' : padEls[0]?.dial ? 'ลากวงซ้ายย้ายที่เกาะ แล้วกดปู๊ดค้าง กระด้งจะพุ่งไปฝั่งตรงข้ามก้น' : 'ปุ่มลูกศรเดินรอบขอบ กดปู๊ดค้าง กระด้งจะพุ่งไปฝั่งตรงข้ามก้น'); tone(440, 430, .1, 'square', .06); } }
}
demo(); screen('home'); requestAnimationFrame(frame);
document.fonts?.load('700 54px Mitr', 'จุดเซฟ').then(() => view.buildLevel(view.easy));
const inv = cleanCode(location.hash.slice(1)); if (inv.length === 5 && canNet) { $('code').value = inv; $('msg').className = 'info'; $('msg').textContent = 'เพื่อนชวนเข้าห้อง ' + inv + ' ใส่ชื่อแล้วกดเข้าห้อง'; $('join').querySelector('button').classList.add('hot'); }
if (/[?&]debug\b/.test(location.search)) window.poot = { get sim() { return sim; }, get role() { return role; }, get last() { return last; }, view, ctl: () => ctl };
