'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, makeResponse } = require('./harness');

const OWNER = 'Uowner000000000000000000000000000';
const OTHER = 'Uother000000000000000000000000000';
const GROUP = 'Cgroup000000000000000000000000000';
const TOKEN = 'test-channel-token-abcdefghijklmnop';

function router(call) {
  if (call.url.includes('/summary')) return makeResponse(200, { groupId: GROUP, groupName: 'วิชาการตลาด 1/69' });
  if (call.url.includes('/member/')) return makeResponse(200, { displayName: 'อาจารย์สมชาย' });
  if (call.url.includes('/v2/bot/profile/')) return makeResponse(200, { displayName: 'Someone' });
  if (call.url.includes('api-data.line.me')) return makeResponse(200, 'BINARY', 'image/png');
  if (call.url.endsWith('/message/push')) return makeResponse(200, '{}');
  return makeResponse(200, '{}');
}

function setupEnv(extra) {
  const env = load('line-receiver/Code.gs', {
    router: (extra && extra.router) || router,
    props: Object.assign({ LINE_CHANNEL_ACCESS_TOKEN: TOKEN }, (extra && extra.props) || {})
  });
  env.ctx.setup();
  return env;
}

function post(env, events, key) {
  const k = key === undefined ? env.mocks.props.store.WEBHOOK_KEY : key;
  return env.ctx.doPost({ parameter: { key: k }, postData: { contents: JSON.stringify({ destination: 'x', events }) } });
}

let seq = 0;
function textEvent(source, text, extra) {
  seq++;
  return Object.assign({
    type: 'message', webhookEventId: 'EV' + seq, timestamp: Date.now(), replyToken: 'RT' + seq,
    source, message: { type: 'text', id: 'M' + seq, text }
  }, extra || {});
}
const groupSrc = { type: 'group', groupId: GROUP, userId: OTHER };
const ownerSrc = { type: 'user', userId: OWNER };

function setOwner(env) {
  const rows = env.mocks.ss.sheets.config.data;
  rows.find((r) => r[0] === 'owner_user_id')[1] = OWNER;
}

const replies = (env) => env.mocks.fetch.calls.filter((c) => c.url.endsWith('/message/reply'));

test('setup creates tabs, headers, folders, keys, triggers and is idempotent', () => {
  const env = setupEnv();
  const { ss, props, script, drive } = env.mocks;
  assert.deepEqual(Object.keys(ss.sheets).sort(), ['agent_facts', 'agent_items', 'agent_msgs', 'agent_rooms', 'classroom', 'config', 'decisions', 'events', 'log', 'outbox']);
  assert.deepEqual(ss.sheets.events.data[0].slice(0, 3), ['event_id', 'received_at', 'source_type']);
  assert.equal(ss.sheets.events.data[0].length, 14);
  assert.equal(ss.sheets.classroom.data[0].length, 11);
  const cfg = Object.fromEntries(ss.rows('config'));
  assert.equal(cfg.retention_days, '0');
  assert.ok(props.store.WEBHOOK_KEY && props.store.WEBHOOK_KEY.length >= 32);
  assert.ok(props.store.OWNER_SETUP_CODE);
  assert.ok(props.store.IMAGES_FOLDER_ID && props.store.DOCS_FOLDER_ID && props.store.SECURE_FOLDER_ID);
  assert.equal(drive.root.length, 1);
  assert.equal(script.triggers.length, 2);
  const logText = ss.rows('log').map((r) => r[3]).join('\n');
  assert.match(logText, /showSetupInfo/);
  assert.ok(!logText.includes(props.store.WEBHOOK_KEY), 'webhook key must not reach the log tab');
  assert.ok(!logText.includes(props.store.OWNER_SETUP_CODE), 'owner code must not reach the log tab');
  assert.ok(!logText.includes(TOKEN), 'token must never be logged');

  const key = props.store.WEBHOOK_KEY;
  env.ctx.setup();
  assert.equal(script.triggers.length, 2);
  assert.equal(drive.root.length, 1);
  assert.equal(props.store.WEBHOOK_KEY, key);
  assert.equal(ss.rows('config').length, 8);
});

test('setup reuses existing LINE Bot Hub folders found by name', () => {
  const env = load('line-receiver/Code.gs', { router, props: { LINE_CHANNEL_ACCESS_TOKEN: TOKEN } });
  const top = env.mocks.drive.DriveApp.createFolder('LINE Bot Hub');
  const images = top.createFolder('images');
  env.ctx.setup();
  assert.equal(env.mocks.drive.root.length, 1);
  assert.equal(env.mocks.props.store.DRIVE_FOLDER_ID, top.getId());
  assert.equal(env.mocks.props.store.IMAGES_FOLDER_ID, images.getId());
  assert.equal(top.children.length, 3);
});

test('wrong webhook key is rejected without writing anything', () => {
  const env = setupEnv();
  const out = post(env, [textEvent(groupSrc, 'hello')], 'wrong');
  assert.equal(out.getContent(), 'OK');
  assert.equal(env.mocks.ss.rows('events').length, 0);
  assert.equal(env.mocks.fetch.calls.length, 0);
  post(env, [textEvent(groupSrc, 'hello')], null);
  assert.equal(env.mocks.ss.rows('events').length, 0);
});

test('group text is stored with group and sender names and never replied to', () => {
  const env = setupEnv();
  const out = post(env, [textEvent(groupSrc, 'ส่งรายงานการตลาด วันศุกร์นี้')]);
  assert.equal(out.getContent(), 'OK');
  const rows = env.mocks.ss.rows('events');
  assert.equal(rows.length, 1);
  const r = rows[0];
  assert.equal(r[2], 'group');
  assert.equal(r[3], GROUP);
  assert.equal(r[4], 'วิชาการตลาด 1/69');
  assert.equal(r[6], 'อาจารย์สมชาย');
  assert.equal(r[7], 'text');
  assert.equal(r[10], false);
  assert.equal(r[11], 'new');
  assert.match(r[1], /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+07:00$/);
  assert.equal(replies(env).length, 0);
  assert.ok(env.mocks.fetch.calls.every((c) => c.method === 'get'), 'only GETs for a group message');
});

test('duplicate webhookEventId is stored once (cache and sheet lookback)', () => {
  const env = setupEnv();
  const ev = textEvent(groupSrc, 'ข้อความเดียว');
  post(env, [ev, ev]);
  post(env, [ev]);
  assert.equal(env.mocks.ss.rows('events').length, 1);
  // cache cleared: the sheet lookback still catches it
  Object.keys(env.mocks.cache.store).forEach((k) => delete env.mocks.cache.store[k]);
  post(env, [ev]);
  assert.equal(env.mocks.ss.rows('events').length, 1);
});

test('group image is saved to the private images folder (no setSharing)', () => {
  const env = setupEnv();
  seq++;
  post(env, [{
    type: 'message', webhookEventId: 'IMG' + seq, timestamp: Date.now(), replyToken: 'x', source: groupSrc,
    message: { type: 'image', id: 'MSGIMG1', contentProvider: { type: 'line' } }
  }]);
  const r = env.mocks.ss.rows('events')[0];
  assert.equal(r[7], 'image');
  assert.ok(r[9], 'drive_file_id set');
  const file = env.mocks.drive.files[r[9]];
  assert.equal(file.folder, env.mocks.props.store.IMAGES_FOLDER_ID);
  assert.match(file.name, /_MSGIMG1\.png$/);
  assert.equal(env.mocks.drive.sharingCalls.length, 0);
  const dl = env.mocks.fetch.calls.find((c) => c.url.includes('api-data.line.me'));
  assert.equal(dl.url, 'https://api-data.line.me/v2/bot/message/MSGIMG1/content');
  assert.equal(dl.headers.Authorization, 'Bearer ' + TOKEN);
  assert.equal(replies(env).length, 0);
});

test('group file keeps its file name', () => {
  const env = setupEnv();
  post(env, [{
    type: 'message', webhookEventId: 'FILE1', timestamp: Date.now(), source: groupSrc,
    message: { type: 'file', id: 'MF1', fileName: 'โจทย์.pdf', fileSize: 10 }
  }]);
  const r = env.mocks.ss.rows('events')[0];
  assert.equal(r[7], 'file');
  assert.equal(r[8], 'โจทย์.pdf');
  assert.match(env.mocks.drive.files[r[9]].name, /_MF1_โจทย์\.pdf$/);
});

test('owner setup code sets owner_user_id, replies, and is not stored', () => {
  const env = setupEnv();
  const code = env.mocks.props.store.OWNER_SETUP_CODE;
  post(env, [textEvent(ownerSrc, '/owner wrongcode')]);
  assert.equal(Object.fromEntries(env.mocks.ss.rows('config')).owner_user_id, '');
  assert.equal(replies(env).length, 0);

  post(env, [textEvent(ownerSrc, '/owner ' + code)]);
  assert.equal(Object.fromEntries(env.mocks.ss.rows('config')).owner_user_id, OWNER);
  const rep = replies(env);
  assert.equal(rep.length, 1);
  assert.equal(rep[0].payload.messages[0].text, 'ตั้งค่าเจ้าของเรียบร้อย');
  assert.equal(env.mocks.props.store.OWNER_SETUP_CODE, undefined, 'code is one-time');
  const stored = env.mocks.ss.rows('events').map((r) => r[8]).join(' ');
  assert.ok(!stored.includes(code));
});

test('1:1 text from a non-owner is stored without reply', () => {
  const env = setupEnv();
  setOwner(env);
  post(env, [textEvent({ type: 'user', userId: OTHER }, 'สวัสดีครับ')]);
  const r = env.mocks.ss.rows('events')[0];
  assert.equal(r[10], false);
  assert.equal(replies(env).length, 0);
});

test('owner DM gets an instant reply with matches from group history and classroom', () => {
  const env = setupEnv();
  setOwner(env);
  post(env, [textEvent(groupSrc, 'อาจารย์สั่ง รายงานการตลาด ส่งวันศุกร์ที่ 25')]);
  post(env, [textEvent(groupSrc, 'เรื่องอื่นไม่เกี่ยว')]);
  // a historical row imported from Make
  env.mocks.ss.sheets.events.data.push(['make:123', '2025-08-01T10:00:00+07:00', 'group', GROUP, 'กลุ่มเก่า', OTHER,
    'เพื่อน', 'text', 'สอบกลางภาค การตลาด ห้อง 501', '', false, 'done', '', '']);
  env.mocks.ss.sheets.classroom.data.push(['c1:coursework:w1', 'coursework', 'การตลาดเบื้องต้น', 'แผนการตลาด',
    'ทำแผน', '2026-12-25T23:59:00+07:00', 'https://classroom.google.com/x', 'CREATED', '2026-12-01T00:00:00Z',
    '2026-12-20T07:00:00+07:00', 'new']);

  post(env, [textEvent(ownerSrc, 'การตลาด ส่งเมื่อไหร่')]);
  const rows = env.mocks.ss.rows('events');
  const ownerRow = rows[rows.length - 1];
  assert.equal(ownerRow[10], true);
  assert.equal(ownerRow[11], 'new');
  const rep = replies(env);
  assert.equal(rep.length, 1);
  const text = rep[0].payload.messages[0].text;
  assert.match(text, /รายงานการตลาด/);
  assert.match(text, /Classroom: การตลาดเบื้องต้น/);
  assert.ok(text.trim().endsWith('Claude จะตอบละเอียดในรอบถัดไป (07/17 น.)'));
  assert.ok(!text.includes('เรื่องอื่นไม่เกี่ยว'));
  const numbered = text.split('\n').filter((l) => /^\d\) /.test(l));
  assert.ok(numbered.length >= 1 && numbered.length <= 3);
  assert.ok(env.mocks.fetch.calls.some((c) => c.url.endsWith('/chat/loading/start')));
});

test('owner search finds old imported make: rows when retention_days is 0 (keep forever)', () => {
  const env = setupEnv();
  setOwner(env);
  env.mocks.ss.sheets.events.data.push(['make:1', '2024-01-05T09:00:00+07:00', 'group', GROUP, 'กลุ่มปี 2567', OTHER,
    'เพื่อน', 'text', 'นัดติวสถิติ ห้องสมุด ชั้น 3', '', false, 'done', '', '']);
  post(env, [textEvent(ownerSrc, 'ติวสถิติ')]);
  const text = replies(env)[0].payload.messages[0].text;
  assert.match(text, /2024-01-05 · กลุ่มปี 2567/);

  // with a retention window the old row is outside the search range
  const env2 = setupEnv();
  setOwner(env2);
  env2.mocks.ss.sheets.config.data.find((r) => r[0] === 'retention_days')[1] = '120';
  env2.mocks.ss.sheets.events.data.push(['make:1', '2024-01-05T09:00:00+07:00', 'group', GROUP, 'กลุ่มปี 2567', OTHER,
    'เพื่อน', 'text', 'นัดติวสถิติ ห้องสมุด ชั้น 3', '', false, 'done', '', '']);
  post(env2, [textEvent(ownerSrc, 'ติวสถิติ')]);
  assert.match(replies(env2)[0].payload.messages[0].text, /^ไม่พบข้อความ/);
});

test('owner search with no match says so with the same ending', () => {
  const env = setupEnv();
  setOwner(env);
  post(env, [textEvent(ownerSrc, 'ฟิสิกส์ควอนตัม')]);
  const text = replies(env)[0].payload.messages[0].text;
  assert.match(text, /^ไม่พบข้อความ/);
  assert.ok(text.endsWith('Claude จะตอบละเอียดในรอบถัดไป (07/17 น.)'));
});

test('owner postback is recorded in decisions and acknowledged; others ignored', () => {
  const env = setupEnv();
  setOwner(env);
  post(env, [{ type: 'postback', webhookEventId: 'PB1', timestamp: Date.now(), replyToken: 'RTPB', source: ownerSrc,
    postback: { data: 'act=approve&task=line:EV42' } }]);
  post(env, [{ type: 'postback', webhookEventId: 'PB2', timestamp: Date.now(), replyToken: 'RTPB2',
    source: { type: 'user', userId: OTHER }, postback: { data: 'act=decline&task=line:EV42' } }]);
  const d = env.mocks.ss.rows('decisions');
  assert.equal(d.length, 1);
  assert.deepEqual([d[0][0], d[0][1], d[0][2], d[0][4]], ['PB1', 'line:EV42', 'approve', 'new']);
  const rep = replies(env);
  assert.equal(rep.length, 1);
  assert.match(rep[0].payload.messages[0].text, /^รับทราบ: อนุญาตให้ทำ\n/);
});

test('sendOutbox pushes text (split) and approval flex, and updates status', () => {
  const env = setupEnv();
  setOwner(env);
  const long = 'ก'.repeat(10000);
  const ob = env.mocks.ss.sheets.outbox.data;
  ob.push(['out-20261220070000-1', '2026-12-20T07:00:00+07:00', 'text', long, 'pending', '', '']);
  ob.push(['out-20261220070000-2', '2026-12-20T07:00:00+07:00', 'approval',
    JSON.stringify({ task_key: 'classroom:c1:coursework:w1', title: 'แผนการตลาด', summary: 'ทำแผน 5 หน้า', due_at: '2026-12-25T23:59:00+07:00' }),
    'pending', '', '']);
  ob.push(['out-20261220070000-3', '2026-12-20T07:00:00+07:00', 'text', 'old', 'sent', 'x', '']);
  env.ctx.sendOutbox();

  const pushes = env.mocks.fetch.calls.filter((c) => c.url === 'https://api.line.me/v2/bot/message/push');
  assert.equal(pushes.length, 2);
  assert.equal(pushes[0].payload.to, OWNER);
  assert.equal(pushes[0].payload.messages.length, 3);
  assert.ok(pushes[0].payload.messages.every((m) => m.type === 'text' && m.text.length <= 4500));
  assert.match(pushes[0].headers['X-Line-Retry-Key'], /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);

  const flex = pushes[1].payload.messages[0];
  assert.equal(flex.type, 'flex');
  assert.match(flex.altText, /แผนการตลาด/);
  assert.equal(flex.contents.type, 'bubble');
  const buttons = flex.contents.footer.contents;
  assert.deepEqual(buttons.map((b) => b.action.label), ['อนุญาตให้ทำ', 'ไม่ทำ', 'ไว้ทีหลัง']);
  assert.deepEqual(buttons.map((b) => b.action.data), [
    'act=approve&task=classroom:c1:coursework:w1',
    'act=decline&task=classroom:c1:coursework:w1',
    'act=later&task=classroom:c1:coursework:w1']);
  assert.ok(buttons.every((b) => b.action.type === 'postback'));
  const bodyTexts = flex.contents.body.contents.map((c) => c.text).join('|');
  assert.match(bodyTexts, /ทำแผน 5 หน้า/);
  assert.match(bodyTexts, /2026-12-25 23:59/);

  const rows = env.mocks.ss.rows('outbox');
  assert.equal(rows[0][4], 'sent');
  assert.match(rows[0][5], /\+07:00$/);
  assert.equal(rows[1][4], 'sent');
  assert.equal(rows[2][5], 'x', 'already-sent rows untouched');

  // same out_id -> same retry key (deterministic)
  assert.equal(env.ctx.retryKey_('out-1'), env.ctx.retryKey_('out-1'));
  assert.notEqual(env.ctx.retryKey_('out-1'), env.ctx.retryKey_('out-2'));
});

test('sendOutbox records HTTP errors without the token, and waits when owner is unset', () => {
  const env = setupEnv({ router: (c) => (c.url.endsWith('/push')
    ? makeResponse(400, { message: 'bad request Bearer ' + TOKEN }) : router(c)) });
  env.mocks.ss.sheets.outbox.data.push(['out-a', 'x', 'text', 'hi', 'pending', '', '']);
  env.ctx.sendOutbox();
  assert.equal(env.mocks.ss.rows('outbox')[0][4], 'pending', 'no owner yet');
  assert.ok(env.mocks.ss.rows('log').some((r) => r[1] === 'WARN' && /owner_user_id/.test(r[3])));

  setOwner(env);
  env.ctx.sendOutbox();
  const row = env.mocks.ss.rows('outbox')[0];
  assert.equal(row[4], 'error');
  assert.match(row[6], /^HTTP 400/);
  assert.ok(!row[6].includes(TOKEN));
});

test('cleanup keeps all events when retention_days is 0 but prunes old log rows', () => {
  const env = setupEnv();
  const ev = env.mocks.ss.sheets.events.data;
  ev.push(['make:old', '2023-01-01T00:00:00+07:00', 'group', GROUP, 'g', OTHER, 'n', 'image', '[image]', 'file-x', false, 'done', '', '']);
  env.mocks.ss.sheets.log.data.push(['2020-01-01T00:00:00+07:00', 'INFO', 'x', 'old']);
  env.ctx.cleanup();
  assert.equal(env.mocks.ss.rows('events').length, 1);
  assert.ok(!env.mocks.ss.rows('log').some((r) => r[3] === 'old'));
});

test('cleanup with retention_days > 0 deletes old events and trashes their files', () => {
  const env = setupEnv();
  env.mocks.ss.sheets.config.data.find((r) => r[0] === 'retention_days')[1] = '120';
  const folder = env.mocks.drive.DriveApp.getFolderById(env.mocks.props.store.IMAGES_FOLDER_ID);
  const f = folder.createFile({ getName: () => 'a.jpg' });
  const ev = env.mocks.ss.sheets.events.data;
  ev.push(['old1', '2023-01-01T00:00:00+07:00', 'group', GROUP, 'g', OTHER, 'n', 'image', '[image]', f.getId(), false, 'done', '', '']);
  ev.push(['old2', '2023-01-02T00:00:00+07:00', 'group', GROUP, 'g', OTHER, 'n', 'text', 'x', '', false, 'done', '', '']);
  post(env, [textEvent(groupSrc, 'ใหม่')]);
  env.ctx.cleanup();
  const rows = env.mocks.ss.rows('events');
  assert.equal(rows.length, 1);
  assert.equal(rows[0][8], 'ใหม่');
  assert.equal(env.mocks.drive.files[f.getId()].trashed, true);
});

test('appends grow the sheet past its initial size', () => {
  const env = setupEnv();
  env.mocks.ss.sheets.events.maxRows = 2;
  post(env, [textEvent(groupSrc, 'a'), textEvent(groupSrc, 'b'), textEvent(groupSrc, 'c')]);
  assert.equal(env.mocks.ss.rows('events').length, 3);
});

test('showSetupInfo prints the webhook URL and owner code only to Logger', () => {
  const env = setupEnv();
  const before = env.mocks.ss.rows('log').length;
  env.ctx.showSetupInfo();
  assert.equal(env.mocks.ss.rows('log').length, before);
});

test('keywords: Thai filler phrases split the question; "งาน" prefix is cut', () => {
  const env = setupEnv();
  const kw = (q) => JSON.stringify(env.ctx.keywords_(q));
  assert.equal(kw('ขอรายละเอียดทั้งหมดเกี่ยวกับงานอาภากรวันที่ 19 ที่จัดขึ้นที่ผ่านมา'), '["อาภากร","19"]');
  assert.equal(kw('ขอรายละเอียดงานสหกิจ ส่งมาทั้งหมด'), '["สหกิจ"]');
  assert.equal(kw('ขอบคุณ'), '["ขอบคุณ"]');
  assert.equal(kw('รายงานการตลาด'), '["รายงานการตลาด"]');
});

test('owner search ranks the real post first (not links with 19 in them), shows it in full and sends its images', () => {
  const env = setupEnv();
  setOwner(env);
  const post18 = '⚓ ๑๙ ธันวา วันอาภากรรำลึก ประจำปี ๒๕๖๙\nขอเชิญชวนเข้าร่วมงานอาภากร ประจำปี 2569\n'
    + '🙏 พิธีสงฆ์ รับ 1 ชั่วโมง\n⚓ พิธีบวงสรวง รับ 3 ชั่วโมง\n🏀 กองเชียร์ รับ 1 ชั่วโมง';
  const folder = env.mocks.drive.folders[env.mocks.props.store.IMAGES_FOLDER_ID];
  const blob = { getName: () => 'poster.jpg', getContentType: () => 'image/jpeg', setName() { return this; } };
  const posterId = folder.createFile(blob).getId();
  const data = env.mocks.ss.sheets.events.data;
  data.push(['e1', '2026-12-18T09:57:32+07:00', 'group', GROUP, '', OTHER, 'พลอย', 'text', post18, '', false, 'done', '', '']);
  data.push(['e2', '2026-12-18T09:57:32+07:00', 'group', GROUP, '', OTHER, 'พลอย', 'image',
    '[รูป ref=' + posterId + '] โปสเตอร์วันอาภากรรำลึก', posterId, false, 'done', '', '']);
  data.push(['e3', '2026-12-20T10:29:30+07:00', 'group', GROUP, '', OTHER, 'ก', 'text',
    'https://web.facebook.com/reel/1434815065211951', '', false, 'done', '', '']);
  data.push(['e4', '2026-12-20T18:18:21+07:00', 'group', GROUP, '', OTHER, 'ก', 'text',
    'https://web.facebook.com/share/r/19wJqnf5pz/', '', false, 'done', '', '']);

  post(env, [textEvent(ownerSrc, 'ขอรายละเอียดทั้งหมดเกี่ยวกับงานอาภากรวันที่ 19 ที่จัดขึ้นที่ผ่านมา')]);
  const msgs = replies(env)[0].payload.messages;
  const text = msgs[0].text;
  assert.match(text, /^ผลค้นหาเบื้องต้น \(อาภากร 19\):/);
  assert.match(text, /1\) 2026-12-18 · กลุ่ม\n⚓ ๑๙ ธันวา/);
  assert.match(text, /พิธีบวงสรวง รับ 3 ชั่วโมง/);
  assert.ok(!text.includes('facebook'), 'links whose ids contain 19 are not matches');
  assert.ok(!text.includes('ref='));
  assert.match(text, /รูปที่เกี่ยวข้อง 1 รูป/);
  assert.equal(msgs.length, 2);
  assert.equal(msgs[1].type, 'image');
  assert.ok(msgs[1].originalContentUrl.endsWith('/d/' + posterId));
  assert.deepEqual(env.mocks.drive.sharingCalls.map((c) => c.id), [posterId]);
  assert.ok(JSON.parse(env.mocks.props.store.PUBLIC_SHARES)[posterId] > Date.now());
});
