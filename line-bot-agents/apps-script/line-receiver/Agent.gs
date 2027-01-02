/**
 * my-agent in LINE: the owner sends their agent to arrange something with another person.
 *
 * 1. The owner types "agent <name>: <mission>" in the 1:1 chat. A room opens and the reply carries a private link.
 * 2. The other person opens the link and talks to the owner's agent (AgentPage.gs), or lets their own agent do it
 *    (`my-agent join <link>`, same JSON calls). Whoever holds the link is the other side.
 * 3. A Claude worker (my-agent/my_agent/hub.py, started by a scheduled task over its API trigger) writes the
 *    agent's replies. It has no access to LINE, the Sheet or Drive: only the calls in agentPost_.
 * 4. A draft agreement counts only after the other side accepts it on the page AND the owner presses approve in
 *    LINE. Both presses carry the hash of the exact text shown. No model can approve anything.
 *
 * Text from outside is stored inside JSON columns, so a cell never starts with "=" and never becomes a formula.
 * Secrets: AGENT_LOCAL.key (git-ignored LocalAgent.gs, for the worker), AGENT_FIRE_TOKEN + AGENT_ROUTINE_ID
 * (Script Properties), and each room's token (tab agent_rooms).
 */
var AGENT_LEASE_MS = 7 * 60000;    // a worker that stays silent this long is considered dead
var AGENT_BOOT_MS = 4 * 60000;     // time a fired session gets to claim the work before the next try
var AGENT_FIRES_PER_DAY = 30;
var AGENT_PUSHES_PER_DAY = 15;     // the free LINE plan has 300 a month for everything
var AGENT_MAX_OPEN = 20;
var AGENT_PEER_MSGS_PER_DAY = 40;  // per room
var AGENT_MAX_TURNS = 30;          // agent replies per room
var AGENT_ROOM_DAYS = 14;          // a link dies after this long without activity
var AGENT_DRAFT_HOURS = 72;
var AGENT_TEXT_MAX = 2000;

/* --------------------------------------------------------------- storage */

function agentJson_(s, fallback) {
  try { return JSON.parse(s) || fallback; } catch (e) { return fallback; }
}

/** Rows of an agent tab as objects; `data` is parsed and `row` is the sheet row. */
function agentRows_(tab) {
  var r = readRows_(tab);
  return r.rows.map(function (cells, i) {
    var o = { row: r.firstRow + i };
    HEADERS[tab].forEach(function (h, c) { o[h] = cellStr_(cells[c]); });
    o.data = agentJson_(o.data, {});
    return o;
  });
}

function agentCells_(tab, o) {
  return HEADERS[tab].map(function (h) { return h === 'data' ? JSON.stringify(o.data || {}) : String(o[h]); });
}

function agentAdd_(tab, o) {
  appendRows_(tab, [agentCells_(tab, o)]);
  return o;
}

function agentSave_(tab, o) {
  sheet_(tab).getRange(o.row, 1, 1, HEADERS[tab].length).setValues([agentCells_(tab, o)]);
}

function agentSay_(roomId, who, text) {
  agentAdd_('agent_msgs', { at: nowIso_(), room_id: roomId, who: who, data: { text: text } });
}

function agentMsgs_(roomId) {
  return agentRows_('agent_msgs').filter(function (m) { return m.room_id === String(roomId); });
}

/** Removes control and invisible formatting characters, trims, cuts. */
function agentClean_(s, max) {
  return String(s === undefined || s === null ? '' : s).replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF]/g, '')
    .trim().slice(0, max || AGENT_TEXT_MAX);
}

function agentRoomLive_(room) {
  return room.status === 'open' && Date.now() - parseTime_(room.updated_at) < AGENT_ROOM_DAYS * 86400000;
}

function agentRoomByNo_(no) {
  return agentRows_('agent_rooms').filter(function (r) { return r.room_id === String(no); })[0] || null;
}

function agentRoomByToken_(token) {
  if (!/^[0-9a-f]{64}$/.test(String(token || ''))) return null;
  var found = null;
  agentRows_('agent_rooms').forEach(function (r) { if (vaultEqual_(r.token, token)) found = r; });
  return found && Date.now() - parseTime_(found.updated_at) < AGENT_ROOM_DAYS * 86400000 ? found : null;
}

/** Records that something happened in a room and whose turn it is. Call with the lock held. */
function agentTouch_(room, turn) {
  room.turn = turn;
  room.rev = String(Number(room.rev || 0) + 1);
  room.updated_at = nowIso_();
  if (turn === 'agent' && room.status === 'open') {
    room.data.fails = 0;
    props_().setProperty('AGENT_PENDING', '1');
  }
  agentSave_('agent_rooms', room);
}

function agentOwnerName_() {
  return getConfig_('agent_owner_name') || 'เจ้าของ';
}

function agentUrl_() {
  var url = prop_('AGENT_URL');
  if (url) return url;
  try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; }
}

function agentLink_(room) {
  return agentUrl_() + '?room=' + room.token;
}

/* ------------------------------------------------------------ agreements */

/** Same bytes as my_agent/store.py agreement_hash: sorted keys, no spaces, UTF-8. */
function agentHash_(a) {
  var raw = JSON.stringify({ expires: a.expires, id: a.id, terms: a.terms, title: a.title });
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw, Utilities.Charset.UTF_8)
    .map(function (b) { var v = (b + 256) % 256; return (v < 16 ? '0' : '') + v.toString(16); }).join('');
}

function agentItemHash_(item) {
  return agentHash_({ id: item.item_id, title: item.data.title, terms: item.data.terms, expires: item.data.expires });
}

/** The newest item of this kind in a room that is still waiting for someone. */
function agentOpenItem_(roomId, kind) {
  var open = agentRows_('agent_items').filter(function (i) {
    return i.room_id === String(roomId) && i.kind === kind && /^(open|peer_pending|owner_pending)$/.test(i.status);
  });
  return open[open.length - 1] || null;
}

function agentSupersede_(roomId, kind) {
  agentRows_('agent_items').forEach(function (i) {
    if (i.room_id === String(roomId) && i.kind === kind && /^(open|peer_pending|owner_pending)$/.test(i.status)) {
      i.status = 'superseded';
      agentSave_('agent_items', i);
    }
  });
}

/** Checks an agreement against the hash the person saw. Returns the item, or throws a message for that person. */
function agentAgreement_(id, hash, minLen, wantStatus) {
  var item = agentRows_('agent_items').filter(function (i) {
    return i.item_id === String(id) && i.kind === 'agreement';
  })[0];
  hash = String(hash || '');
  if (!item || hash.length < minLen || agentItemHash_(item).indexOf(hash) !== 0) throw new Error('ไม่พบข้อตกลงนี้ หรือเนื้อหาไม่ตรงกับที่แสดง');
  if (item.status !== wantStatus) {
    throw new Error({ approved: 'ข้อตกลงนี้อนุมัติไปแล้ว', rejected: 'ข้อตกลงนี้ถูกปฏิเสธไปแล้ว',
      superseded: 'ร่างนี้ถูกแทนด้วยร่างใหม่แล้ว' }[item.status] || 'ข้อตกลงนี้ยังตัดสินไม่ได้ตอนนี้');
  }
  if (parseTime_(item.data.expires) < Date.now()) throw new Error('ข้อตกลงนี้หมดอายุแล้ว');
  return item;
}

/* ------------------------------------------------ starting the worker */

function agentConfigured_() {
  return !!(agentKey_() && prop_('AGENT_FIRE_TOKEN') && prop_('AGENT_ROUTINE_ID'));
}

function agentLease_() {
  return agentJson_(prop_('AGENT_LEASE'), { id: '', until: 0 });
}

/** Counter that restarts every Bangkok day. */
function agentDaily_(name) {
  var c = agentJson_(prop_(name), {});
  var day = nowIso_().slice(0, 10);
  return c.day === day ? c : { day: day, n: 0, at: c.at || 0 };
}

/**
 * Starts a Claude worker if a room is waiting for the agent and none is running. Call without the lock.
 * Returns off | idle | running | starting | limit | fired | failed.
 */
function agentMaybeFire_() {
  if (!agentConfigured_()) return 'off';
  var state = withLock_(10000, function () {
    if (prop_('AGENT_PENDING') !== '1') return 'idle';
    if (agentLease_().until > Date.now()) return 'running';
    var f = agentDaily_('AGENT_FIRES');
    if (Date.now() - (f.at || 0) < AGENT_BOOT_MS) return 'starting';
    if (f.n >= AGENT_FIRES_PER_DAY) {
      if (!f.warned) {
        f.warned = true;
        props_().setProperty('AGENT_FIRES', JSON.stringify(f));
        logRow_('WARN', 'agent', 'daily limit of ' + AGENT_FIRES_PER_DAY + ' Claude sessions reached');
      }
      return 'limit';
    }
    f.n++;
    f.at = Date.now();
    props_().setProperty('AGENT_FIRES', JSON.stringify(f));
    return 'fire';
  });
  if (state !== 'fire') return state;
  var r;
  try { r = routineFire_('AGENT_FIRE_TOKEN', 'AGENT_ROUTINE_ID', 'agent_work'); } catch (err) { r = { ok: false, code: errMsg_(err) }; } // Qa.gs
  logRow_(r.ok ? 'INFO' : 'WARN', 'agent', r.ok ? 'Claude agent session started' : 'fire failed: HTTP ' + truncate_(redact_(r.code), 150));
  return r.ok ? 'fired' : 'failed'; // agentTick_ tries again after AGENT_BOOT_MS
}

/** Every minute, from sendOutbox: picks up work left by a worker that died or a fire that failed. */
function agentTick_() {
  try {
    if (prop_('AGENT_PENDING') === '1') agentMaybeFire_();
  } catch (err) {
    logRow_('WARN', 'agent', 'tick: ' + truncate_(errMsg_(err), 200));
  }
}

/** Queues one LINE push to the owner, within the daily cap. Call with the lock held. */
function agentNotify_(kind, payload) {
  var c = agentDaily_('AGENT_PUSHES');
  if (c.n >= AGENT_PUSHES_PER_DAY) {
    logRow_('WARN', 'agent', 'daily LINE limit reached, not pushed: ' + kind);
    return;
  }
  c.n++;
  props_().setProperty('AGENT_PUSHES', JSON.stringify(c));
  appendRows_('outbox', [['agent-' + Utilities.getUuid(), nowIso_(), kind,
    typeof payload === 'string' ? payload : JSON.stringify(payload), 'pending', '', '']]);
}

/* ------------------------------------------------------ owner, in LINE */

var AGENT_HELP = [
  'สั่ง agent ได้แบบนี้',
  '',
  'agent ต้น: นัดคุยงานกลุ่ม 1 ชั่วโมง ก่อนวันศุกร์',
  '→ ได้ลิงก์ไว้ส่งให้ต้น แล้ว agent คุยแทนคุณ',
  '',
  'agent → ดูทุกห้องที่เปิดอยู่',
  'agent ดู 3 → อ่านบทสนทนาห้อง 3',
  'agent ตอบ 3: … → ตอบคำถามที่ agent ถาม',
  'agent บอก 3: … → สั่งเพิ่มระหว่างคุย',
  'agent ลิงก์ 3 / agent หยุด 3',
  '',
  'agent ข้อมูล → สิ่งที่ agent รู้เกี่ยวกับคุณ',
  'agent จำ: … / agent ลืม 5',
  'agent แชร์ 5 / agent ซ่อน 5 → ให้ agent บอกคนอื่นได้ หรือไม่ได้'
].join('\n');

/** Parses an owner message. Returns null when it is not for the agent. */
function agentParse_(text) {
  var m = String(text || '').trim().match(/^\/?(?:agent|เอเจนต์|เอเจนท์|เอเจ้นท์|เอเย่นต์)(?:[\s:：]+([\s\S]*))?$/i);
  if (!m) return null;
  var s = agentClean_(m[1], 4000);
  var t;
  if (!s) return { cmd: 'list' };
  if ((t = s.match(/^(ตอบ|บอก)\s*([0-9๐-๙]+)\s*[:：]?\s*([^\s:：][\s\S]*)$/))) {
    return { cmd: t[1] === 'ตอบ' ? 'answer' : 'tell', no: thaiDigits_(t[2]), text: t[3].trim() };
  }
  if ((t = s.match(/^(ดู|ลิงก์|ลิงค์|หยุด)\s*([0-9๐-๙]+)$/))) {
    return { cmd: { 'ดู': 'show', 'ลิงก์': 'link', 'ลิงค์': 'link', 'หยุด': 'stop' }[t[1]], no: thaiDigits_(t[2]) };
  }
  if (s === 'ข้อมูล') return { cmd: 'facts' };
  if ((t = s.match(/^(แชร์|ซ่อน|ลืม)\s*([0-9๐-๙][0-9๐-๙\s,]*)$/))) {
    return { cmd: { 'แชร์': 'share', 'ซ่อน': 'hide', 'ลืม': 'forget' }[t[1]], ids: thaiDigits_(t[2]).split(/[\s,]+/).filter(String) };
  }
  if ((t = s.match(/^จำ[\s:：]+([\s\S]+)$/))) return { cmd: 'remember', text: t[1].trim() };
  if ((t = s.match(/^([^:：\n]{1,40})[:：\n]\s*([\s\S]+)$/))) return { cmd: 'open', name: t[1].trim(), text: t[2].trim() };
  return { cmd: 'help' };
}

function agentFireNote_(state) {
  if (state === 'off') return '\n(ยังไม่ได้เชื่อม Claude กับ agent จึงยังตอบไม่ได้)';
  if (state === 'limit') return '\n(วันนี้ agent ทำงานครบโควตาแล้ว จะเริ่มพรุ่งนี้)';
  return '';
}

/** Carries out an owner command. Returns {text, extra}. */
function agentCommand_(c) {
  var say = function (text, extra) { return { text: text, extra: extra || [] }; };
  if (c.cmd === 'help') return say(AGENT_HELP);
  if (c.cmd === 'list') return say(agentListText_());
  if (c.cmd === 'facts') return say(agentFactsText_());
  if (c.cmd === 'remember' || c.cmd === 'share' || c.cmd === 'hide' || c.cmd === 'forget') return say(agentFactsEdit_(c));

  if (c.cmd === 'open') {
    var made = withLock_(10000, function () {
      var rooms = agentRows_('agent_rooms');
      if (rooms.filter(agentRoomLive_).length >= AGENT_MAX_OPEN) return null;
      var no = rooms.reduce(function (n, r) { return Math.max(n, Number(r.room_id) || 0); }, 0) + 1;
      var room = { room_id: String(no), token: (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''),
        created_at: nowIso_(), updated_at: nowIso_(), status: 'open', turn: 'agent', rev: '1',
        data: { peer: agentClean_(c.name, 40), brief: agentClean_(c.text, 4000), fails: 0 } };
      agentAdd_('agent_rooms', room);
      props_().setProperty('AGENT_PENDING', '1');
      return room;
    });
    if (!made) return say('เปิดห้องพร้อมกันได้ไม่เกิน ' + AGENT_MAX_OPEN + ' ห้อง พิมพ์ agent เพื่อดูว่าจะหยุดห้องไหน');
    var note = agentFireNote_(agentMaybeFire_());
    return say('เปิดห้อง ' + made.room_id + ' ให้ ' + made.data.peer + ' แล้ว\nส่งลิงก์นี้ให้เขา ใครมีลิงก์ก็คุยได้ จึงควรส่งทางแชทส่วนตัว\n\n' +
      agentLink_(made) + '\n\nตกลงกันได้เมื่อไร ผมจะส่งให้คุณกดอนุมัติที่นี่' + note, [agentShareMessage_(made)]);
  }

  var room = agentRoomByNo_(c.no);
  if (!room) return say('ไม่พบห้อง ' + c.no + ' พิมพ์ agent เพื่อดูทุกห้อง');
  if (c.cmd === 'show') return say(agentTranscript_(room));
  if (!agentRoomLive_(room)) return say('ห้อง ' + c.no + ' จบไปแล้ว เปิดห้องใหม่ได้ด้วย agent ' + room.data.peer + ': …');
  if (c.cmd === 'link') return say(agentLink_(room), [agentShareMessage_(room)]);
  if (c.cmd === 'stop') {
    withLock_(10000, function () {
      room = agentRoomByNo_(c.no);
      agentClose_(room, 'closed', agentOwnerName_() + 'ปิดการสนทนานี้แล้ว');
    });
    return say('หยุดห้อง ' + c.no + ' แล้ว');
  }
  // answer / tell: the owner's words become part of the private brief
  return say(agentTell_(c.no, c.text, c.cmd === 'answer'));
}

function agentTell_(no, text, isAnswer) {
  text = agentClean_(text, 2000);
  var ok = withLock_(10000, function () {
    var room = agentRoomByNo_(no);
    if (!room || !agentRoomLive_(room)) return false;
    var q = agentOpenItem_(no, 'question');
    if (q) {
      q.status = 'answered';
      q.data.answer = text;
      agentSave_('agent_items', q);
    }
    room.data.brief = (room.data.brief + '\n' + (q && isAnswer ? 'ถามว่า "' + q.data.question + '" ตอบว่า: ' : 'เพิ่มเติม: ') + text).slice(-8000);
    agentTouch_(room, 'agent');
    return true;
  });
  return ok ? 'รับทราบ agent จะคุยต่อในห้อง ' + no + agentFireNote_(agentMaybeFire_()) : 'ห้อง ' + no + ' จบไปแล้ว';
}

/** Ends a room. Call with the lock held. */
function agentClose_(room, status, systemText) {
  agentSupersede_(room.room_id, 'question');
  if (status !== 'done') agentSupersede_(room.room_id, 'agreement');
  room.status = status;
  agentTouch_(room, 'none');
  if (systemText) agentSay_(room.room_id, 'system', systemText);
}

function agentStateText_(room) {
  if (room.status === 'done') return 'ตกลงกันแล้ว';
  if (room.status !== 'open') return 'จบแล้ว';
  if (!agentRoomLive_(room)) return 'ลิงก์หมดอายุ';
  var a = agentOpenItem_(room.room_id, 'agreement');
  if (a && a.status === 'owner_pending') return 'รอคุณอนุมัติ';
  if (a) return 'รออีกฝ่ายตอบร่าง';
  var q = agentOpenItem_(room.room_id, 'question');
  if (q) return 'รอคุณตอบ: ' + truncate_(q.data.question, 120);
  return room.turn === 'agent' ? 'agent กำลังคิด' : (room.turn === 'owner' ? 'รอคุณสั่งต่อ' : 'รออีกฝ่ายตอบ');
}

function agentListText_() {
  var rooms = agentRows_('agent_rooms').filter(agentRoomLive_);
  if (!rooms.length) return 'ตอนนี้ไม่มีห้องที่เปิดอยู่\n\n' + AGENT_HELP;
  return ['ห้องที่เปิดอยู่'].concat(rooms.map(function (r) {
    return '\n' + r.room_id + ') ' + r.data.peer + ' · ' + truncate_(r.data.brief.split('\n')[0], 60) + '\n   ' + agentStateText_(r);
  })).join('\n');
}

function agentTranscript_(room) {
  var names = { peer: room.data.peer, agent: 'agent', system: 'ระบบ' };
  var lines = agentMsgs_(room.room_id).map(function (m) { return (names[m.who] || m.who) + ': ' + m.data.text; });
  var head = 'ห้อง ' + room.room_id + ' ' + room.data.peer + ' (' + agentStateText_(room) + ')\n\n';
  var body = lines.join('\n\n') || 'ยังไม่มีข้อความ';
  var room_ = 4800 - head.length;
  return head + (body.length > room_ ? '…' + body.slice(-room_) : body);
}

/* facts: what the agent knows about the owner */

function agentFactsText_() {
  var facts = agentRows_('agent_facts').filter(function (f) { return f.share !== 'never'; });
  if (!facts.length) return 'agent ยังไม่รู้อะไรเกี่ยวกับคุณ เพิ่มได้ด้วย agent จำ: …';
  return truncate_(['สิ่งที่ agent รู้เกี่ยวกับคุณ', '[แชร์] = บอกคนอื่นได้  [ลับ] = ใช้ร่างคำตอบให้คุณดูเท่านั้น', '']
    .concat(facts.map(function (f) { return f.fact_id + ' [' + (f.share === 'shared' ? 'แชร์' : 'ลับ') + '] ' + f.data.text; }))
    .join('\n'), 4800);
}

function agentFactsEdit_(c) {
  return withLock_(10000, function () {
    var facts = agentRows_('agent_facts');
    if (c.cmd === 'remember') {
      var id = facts.reduce(function (n, f) { return Math.max(n, Number(f.fact_id) || 0); }, 0) + 1;
      agentAdd_('agent_facts', { fact_id: String(id), share: 'private', data: { text: agentClean_(c.text, 500), source: 'LINE' } });
      return 'จำแล้วเป็นข้อ ' + id + ' [ลับ]\nถ้าให้ agent บอกคนอื่นได้ พิมพ์ agent แชร์ ' + id;
    }
    var hit = facts.filter(function (f) { return f.share !== 'never' && c.ids.indexOf(f.fact_id) >= 0; });
    if (!hit.length) return 'ไม่พบข้อที่ระบุ พิมพ์ agent ข้อมูล เพื่อดูเลขข้อ';
    if (c.cmd === 'forget') deleteSheetRows_(sheet_('agent_facts'), hit.map(function (f) { return f.row; }));
    else hit.forEach(function (f) { f.share = c.cmd === 'share' ? 'shared' : 'private'; agentSave_('agent_facts', f); });
    var verb = { forget: 'ลบแล้ว', share: 'agent บอกคนอื่นได้แล้ว', hide: 'เก็บเป็นความลับแล้ว' }[c.cmd];
    return verb + '\n' + hit.map(function (f) { return f.fact_id + ' ' + f.data.text; }).join('\n');
  });
}

/* LINE cards */

function agentPostback_(label, data, style, typed) {
  var action = { type: 'postback', label: label, data: data };
  if (typed) { action.inputOption = 'openKeyboard'; action.fillInText = typed; } else action.displayText = label;
  return { type: 'button', style: style, height: 'sm', action: action };
}

function agentBubble_(alt, title, body, buttons) {
  return { type: 'flex', altText: truncate_(alt, 400), contents: { type: 'bubble',
    body: { type: 'box', layout: 'vertical', spacing: 'sm', contents:
      [{ type: 'text', text: truncate_(title, 200), weight: 'bold', size: 'md', wrap: true }].concat(body.map(function (b) {
        return { type: 'text', text: truncate_(b.text, 1500) || '-', size: b.small ? 'xs' : 'sm', wrap: true, color: b.small ? '#777777' : '#333333' };
      })) },
    footer: { type: 'box', layout: 'vertical', spacing: 'sm', contents: buttons } } };
}

function agentShareMessage_(room) {
  var text = 'คุยเรื่องนี้กับ agent ของ' + agentOwnerName_() + 'ได้ที่ลิงก์นี้ ' + agentLink_(room);
  return agentBubble_('ส่งลิงก์ให้ ' + room.data.peer, 'ส่งลิงก์ให้ ' + room.data.peer,
    [{ text: 'กดแล้วเลือกแชทของเขาใน LINE' }],
    [{ type: 'button', style: 'primary', height: 'sm',
      action: { type: 'uri', label: 'ส่งใน LINE', uri: 'https://line.me/R/share?text=' + encodeURIComponent(text) } }]);
}

/** Builds the card for outbox kinds agent_question and agent_agreement. */
function agentOutboxMessage_(kind, payload) {
  var p = JSON.parse(payload);
  var read = { type: 'button', style: 'link', height: 'sm',
    action: { type: 'message', label: 'อ่านบทสนทนา', text: 'agent ดู ' + p.room } };
  if (kind === 'agent_question') {
    var buttons = [agentPostback_('พิมพ์คำตอบ', 'agx=type', 'primary', 'agent ตอบ ' + p.room + ': '), read];
    var body = [{ text: p.question }];
    if (p.suggest) {
      body.push({ text: 'จากที่ผมจำได้ ตอบแบบนี้ไหม: ' + p.suggest });
      buttons.unshift(agentPostback_('ใช้คำตอบนี้', 'agx=use&id=' + p.id, 'primary'));
      buttons[1].style = 'secondary';
    }
    return agentBubble_('agent ถาม: ' + p.question, 'คุยกับ ' + p.peer + ' อยู่ ขอถามก่อน', body, buttons);
  }
  var tail = '&id=' + p.id + '&h=' + p.hash.slice(0, 16);
  return agentBubble_('รออนุมัติ: ' + p.title, p.title,
    p.terms.map(function (t) { return { text: '• ' + t }; }).concat(p.warning ? [{ text: 'เช็กก่อน (คุณเห็นคนเดียว): ' + p.warning }] : []).concat([
      { text: p.peer + ' (คนที่ถือลิงก์) ตกลงแล้ว · หมดอายุ ' + p.expires.slice(0, 16).replace('T', ' '), small: true }]),
    [agentPostback_('อนุมัติ', 'agx=approve' + tail, 'primary'), agentPostback_('ไม่อนุมัติ', 'agx=reject' + tail, 'secondary'), read]);
}

/** Owner pressed a button on an agent card. Returns {text, extra} or null when there is nothing to say. */
function agentOwnerPostback_(data) {
  var get = function (k) { var m = String(data).match(new RegExp('(?:^|&)' + k + '=([^&]*)')); return m ? m[1] : ''; };
  var act = get('agx');
  if (act === 'type') return null; // only opened the keyboard
  if (act === 'use') {
    var q = agentRows_('agent_items').filter(function (i) { return i.item_id === get('id') && i.kind === 'question'; })[0];
    if (!q || q.status !== 'open' || !q.data.suggest) return { text: 'คำถามนี้ตอบไปแล้ว', extra: [] };
    return { text: agentTell_(q.room_id, q.data.suggest, true), extra: [] };
  }
  if (act !== 'approve' && act !== 'reject') return null;
  try {
    return withLock_(10000, function () {
      var item = agentAgreement_(get('id'), get('h'), 16, 'owner_pending');
      var room = agentRoomByNo_(item.room_id);
      item.data.owner_at = nowIso_();
      item.status = act === 'approve' ? 'approved' : 'rejected';
      agentSave_('agent_items', item);
      logRow_('INFO', 'agent', 'agreement ' + item.item_id + ' ' + item.status + ' by owner');
      if (act === 'approve') {
        agentClose_(room, 'done', agentOwnerName_() + 'อนุมัติแล้ว ข้อตกลงนี้มีผลทั้งสองฝ่าย');
        return { text: 'อนุมัติแล้ว: ' + item.data.title + '\n• ' + item.data.terms.join('\n• ') + '\n\n' + room.data.peer + ' จะเห็นผลในหน้าลิงก์', extra: [] };
      }
      agentSay_(room.room_id, 'system', agentOwnerName_() + 'ยังไม่ตกลงกับร่างนี้');
      agentTouch_(room, 'owner');
      return { text: 'ไม่อนุมัติแล้ว\nอยากให้ agent คุยต่อ พิมพ์ agent บอก ' + room.room_id + ': ต้องการแก้อะไร\nไม่ต้องการแล้ว พิมพ์ agent หยุด ' + room.room_id, extra: [] };
    });
  } catch (err) {
    return { text: errMsg_(err), extra: [] };
  }
}

/* ------------------------------------------------- the other side (link) */

/** Called from the page (google.script.run) and by other agents (POST ?room=). The room token is the only key. */
function agentRoom(token, op, arg) {
  try {
    var room = agentRoomByToken_(token);
    if (!room) return { error: 'ลิงก์นี้ใช้ไม่ได้ หรือหมดอายุแล้ว' };
    arg = arg && typeof arg === 'object' ? arg : {};
    if (op === 'send') {
      var text = agentClean_(arg.text);
      if (!text) return { error: 'ยังไม่ได้พิมพ์ข้อความ' };
      var err = withLock_(15000, function () {
        room = agentRoomByToken_(token);
        if (!room || !agentRoomLive_(room)) return 'การสนทนานี้จบแล้ว';
        var day = Date.now() - 86400000;
        var mine = agentMsgs_(room.room_id).filter(function (m) { return m.who === 'peer' && parseTime_(m.at) > day; });
        if (mine.length >= AGENT_PEER_MSGS_PER_DAY) return 'วันนี้ส่งครบจำนวนแล้ว ลองใหม่พรุ่งนี้';
        agentSay_(room.room_id, 'peer', text);
        agentTouch_(room, 'agent');
        return '';
      });
      if (err) return { error: err };
      agentMaybeFire_();
    } else if (op === 'decide') {
      withLock_(15000, function () {
        room = agentRoomByToken_(token);
        if (!room || !agentRoomLive_(room)) throw new Error('การสนทนานี้จบแล้ว');
        var item = agentAgreement_(arg.id, arg.hash, 64, 'peer_pending');
        if (item.room_id !== room.room_id) throw new Error('ไม่พบข้อตกลงนี้');
        if (arg.decision !== 'approved' && arg.decision !== 'rejected') throw new Error('คำสั่งไม่ถูกต้อง');
        item.data.peer_at = nowIso_();
        item.status = arg.decision === 'approved' ? 'owner_pending' : 'rejected';
        agentSave_('agent_items', item);
        agentSay_(room.room_id, 'system', arg.decision === 'approved'
          ? room.data.peer + 'ตกลงกับร่างนี้ รอ' + agentOwnerName_() + 'อนุมัติ' : room.data.peer + 'ยังไม่ตกลงกับร่างนี้');
        agentTouch_(room, arg.decision === 'approved' ? 'owner' : 'peer');
        if (arg.decision === 'approved') {
          agentNotify_('agent_agreement', { id: item.item_id, room: room.room_id, peer: room.data.peer, title: item.data.title,
            terms: item.data.terms, expires: item.data.expires,
            warning: item.data.warning || '', hash: agentItemHash_(item) });
        }
      });
    } else if (op !== 'get') {
      return { error: 'คำสั่งไม่ถูกต้อง' };
    }
    return agentRoomView_(agentRoomByToken_(token));
  } catch (e) {
    return { error: truncate_(errMsg_(e), 200) };
  }
}

/** What the other side may see. Never the brief, the questions to the owner, or the facts. */
function agentRoomView_(room) {
  var items = agentRows_('agent_items').filter(function (i) {
    return i.room_id === room.room_id && i.kind === 'agreement' && i.status !== 'superseded';
  });
  var a = items[items.length - 1];
  return {
    owner: agentOwnerName_(), peer: room.data.peer, status: agentRoomLive_(room) ? 'open' : room.status, turn: room.turn,
    messages: agentMsgs_(room.room_id).map(function (m) { return { who: m.who, text: m.data.text, at: m.at }; }),
    draft: a ? { id: a.item_id, title: a.data.title, terms: a.data.terms, expires: a.data.expires, hash: agentItemHash_(a), status: a.status } : null
  };
}

function agentRoomPost_(e) {
  var body = agentJson_(e.postData && e.postData.contents, {});
  return vaultText_(JSON.stringify(agentRoom(e.parameter.room, body.op, body)));
}

/* ------------------------------------------------------------ the worker */

function agentKey_() {
  var l = (typeof AGENT_LOCAL !== 'undefined' && AGENT_LOCAL) ? AGENT_LOCAL : null;
  return (l && typeof l.key === 'string' && l.key.length >= 32) ? l.key : '';
}

/** POST <exec>?agent=1  body {"key","op",...}. A wrong key gets the same answer as an unknown path. */
function agentPost_(e) {
  var b = agentJson_(e.postData && e.postData.contents, {});
  var key = agentKey_();
  if (!key || typeof b.key !== 'string' || !vaultEqual_(b.key, key)) return ContentService.createTextOutput('Not found');
  var out;
  try {
    var fn = { claim: agentClaim_, next: agentNext_, commit: agentCommit_, fail: agentFail_, release: agentRelease_,
      profile: agentProfile_ }[b.op];
    out = fn ? withLock_(20000, function () { return fn(b); }) : { error: 'unknown op' };
  } catch (err) {
    logRow_('WARN', 'agent', b.op + ': ' + truncate_(errMsg_(err), 200));
    out = { error: truncate_(errMsg_(err), 200) };
  }
  return vaultText_(JSON.stringify(out));
}

function agentHolds_(b) {
  var l = agentLease_();
  if (!b.worker || l.id !== b.worker) throw new Error('lease lost');
  props_().setProperty('AGENT_LEASE', JSON.stringify({ id: b.worker, until: Date.now() + AGENT_LEASE_MS }));
}

function agentClaim_(b) {
  var l = agentLease_();
  if (!b.worker) throw new Error('worker id missing');
  if (l.until > Date.now() && l.id !== b.worker) return { busy: true };
  props_().setProperty('AGENT_LEASE', JSON.stringify({ id: String(b.worker), until: Date.now() + AGENT_LEASE_MS }));
  var f = agentDaily_('AGENT_FIRES');
  f.at = 0; // it has started: when it ends, new work may fire the next one at once
  props_().setProperty('AGENT_FIRES', JSON.stringify(f));
  return { ok: true };
}

function agentWaiting_() {
  return agentRows_('agent_rooms').filter(function (r) { return agentRoomLive_(r) && r.turn === 'agent'; })
    .sort(function (x, y) { return parseTime_(x.updated_at) - parseTime_(y.updated_at); });
}

function agentNext_(b) {
  agentHolds_(b);
  var rooms = agentWaiting_();
  for (var i = 0; i < rooms.length; i++) {
    var room = rooms[i];
    var msgs = agentMsgs_(room.room_id);
    if (msgs.filter(function (m) { return m.who === 'agent'; }).length >= AGENT_MAX_TURNS) {
      agentClose_(room, 'ended', 'การสนทนานี้ยาวเกินกำหนดแล้ว ' + agentOwnerName_() + 'จะติดต่อกลับเอง');
      agentNotify_('text', 'agent คุยกับ ' + room.data.peer + ' ครบ ' + AGENT_MAX_TURNS + ' รอบแล้วยังไม่จบ จึงปิดห้อง ' + room.room_id);
      continue;
    }
    var q = agentOpenItem_(room.room_id, 'question');
    var a = agentOpenItem_(room.room_id, 'agreement');
    return { room: room.room_id, rev: room.rev, peer: room.data.peer, brief: room.data.brief,
      owner: agentOwnerName_(), agent: getConfig_('agent_name') || 'Agent ของ' + agentOwnerName_(),
      messages: msgs.slice(-60).map(function (m) { return { who: m.who, text: m.data.text }; }),
      waiting: q ? q.data.question : '',
      draft: a ? { title: a.data.title, terms: a.data.terms, status: a.status } : null,
      facts: agentRows_('agent_facts').map(function (f) { return { share: f.share, text: f.data.text }; }) };
  }
  return { idle: true };
}

/** Stores what the worker decided. Nothing here commits the owner. */
function agentCommit_(b) {
  agentHolds_(b);
  var room = agentRoomByNo_(b.room);
  if (!room || !agentRoomLive_(room) || room.rev !== String(b.rev)) return { stale: true }; // something happened meanwhile
  var reply = agentClean_(b.reply, 3000);
  if (!reply) throw new Error('empty reply');
  var turn = 'peer';
  if (b.action === 'propose') {
    var terms = Array.isArray(b.terms) ? b.terms.map(function (t) { return agentClean_(t, 500); }).filter(String) : [];
    var title = agentClean_(b.title, 200);
    if (!title || !terms.length || terms.length > 15) throw new Error('bad draft');
    agentSupersede_(room.room_id, 'agreement');
    agentAdd_('agent_items', { item_id: Utilities.getUuid().slice(0, 8), room_id: room.room_id, created_at: nowIso_(), kind: 'agreement',
      status: 'peer_pending', data: { title: title, terms: terms, warning: agentClean_(b.suggest, 500), expires: toBkkIso_(new Date(Date.now() + AGENT_DRAFT_HOURS * 3600000)) } });
  } else if (b.action === 'ask_owner') {
    var question = agentClean_(b.question, 500) || reply;
    var q = { question: question, suggest: agentClean_(b.suggest, 500) };
    agentSupersede_(room.room_id, 'question');
    var id = Utilities.getUuid().slice(0, 8);
    agentAdd_('agent_items', { item_id: id, room_id: room.room_id, created_at: nowIso_(), kind: 'question', status: 'open', data: q });
    agentNotify_('agent_question', { id: id, room: room.room_id, peer: room.data.peer, question: q.question, suggest: q.suggest });
    turn = 'owner';
  }
  agentSay_(room.room_id, 'agent', reply);
  if (b.action === 'end') {
    agentClose_(room, 'ended', '');
    agentNotify_('text', 'agent คุยกับ ' + room.data.peer + ' จบแล้วโดยไม่มีข้อตกลง (ห้อง ' + room.room_id + ')\nข้อความสุดท้าย: ' +
      truncate_(reply, 500) + '\n\nอ่านทั้งหมด พิมพ์ agent ดู ' + room.room_id);
  } else {
    agentTouch_(room, turn);
  }
  return { ok: true };
}

/** The worker could not get an answer from Claude. After three tries the owner is told and the room waits. */
function agentFail_(b) {
  agentHolds_(b);
  var room = agentRoomByNo_(b.room);
  if (!room || room.rev !== String(b.rev)) return { stale: true };
  room.data.fails = Number(room.data.fails || 0) + 1;
  logRow_('WARN', 'agent', 'room ' + room.room_id + ' try ' + room.data.fails + ' failed: ' + truncate_(redact_(b.reason), 200));
  if (room.data.fails < 3) {
    agentSave_('agent_rooms', room);
    return { ok: true };
  }
  agentTouch_(room, 'owner');
  agentNotify_('text', 'agent ตอบ ' + room.data.peer + ' ไม่ได้ เพราะเรียก Claude ไม่สำเร็จ 3 ครั้ง (ห้อง ' + room.room_id +
    ')\nให้ลองใหม่ พิมพ์ agent บอก ' + room.room_id + ': คุยต่อ');
  return { ok: true };
}

/** Ends the worker's turn, unless new work arrived: then it keeps the lease and goes on. */
function agentRelease_(b) {
  agentHolds_(b);
  if (agentWaiting_().length && !b.force) return { more: true };
  if (!agentWaiting_().length) props_().deleteProperty('AGENT_PENDING');
  props_().deleteProperty('AGENT_LEASE');
  return { ok: true };
}

/** Loads the owner's profile from `my-agent hub push-profile`. Keeps what the owner already chose in LINE. */
function agentProfile_(b) {
  if (b.name) setConfig_('agent_owner_name', agentClean_(b.name, 40));
  if (b.agent_name) setConfig_('agent_name', agentClean_(b.agent_name, 60));
  var facts = agentRows_('agent_facts');
  var have = {};
  facts.forEach(function (f) { have[f.data.text] = true; });
  var id = facts.reduce(function (n, f) { return Math.max(n, Number(f.fact_id) || 0); }, 0);
  var added = 0;
  (Array.isArray(b.facts) ? b.facts : []).slice(0, 300).forEach(function (f) {
    var text = agentClean_(f && f.text, 500);
    if (!text || have[text]) return;
    have[text] = true;
    added++;
    agentAdd_('agent_facts', { fact_id: String(++id), share: { shared: 'shared', never: 'never' }[f.share] || 'private',
      data: { text: text, source: agentClean_(f.source, 80) } });
  });
  return { ok: true, added: added };
}
