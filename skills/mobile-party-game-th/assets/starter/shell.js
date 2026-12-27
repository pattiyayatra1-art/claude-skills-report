// เปลือกเกม: หน้าจอ ห้องออนไลน์ ปุ่ม เสียง ลูป ปกติไม่ต้องแก้เมื่อเปลี่ยนเกม (แก้ rules.js กับ draw.js)
import { GAME, Sim, lerp, hud, ready } from './rules.js';
import { View } from './draw.js';
import { Host, Guest, cleanCode } from './net.js';
import qrcode from './vendor/qrcode.mjs';

const $ = id => document.getElementById(id), all = q => [...document.querySelectorAll(q)], el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; };
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(GAME.id + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(GAME.id + k, JSON.stringify(v)); } catch { /* เก็บไม่ได้ก็เล่นต่อได้ */ } } };
const clean = (s, d) => String(s || '').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 12) || d;
const canNet = 'RTCPeerConnection' in window && !/claude/i.test(location.hostname);      // artifact บน claude.ai ปิด WebRTC
document.title = GAME.title; $('title').children[0].textContent = GAME.title; $('title').children[1].textContent = GAME.tag;

const view = new View($('cv')), N = GAME.chars.length;
let sim, demo = true, role = 'solo', crew = [], ctl = [], pads = [], level = store.get('level', GAME.levels[0].id), host, guest, room = [], snaps = [], clock = 0, heard = 0, sentAt = 0, last, paused = false;
let pid; try { pid = sessionStorage.partyId ||= Math.random().toString(36).slice(2, 12); } catch { pid = Math.random().toString(36).slice(2, 12); }

/* เสียงสังเคราะห์ ไม่ต้องมีไฟล์ */
let ac, muted = store.get('mute', false);
const wake = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { /* ไม่มีเสียงก็เล่นได้ */ } };
addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
function tone(a, b, d, type = 'triangle', v = .14) { if (!ac || muted) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
const SFX = { go: [520, 1040, .3, 'square', .07], end: [780, 390, .6], star: [880, 1320, .12], hit: [260, 60, .25, 'sawtooth', .1], dash: [300, 700, .1, 'sine'] };   // ชื่อตรงกับ e.k ใน rules.js
const showMute = () => $('mute').textContent = muted ? 'เปิดเสียง' : 'ปิดเสียง'; $('mute').onclick = () => { muted = !muted; store.set('mute', muted); showMute(); }; showMute();

/* หน้าจอ */
const at = () => document.body.dataset.screen;
function screen(s) { document.body.dataset.screen = s; document.body.classList.toggle('isguest', role === 'guest'); $('ask').hidden = true; fit(); }
function fit() { const b = $('view').getBoundingClientRect(); view.resize(Math.max(1, b.width), Math.max(1, b.height)); }
new ResizeObserver(fit).observe($('view'));
let tt; const toast = (s, bad) => { const t = $('toast'); t.textContent = s; t.className = 'on' + (bad ? ' bad' : ''); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1700); };
const big = (b, p) => $('big').replaceChildren(...(b ? [el('b', { textContent: b })] : []), ...(p ? [el('p', { textContent: p })] : []));
function radio(box, items, val, pick) { const set = v => [...box.children].forEach(b => b.setAttribute('aria-checked', b.v === v)); box.replaceChildren(...items.map(([v, label, c]) => { const b = el('button', { type: 'button', textContent: label, v, onclick: () => { set(v); pick(v); } }); b.setAttribute('role', 'radio'); if (c) b.style.setProperty('--c', c); return b; })); set(val); return set; }
const me = { name: store.get('name', ''), char: store.get('char', 0) % N }; $('name').value = me.name; $('name').oninput = () => { me.name = $('name').value; store.set('name', me.name); };
radio($('chars'), GAME.chars.map((c, i) => [i, c.name, c.color]), me.char, v => { me.char = v; store.set('char', v); });
const lvs = all('.lv').map(b => radio(b, GAME.levels.map(l => [l.id, l.label]), level, v => { level = v; store.set('level', v); lvs.forEach(f => f(v)); })); all('.lv').forEach(b => b.hidden = GAME.levels.length < 2);
let heads = Math.min(store.get('heads', 2), GAME.max); radio($('count'), Array.from({ length: GAME.max }, (_, i) => [i + 1, i + 1 + ' คน']), heads, v => { heads = v; store.set('heads', v); });
if (!canNet) $('net').replaceChildren(...(GAME.url ? [el('a', { className: 'link', href: GAME.url, target: '_blank', rel: 'noopener', textContent: 'เล่นคนละเครื่อง เปิดหน้าเว็บเกม' })] : []));

/* เริ่มรอบ */
function unique(list) { const used = new Set(); return list.map(p => { let k = Math.abs(p.char | 0) % N; for (let i = 0; i < N && used.has(k); i++) k = (k + 1) % N; used.add(k); return { ...p, char: k }; }); }
function begin(list) { crew = unique(list).map(p => ({ ...p, name: p.name || GAME.chars[p.char].name })); ctl = crew.map(() => ({ x: 0, y: 0, b: 0 })); demo = false; sim = new Sim(crew.length, level, 1 + Math.floor(Math.random() * 1e6)); }
function attract() { begin(Array.from({ length: Math.min(3, GAME.max) }, (_, i) => ({ char: me.char + i, bot: 1 }))); crew.forEach(p => p.name = ''); sim.wait = .1; demo = true; }
const fill = (list, on) => { while (list.length < GAME.min || (on && list.length < GAME.max)) { list.push({ name: 'บอท', char: list.length, bot: 1 }); on = false; } return list; };
function play() { buildPads(); big(); screen('play'); try { navigator.wakeLock?.request('screen').catch(() => {}); } catch { /* ไม่รองรับ */ } }
function local() { role = 'solo'; begin(fill(Array.from({ length: heads }, (_, i) => ({ name: i ? '' : clean(me.name, ''), char: i ? i : me.char, me: heads === 1 })), $('bot1').checked)); play(); }
const goMsg = i => ({ t: 'go', you: i, crew: crew.map(p => ({ name: p.name, char: p.char })) });
function hostStart() { begin(fill(room.map(p => ({ ...p, me: p.pid === pid })), $('bot2').checked)); host.playing = true; crew.forEach((p, i) => p.pid && p.pid !== pid && host.to(p.pid, goMsg(i))); play(); }

/* ปุ่ม: ทุกคนได้วงลาก + ปุ่มเดียว ทั้งโหมดคนละเครื่องและเครื่องเดียวกัน */
function hold(b, on, off, move) {
  let id = null; b.addEventListener('pointerdown', e => { e.preventDefault(); if (id !== null) return; id = e.pointerId; try { b.setPointerCapture(id); } catch { /* บางเบราว์เซอร์ */ } on(e); });
  if (move) b.addEventListener('pointermove', e => e.pointerId === id && move(e)); const end = e => { if (e.pointerId === id) { id = null; off(); } }; ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => b.addEventListener(t, end)); b.addEventListener('contextmenu', e => e.preventDefault());
}
function buildPads() {
  const mine = crew.map((p, i) => ({ p, i })).filter(({ p }) => role === 'solo' ? !p.bot : p.me), box = $('pads'); box.classList.toggle('shared', mine.length > 1); box.style.setProperty('--cols', mine.length > 1 ? 2 : 1); box.classList.toggle('one', !GAME.stick || !GAME.action);
  pads = mine.map(({ p, i }) => {
    const c = ctl[i], knob = el('i'), stick = el('div', { className: 'stick' }, knob), act = el('button', { type: 'button', className: 'act' }, el('span', { textContent: GAME.action })), pad = el('div', { className: 'pad' }, ...(GAME.stick ? [stick] : []), ...(GAME.action ? [act] : []));
    pad.style.setProperty('--c', GAME.chars[p.char].color); act.setAttribute('aria-label', GAME.action + ' ' + p.name); stick.setAttribute('aria-label', 'บังคับทิศ ' + p.name);
    const aim = e => { const b = stick.getBoundingClientRect(), r = b.width / 2; let x = (e.clientX - b.x - r) / r, y = (e.clientY - b.y - r) / r; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; const dead = Math.hypot(x, y) < .15; c.x = dead ? 0 : x; c.y = dead ? 0 : y; knob.style.transform = `translate(${x * 65}%,${y * 65}%)`; };
    hold(stick, aim, () => { c.x = c.y = 0; knob.style.transform = ''; }, aim); hold(act, () => { c.b = 1; act.classList.add('on'); navigator.vibrate?.(12); }, () => { c.b = 0; act.classList.remove('on'); }); return { i, pad, act };
  }); box.replaceChildren(...pads.map(p => p.pad));
}
const keys = new Set(), readKeys = () => { const c = pads[0] && ctl[pads[0].i]; if (!c) return; c.x = keys.has('ArrowRight') - keys.has('ArrowLeft'); c.y = keys.has('ArrowDown') - keys.has('ArrowUp'); c.b = keys.has('Space') ? 1 : 0; };
for (const t of ['keydown', 'keyup']) addEventListener(t, e => { if (at() !== 'play' || !/^Arrow|^Space$/.test(e.code)) return; e.preventDefault(); t === 'keydown' ? keys.add(e.code) : keys.delete(e.code); readKeys(); });
addEventListener('blur', () => { keys.clear(); ctl.forEach(c => { c.x = c.y = c.b = 0; }); });

function happen(e, s) {
  view.event(e, s); if (demo) return; if (SFX[e.k]) tone(...SFX[e.k]); if (e.bad) navigator.vibrate?.(60);
  if (e.k === 'go') { big('ลุย!'); setTimeout(() => big(), 600); }
  if (e.say) toast(e.say.replace(/\{(\w+)\}/g, (_, k) => crew[e[k]]?.name || ''), e.bad);
}
function finish(r) {
  $('endTitle').textContent = r.title; const rows = r.rows.map((x, i) => ({ ...x, i })).sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  $('rank').replaceChildren(...rows.map(x => { const li = el('li', {}, crew[x.i].name, el('span', { textContent: x.note })); li.style.setProperty('--c', GAME.chars[crew[x.i].char].color); return li; })); setTimeout(() => at() === 'play' && (pads = [], screen('end')), 1200);
}

/* ห้องออนไลน์: เครื่องเจ้าของห้องคำนวณ เครื่องเพื่อนส่งเฉพาะปุ่ม */
const PRE = GAME.id + '-', link = c => location.href.split('#')[0] + '#' + c, fail = m => { leave(); $('msg').textContent = m; };
function showRoom(list, code) { $('room').textContent = code; $('crew').replaceChildren(...Array.from({ length: GAME.max }, (_, i) => { const p = list[i], li = el('li', { textContent: p ? clean(p.name, '?') : 'ที่ว่าง', className: p ? '' : 'none' }); if (p) li.style.setProperty('--c', GAME.chars[p.char % N || 0].color); return li; })); }
function drawQR(c) { const q = qrcode(0, 'M'); q.addData(link(c)); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
const tellRoom = () => { showRoom(room, host.code); $('bot2').disabled = room.length >= GAME.max; $('go2').disabled = false; host.all({ t: 'room', list: room.map(({ name, char }) => ({ name, char })), playing: !!host.playing }); };
const seat = p => room.push(unique([...room, p]).at(-1));
async function make() {
  $('msg').textContent = ''; $('make').disabled = true; $('make').textContent = 'กำลังเปิดห้อง…';
  const h = host = new Host(PRE, {
    msg(id, m) {
      if (host !== h) return;                                        // ห้องปิดไปแล้ว ข้อความที่ตามมาทีหลังไม่ต้องสนใจ
      const i = crew.findIndex(p => p.pid === id);
      if (m.t === 'hi') {
        if (!room.some(p => p.pid === id)) { if (room.length >= GAME.max) return host.to(id, { t: 'full' }); seat({ pid: id, name: clean(m.name, 'เพื่อน ' + room.length), char: m.char }); toast(room.at(-1).name + ' มาแล้ว'); }
        if (host.playing && i >= 0) { crew[i].bot = 0; host.to(id, goMsg(i)); } tellRoom();
      } else if (m.t === 'i' && host.playing && i >= 0) ctl[i] = { x: m.x, y: m.y, b: m.b };
    },
    leave(id) { if (host !== h) return; const p = room.find(q => q.pid === id), i = crew.findIndex(q => q.pid === id); if (!p) return; if (host.playing && i >= 0) { crew[i].bot = 1; toast(p.name + ' หลุด บอทเล่นแทน'); } else toast(p.name + ' ออกไปแล้ว'); room = room.filter(q => q !== p); tellRoom(); },
  });
  try { await h.open(); if (host !== h) return; role = 'host'; room = []; seat({ pid, name: clean(me.name, 'เจ้าของห้อง'), char: me.char }); drawQR(h.code); tellRoom(); screen('lobby'); }
  catch (e) { if (host === h) fail(e.message); } finally { $('make').disabled = false; $('make').textContent = 'สร้างห้อง ชวนเพื่อนคนละเครื่อง'; }
}
async function join(code) {
  const b = $('join').querySelector('button'); $('msg').textContent = ''; b.disabled = true; b.textContent = 'กำลังเข้า…';
  const g = guest = new Guest(PRE, code, { id: pid, name: clean(me.name, ''), char: me.char }, {
    msg(m) {
      if (m.t === 'room') { if (at() !== 'play') { showRoom(m.list || [], code); if (at() !== 'end') screen('lobby'); $('waiting').textContent = m.playing ? 'เพื่อนกำลังเล่นอยู่ รอรอบถัดไป' : 'รอเจ้าของห้องกดเริ่ม'; } }
      else if (m.t === 'go') { crew = m.crew.map((p, i) => ({ name: clean(p.name, '?'), char: p.char % N || 0, me: i === m.you })); ctl = crew.map(() => ({ x: 0, y: 0, b: 0 })); snaps = []; last = sim = null; demo = false; heard = 0; play(); }
      else if (m.t === 's') { heard = performance.now(); snaps.push(m.p); if (snaps.length > 40) snaps.shift(); m.e?.forEach(e => happen(e, m.p)); }
      else if (m.t === 'pause') toast(m.on ? 'เจ้าของห้องสลับหน้าจอ รอสักครู่' : 'เล่นต่อ!'); else if (m.t === 'end') finish(m.r); else if (m.t === 'full') fail(`ห้องนี้เต็มแล้ว เล่นได้สูงสุด ${GAME.max} คน`); else if (m.t === 'bye') fail('เจ้าของห้องปิดห้องแล้ว');
    }, lost(x) { toast(x ? 'สัญญาณหลุด กำลังต่อใหม่…' : 'ต่อกลับมาแล้ว', x); }, gone() { fail('ต่อกลับไปที่ห้องไม่ได้ ลองเข้าห้องใหม่อีกครั้ง'); },
  });
  try { await g.open(); if (guest !== g) return; role = 'guest'; drawQR(code); showRoom([], code); if (at() === 'home') screen('lobby'); document.body.classList.add('isguest'); }
  catch (e) { if (guest === g) fail(e.message); } finally { b.disabled = false; b.textContent = 'เข้าห้อง'; }
}
document.addEventListener('visibilitychange', () => host?.playing && host.all({ t: 'pause', on: document.hidden }));   // มือถือหยุดเกมเมื่อสลับแอป จึงบอกเพื่อน
function leave() { host?.close(); guest?.close(); host = guest = null; role = 'solo'; room = []; pads = []; big(); attract(); screen('home'); $('msg').textContent = ''; }

$('make').onclick = make; $('same').onclick = () => screen('setup'); $('go1').onclick = local; $('go2').onclick = hostStart; $('again').onclick = () => role === 'host' ? hostStart() : local(); all('.back').forEach(b => b.onclick = leave);
$('join').onsubmit = e => { e.preventDefault(); const c = cleanCode($('code').value); c.length < 5 ? $('msg').textContent = 'รหัสห้องมี 5 ตัว ดูได้จากเครื่องเจ้าของห้อง' : join(c); };
$('quit').onclick = () => { $('ask').children[0].textContent = role === 'host' ? 'ออกแล้วห้องจะปิด เพื่อนจะหลุดด้วย' : 'ออกจากเกมนี้ไหม'; $('ask').hidden = false; }; $('yes').onclick = leave; $('no').onclick = () => $('ask').hidden = true;
$('copy').onclick = async () => { const u = link($('room').textContent); try { await navigator.clipboard.writeText(u); toast('คัดลอกลิงก์แล้ว'); } catch { toast(u); } };

/* ลูปหลัก: คำนวณก้าวคงที่ 1/60 ส่งภาพรวม 20 ครั้งต่อวินาที เพื่อนดูช้ากว่าราว 0.1 วินาทีเพื่อความลื่น */
let prev = performance.now(), acc = 0, evq = [];
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - prev) / 1000); prev = now; let s;
  if (sim) {
    for (acc = Math.min(acc + dt, .1); acc >= 1 / 60; acc -= 1 / 60) { crew.forEach((p, i) => sim.input(i, p.bot ? sim.bot(i) : ctl[i])); sim.step(1 / 60); }
    const ev = sim.events.splice(0), cur = sim; s = sim.pack();
    if (role === 'host' && host?.playing && !demo) { evq.push(...ev); if (now - sentAt > 48 || ev.length) { host.all({ t: 's', p: s, e: evq }); evq = []; sentAt = now; } }
    ev.forEach(e => happen(e, s)); if (sim === cur && sim.phase === 'end' && !sim.told) { sim.told = 1; if (demo) attract(); else { const r = sim.result(); if (role === 'host') { host.playing = false; host.all({ t: 'end', r }); } finish(r); } }
  } else if (snaps.length) {
    const nw = snaps.at(-1).t, want = nw - .09; clock += dt; clock = Math.abs(want - clock) > .4 ? want : Math.min(nw + .05, clock + (want - clock) * .08);
    let b = snaps.findIndex(p => p.t >= clock); if (b < 0) b = snaps.length - 1; const B = snaps[b], A = snaps[Math.max(0, b - 1)]; s = last = B.t > A.t ? lerp(A, B, Math.max(0, Math.min(1, (clock - A.t) / (B.t - A.t)))) : B;
    if (at() === 'play' && heard && s.phase === 'run' && now - heard > 2000) { heard = now; toast('รอเครื่องเจ้าของห้อง…', true); }
    const c = pads[0] && ctl[pads[0].i]; if (c) { const k = [Math.round(c.x * 20), Math.round(c.y * 20), c.b].join(); if (k !== c.k && (c.b !== c.pb || now - sentAt > 45)) { guest?.send({ t: 'i', x: c.x, y: c.y, b: c.b }); c.k = k; c.pb = c.b; sentAt = now; } }
  }
  if (!s) return; view.top = at() === 'play' ? 64 : 128; view.draw(s, dt, crew); if (at() !== 'play') return;
  pads.forEach(p => p.act.style.setProperty('--g', ready(s, p.i))); hud(s).forEach((x, i) => { const h = $('hud').querySelectorAll('span')[i]; if (h && h.textContent !== x) h.textContent = x; });
  if (s.phase === 'count') { const n = String(Math.max(1, Math.ceil(s.wait))); if ($('big').firstChild?.textContent !== n) { big(n, GAME.help); tone(440, 430, .1, 'square', .05); } }
}
attract(); screen('home'); requestAnimationFrame(frame);
const inv = cleanCode(location.hash.slice(1)); if (inv.length === 5 && canNet) { $('code').value = inv; $('msg').textContent = `เพื่อนชวนเข้าห้อง ${inv} ใส่ชื่อแล้วกดเข้าห้อง`; }
if (/[?&]debug\b/.test(location.search)) window.party = { get sim() { return sim; }, get last() { return last; }, get crew() { return crew; }, get pads() { return pads; }, view, ctl: () => ctl };   // ช่องให้ชุดทดสอบ
