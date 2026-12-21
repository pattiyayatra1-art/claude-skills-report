'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, makeResponse } = require('./harness');

const OWNER = 'Uowner000000000000000000000000000';
const OTHER = 'Uother000000000000000000000000000';
const GROUP = 'Cgroup000000000000000000000000000';
const TOKEN = 'test-channel-token-abcdefghijklmnop';
const QA_TOKEN = 'sk-ant-oat01-' + 'q'.repeat(60);
const ROUTINE = 'trig_TESTROUTINE';

function env(opts) {
  opts = opts || {};
  let fireCode = opts.fireCode || 200;
  const e = load('line-receiver/Code.gs', {
    props: Object.assign({ LINE_CHANNEL_ACCESS_TOKEN: TOKEN },
      opts.qa ? { QA_FIRE_TOKEN: QA_TOKEN, QA_ROUTINE_ID: ROUTINE } : {}),
    extraSource: opts.local ? `var SETUP_LOCAL = { code: 'c0de', execUrl: 'https://x/exec', qaRoutineId: '${ROUTINE}' };` : '',
    router: (call) => {
      if (call.url.includes('api.anthropic.com')) return makeResponse(fireCode, { type: 'routine_fire' });
      if (call.url.includes('/v2/bot/profile/')) return makeResponse(200, { displayName: 'Someone' });
      return makeResponse(200, '{}');
    }
  });
  e.ctx.setup();
  e.mocks.ss.sheets.config.data.find((r) => r[0] === 'owner_user_id')[1] = OWNER;
  e.setFire = (c) => { fireCode = c; };
  e.fires = () => e.mocks.fetch.calls.filter((c) => c.url.includes('api.anthropic.com'));
  e.replies = () => e.mocks.fetch.calls.filter((c) => c.url.endsWith('/message/reply'));
  e.pushes = () => e.mocks.fetch.calls.filter((c) => c.url.endsWith('/message/push'));
  e.logText = () => JSON.stringify(e.mocks.ss.sheets.log.data);
  return e;
}

let seq = 0;
function dm(e, text, userId) {
  seq++;
  const ev = { type: 'message', webhookEventId: 'QA' + seq, timestamp: Date.now(), replyToken: 'RT' + seq,
    source: { type: 'user', userId: userId || OWNER }, message: { type: 'text', id: 'M' + seq, text } };
  e.ctx.doPost({ parameter: { key: e.mocks.props.store.WEBHOOK_KEY }, postData: { contents: JSON.stringify({ events: [ev] }) } });
}
function groupMsg(e, text) {
  seq++;
  const ev = { type: 'message', webhookEventId: 'QG' + seq, timestamp: Date.now(), replyToken: 'RG' + seq,
    source: { type: 'group', groupId: GROUP, userId: OTHER }, message: { type: 'text', id: 'G' + seq, text } };
  e.ctx.doPost({ parameter: { key: e.mocks.props.store.WEBHOOK_KEY }, postData: { contents: JSON.stringify({ events: [ev] }) } });
}
const lastReply = (e) => { const r = e.replies(); return r[r.length - 1].payload.messages[0].text; };

test('qa off: owner question gets the instant answer with the 07/17 note and no Claude call', () => {
  const e = env();
  dm(e, 'งานสหกิจส่งเมื่อไร');
  assert.equal(e.fires().length, 0);
  assert.ok(lastReply(e).endsWith('(07/17 น.)'));
});

test('qa on: owner question fires the task once with the right headers, no question text sent', () => {
  const e = env({ qa: true });
  dm(e, 'ขอรายละเอียดงานสหกิจ');
  const f = e.fires();
  assert.equal(f.length, 1);
  assert.equal(f[0].url, `https://api.anthropic.com/v1/claude_code/routines/${ROUTINE}/fire`);
  assert.equal(f[0].method, 'post');
  assert.equal(f[0].headers.Authorization, 'Bearer ' + QA_TOKEN);
  assert.ok(f[0].headers['anthropic-version']);
  assert.equal(f[0].headers['anthropic-beta'], 'experimental-cc-routine-2026-04-01');
  assert.ok(!JSON.stringify(f[0].payload).includes('สหกิจ'), 'question text stays in the Sheet');
  assert.match(lastReply(e), /Claude กำลังค้นรายละเอียด/);
  assert.ok(!e.logText().includes(QA_TOKEN), 'token never logged');
});

test('qa on: a second question within the window does not fire again but says Claude is on it', () => {
  const e = env({ qa: true });
  dm(e, 'งานสหกิจ');
  dm(e, 'รูปที่อาจารย์ส่ง');
  assert.equal(e.fires().length, 1);
  assert.match(lastReply(e), /Claude กำลังค้นรายละเอียด/);
});

test('qa on: a failed fire is logged without the token and retried on the next question', () => {
  const e = env({ qa: true, fireCode: 401 });
  dm(e, 'งานสหกิจ');
  assert.match(lastReply(e), /เรียก Claude ไม่สำเร็จ/);
  assert.match(e.logText(), /fire failed: HTTP 401/);
  assert.ok(!e.logText().includes(QA_TOKEN));
  e.setFire(200);
  dm(e, 'งานสหกิจ อีกครั้ง');
  assert.equal(e.fires().length, 2);
  assert.match(lastReply(e), /Claude กำลังค้นรายละเอียด/);
});

test('qa on: group messages and other users never fire Claude', () => {
  const e = env({ qa: true });
  groupMsg(e, 'งานสหกิจ ส่งวันศุกร์');
  dm(e, 'สวัสดี', OTHER);
  assert.equal(e.fires().length, 0);
});

function addImage(e, name, type) {
  const folder = e.mocks.drive.folders[e.mocks.props.store.IMAGES_FOLDER_ID];
  const blob = { getName: () => name, getContentType: () => type, setName() { return this; } };
  const id = folder.createFile(blob).getId();
  e.mocks.ss.sheets.events.data.push(['EVI' + id, '2026-06-01T10:00:00+07:00', 'group', GROUP, 'สหกิจ', OTHER, 'x',
    'image', '[image]', id, 'FALSE', 'done', '', '']);
  return id;
}

test('images outbox: shares known JPEG/PNG files, pushes image messages in batches of 5, skips others', () => {
  const e = env();
  const ids = [];
  for (let i = 0; i < 6; i++) ids.push(addImage(e, 'p' + i + '.jpg', i === 5 ? 'image/png' : 'image/jpeg'));
  const pdf = addImage(e, 'doc.pdf', 'application/pdf');
  e.mocks.ss.sheets.outbox.data.push(['out-img', 'x', 'images',
    JSON.stringify({ file_ids: ids.concat([pdf, 'NOT_A_SAVED_FILE']) }), 'pending', '', '']);
  e.ctx.sendOutbox();
  const p = e.pushes();
  assert.equal(p.length, 2);
  assert.equal(p[0].payload.messages.length, 5);
  assert.equal(p[1].payload.messages.length, 1);
  const m = p[0].payload.messages[0];
  assert.equal(m.type, 'image');
  assert.equal(m.originalContentUrl, 'https://lh3.googleusercontent.com/d/' + ids[0]);
  assert.ok(m.previewImageUrl.startsWith(m.originalContentUrl));
  assert.notEqual(p[0].headers['X-Line-Retry-Key'], p[1].headers['X-Line-Retry-Key']);
  const shared = e.mocks.drive.sharingCalls.map((c) => c.id);
  assert.deepEqual(shared.sort(), ids.slice().sort());
  assert.ok(e.mocks.drive.sharingCalls.every((c) => c.access === 'ANYONE_WITH_LINK' && c.perm === 'VIEW'));
  const shares = JSON.parse(e.mocks.props.store.PUBLIC_SHARES);
  const days = (shares[ids[0]] - Date.now()) / 86400000;
  assert.ok(days > 6.9 && days <= 7, 'shared for 7 days by default');
  const row = e.mocks.ss.rows('outbox')[0];
  assert.equal(row[4], 'sent');
  assert.match(row[6], /2 file\(s\) skipped/);
});

test('images outbox: nothing sendable is an error and shares nothing', () => {
  const e = env();
  e.mocks.ss.sheets.outbox.data.push(['out-bad', 'x', 'images', JSON.stringify({ file_ids: ['NOPE'] }), 'pending', '', '']);
  e.ctx.sendOutbox();
  assert.equal(e.pushes().length, 0);
  assert.equal(e.mocks.ss.rows('outbox')[0][4], 'error');
  assert.equal(e.mocks.drive.sharingCalls.length, 0);
});

test('cleanup makes expired shared images private again and keeps the others', () => {
  const e = env();
  const oldId = addImage(e, 'old.jpg', 'image/jpeg');
  const newId = addImage(e, 'new.jpg', 'image/jpeg');
  e.mocks.props.store.PUBLIC_SHARES = JSON.stringify({ [oldId]: Date.now() - 1000, [newId]: Date.now() + 86400000 });
  e.ctx.cleanup();
  const calls = e.mocks.drive.sharingCalls;
  assert.deepEqual(calls.map((c) => [c.id, c.access]), [[oldId, 'PRIVATE']]);
  assert.deepEqual(Object.keys(JSON.parse(e.mocks.props.store.PUBLIC_SHARES)), [newId]);
  assert.match(e.logText(), /images_made_private=1/);
});

test('setup page: Claude token box validates the format, stores it, never shows it, and test-fires', () => {
  const e = env({ local: true });
  assert.equal(e.ctx.setupStatus('c0de').qaAvailable, true);
  assert.equal(e.ctx.setupStatus('c0de').qaSet, false);
  assert.equal(e.ctx.setupSaveQaToken('c0de', 'not-a-token').ok, false);
  assert.throws(() => e.ctx.setupSaveQaToken('wrong', QA_TOKEN));
  const r = e.ctx.setupSaveQaToken('c0de', '  ' + QA_TOKEN + '\n');
  assert.equal(r.ok, true);
  assert.equal(e.mocks.props.store.QA_FIRE_TOKEN, QA_TOKEN);
  assert.equal(e.mocks.props.store.QA_ROUTINE_ID, ROUTINE);
  assert.ok(!JSON.stringify(r).includes(QA_TOKEN), 'status never returns the token');
  assert.equal(e.ctx.setupTestQa('c0de').ok, true);
  assert.equal(e.fires().length, 1);
  e.setFire(401);
  assert.match(e.ctx.setupTestQa('c0de').message, /401/);
  assert.ok(!e.logText().includes(QA_TOKEN));
  assert.match(e.ctx.doGet({ parameter: { setup: 'c0de' } }).getContent(), /Claude ตอบทันที/);
});
