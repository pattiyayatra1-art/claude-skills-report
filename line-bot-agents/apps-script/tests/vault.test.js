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
