'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');

const KEY = 'k'.repeat(40);
const STATE = JSON.stringify({ cookies: [{ name: 'SECRETCOOKIE', value: 'v4lu3-zzz' }], origins: [] });

function env(opts) {
  opts = opts || {};
  const e = load('line-receiver/Code.gs', {
    extraFiles: ['line-receiver/SetupPage.gs', 'line-receiver/Vault.gs'],
    extraSource: opts.noLocal ? '' : `var VAULT_LOCAL = { key: '${opts.key || KEY}' };`,
    props: { LINE_CHANNEL_ACCESS_TOKEN: 'tok-0123456789abcdef' }
  });
  e.ctx.setup();
  const file = {
    content: STATE,
    getId() { return 'STATEFILE'; },
    getBlob() { return { getDataAsString: () => file.content }; },
    setContent(t) { file.content = t; return file; }
  };
  e.mocks.drive.files.STATEFILE = file;
  if (!opts.noFileId) e.ctx.setConfig_('teams_state_file_id', 'STATEFILE');
  e.file = file;
  e.logText = () => JSON.stringify(e.mocks.ss.sheets.log ? e.mocks.ss.sheets.log.data : []) + JSON.stringify(e.mocks.logs || []);
  return e;
}

const get = (e, key) => e.ctx.doGet({ parameter: key === undefined ? { vault: KEY } : { vault: key } }).getContent();
const post = (e, body, key) => e.ctx.doPost({
  parameter: { vault: key === undefined ? KEY : key },
  postData: { contents: body }
}).getContent();

test('vault: wrong, empty or missing key answers Not found and changes nothing', () => {
  const e = env();
  assert.equal(get(e, 'wrong'), 'Not found');
  assert.equal(get(e, ''), 'Not found');
  assert.equal(get(e, KEY + 'x'), 'Not found');
  assert.equal(post(e, STATE.replace('v4lu3', 'evil1'), 'wrong'), 'Not found');
  assert.equal(e.file.content, STATE);
});

test('vault: off without LocalVault.gs or with a short key', () => {
  assert.equal(get(env({ noLocal: true }), KEY), 'Not found');
  const short = env({ key: 'short' });
  assert.equal(get(short, 'short'), 'Not found');
  assert.equal(post(short, STATE, 'short'), 'Not found');
});

test('vault: GET with the right key returns the file content', () => {
  assert.equal(get(env()), STATE);
});

test('vault: no file id configured gives no_state', () => {
  const e = env({ noFileId: true });
  assert.equal(get(e), '{"error":"no_state"}');
  assert.equal(post(e, STATE), '{"error":"no_state"}');
});

test('vault: POST rejects invalid bodies and keeps the old file', () => {
  const e = env();
  assert.equal(post(e, 'not json'), '{"error":"invalid"}');
  assert.equal(post(e, '{"origins":[]}'), '{"error":"invalid"}');
  assert.equal(post(e, 'null'), '{"error":"invalid"}');
  assert.equal(post(e, JSON.stringify({ cookies: [], pad: 'x'.repeat(2 * 1024 * 1024) })), '{"error":"invalid"}');
  assert.equal(e.file.content, STATE);
});

test('vault: POST with valid state replaces the file and logs only the size', () => {
  const e = env();
  const fresh = JSON.stringify({ cookies: [{ name: 'SECRETCOOKIE', value: 'n3w-v4lu3' }], origins: [] });
  assert.equal(post(e, fresh), '{"ok":true}');
  assert.equal(e.file.content, fresh);
  const logs = e.logText();
  assert.match(logs, /Teams session updated \(\d+ bytes\)/);
  assert.ok(!logs.includes('SECRETCOOKIE') && !logs.includes('n3w-v4lu3'), 'cookie content must not be logged');
});

test('vault: a Drive error is reported without content', () => {
  const e = env();
  e.file.getBlob = () => { throw new Error('boom'); };
  assert.equal(get(e), '{"error":"read_failed"}');
  assert.ok(!e.logText().includes('v4lu3'));
});

test('vault: LINE webhook path is unaffected', () => {
  const e = env();
  const key = e.mocks.props.store.WEBHOOK_KEY;
  const out = e.ctx.doPost({ parameter: { key }, postData: { contents: JSON.stringify({ destination: 'x', events: [] }) } });
  assert.notEqual(out.getContent(), 'Not found');
  assert.equal(e.file.content, STATE);
});

test('vault search: keyword hits, nearby images in the same chat, classroom rows; owner DMs left out', () => {
  const e = env();
  const ev = e.mocks.ss.sheets.events.data;
  const row = (id, at, chat, name, type, text, fid, dm) =>
    ev.push([id, at, 'group', chat, name, 'U1', 'อาจารย์', type, text, fid || '', dm ? 'TRUE' : 'FALSE', 'done', '', '']);
  row('e1', '2026-06-01T10:00:00+07:00', 'C1', 'กลุ่ม A', 'text', 'ส่งเอกสารสหกิจศึกษา ภายในวันศุกร์');
  row('e2', '2026-06-01T10:05:00+07:00', 'C1', 'กลุ่ม A', 'image', '[image]', 'IMG1');
  row('e3', '2026-06-01T13:00:00+07:00', 'C1', 'กลุ่ม A', 'image', '[image]', 'IMG_FAR');
  row('e4', '2026-06-01T10:05:00+07:00', 'C2', 'อื่น', 'image', '[image]', 'IMG_OTHER_CHAT');
  row('e5', '2026-06-02T09:00:00+07:00', 'C3', 'เพื่อน', 'text', 'ไปกินข้าว');
  row('e6', '2026-06-03T09:00:00+07:00', '', '', 'text', 'ขอรายละเอียดสหกิจ', '', true);
  row('e7', '2026-06-04T09:00:00+07:00', 'C9', 'สหกิจ 67', 'image', '[image]', 'IMG_COOP_GROUP');
  e.mocks.ss.sheets.classroom.data.push(['k1', 'coursework', 'สหกิจศึกษา', 'รายงานสหกิจ', 'เขียนรายงาน', '2026-07-01T23:59:00+07:00', 'https://c/x', 'CREATED', '', '', 'new']);
  const out = JSON.parse(e.ctx.doGet({ parameter: { vault: KEY, search: '1', q: 'สหกิจ|ฝึกงาน' } }).getContent());
  // newest first; a group named after the topic counts as a hit for every message in it
  assert.deepEqual(out.hits.map((h) => h.file_id || h.text), ['IMG_COOP_GROUP', 'ส่งเอกสารสหกิจศึกษา ภายในวันศุกร์']);
  assert.ok(out.hits[1].row >= 2 && out.hits[1].score >= 1);
  assert.deepEqual(out.nearby.map((n) => n.file_id), ['IMG1']);
  assert.equal(out.classroom.length, 1);
  assert.equal(out.truncated, false);
});

test('vault search: wrong key, no keywords, window option', () => {
  const e = env();
  assert.equal(e.ctx.doGet({ parameter: { vault: 'bad', search: '1', q: 'x' } }).getContent(), 'Not found');
  assert.equal(e.ctx.doGet({ parameter: { vault: KEY, search: '1', q: '|a|' } }).getContent(), '{"error":"no_keywords"}');
  const ev = e.mocks.ss.sheets.events.data;
  ev.push(['e1', '2026-06-01T10:00:00+07:00', 'group', 'C1', 'g', 'U1', 's', 'text', 'สอบปลายภาค', '', 'FALSE', 'done', '', '']);
  ev.push(['e2', '2026-06-01T12:00:00+07:00', 'group', 'C1', 'g', 'U1', 's', 'image', '[image]', 'IMG2', 'FALSE', 'done', '', '']);
  const near = (m) => JSON.parse(e.ctx.doGet({ parameter: { vault: KEY, search: '1', q: 'สอบ', minutes: m } }).getContent()).nearby.length;
  assert.equal(near('30'), 0);
  assert.equal(near('180'), 1);
});
