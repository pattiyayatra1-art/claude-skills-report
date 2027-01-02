'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, makeResponse } = require('./harness');

const OWNER = 'Uowner000000000000000000000000000';
const OTHER = 'Uother000000000000000000000000000';
const TOKEN = 'test-channel-token-abcdefghijklmnop';
const DOC_TOKEN = 'sk-ant-oat01-' + 'd'.repeat(60);
const QA_TOKEN = 'sk-ant-oat01-' + 'q'.repeat(60);
const DOC_ROUTINE = 'trig_TESTDOC';
const QA_ROUTINE = 'trig_TESTQA';

function env(opts) {
  opts = opts || {};
  let fireCode = opts.fireCode || 200;
  const props = { LINE_CHANNEL_ACCESS_TOKEN: TOKEN };
  if (opts.doc) Object.assign(props, { DOC_FIRE_TOKEN: DOC_TOKEN, DOC_ROUTINE_ID: DOC_ROUTINE });
  if (opts.qa) Object.assign(props, { QA_FIRE_TOKEN: QA_TOKEN, QA_ROUTINE_ID: QA_ROUTINE });
  const e = load('line-receiver/Code.gs', {
    props,
    extraSource: opts.local ? `var SETUP_LOCAL = { code: 'c0de', execUrl: 'https://x/exec', qaRoutineId: '${QA_ROUTINE}', docRoutineId: '${DOC_ROUTINE}' };` : '',
    router: (call) => {
      if (call.url.includes('api.anthropic.com')) return makeResponse(fireCode, { type: 'routine_fire' });
      return makeResponse(200, '{}');
    }
  });
  e.ctx.setup();
  e.mocks.ss.sheets.config.data.find((r) => r[0] === 'owner_user_id')[1] = OWNER;
  e.setFire = (c) => { fireCode = c; };
  e.fires = () => e.mocks.fetch.calls.filter((c) => c.url.includes('api.anthropic.com'));
  e.replies = () => e.mocks.fetch.calls.filter((c) => c.url.endsWith('/message/reply'));
  e.logText = () => JSON.stringify(e.mocks.ss.sheets.log.data);
  return e;
}

let seq = 0;
function postback(e, act, userId) {
  seq++;
  const ev = { type: 'postback', webhookEventId: 'DPB' + seq, timestamp: Date.now(), replyToken: 'RT' + seq,
    source: { type: 'user', userId: userId || OWNER }, postback: { data: 'act=' + act + '&task=teams:h' + seq } };
  e.ctx.doPost({ parameter: { key: e.mocks.props.store.WEBHOOK_KEY }, postData: { contents: JSON.stringify({ events: [ev] }) } });
}
const lastReply = (e) => { const r = e.replies(); return r[r.length - 1].payload.messages[0].text; };
const decisions = (e) => e.mocks.ss.sheets.decisions.data.slice(1);

test('doc off: approve is recorded and the reply says it waits for the 07/17 run', () => {
  const e = env();
  postback(e, 'approve');
  assert.equal(e.fires().length, 0);
  assert.equal(decisions(e).length, 1);
  assert.match(lastReply(e), /รอบถัดไป \(07\/17 น\.\)/);
});

test('doc on: approve fires the document task once with its own token, no task data sent', () => {
  const e = env({ doc: true, qa: true });
  postback(e, 'approve');
  const f = e.fires();
  assert.equal(f.length, 1);
  assert.ok(f[0].url.includes('/routines/' + DOC_ROUTINE + '/fire'));
  assert.equal(f[0].headers.Authorization, 'Bearer ' + DOC_TOKEN);
  assert.equal(f[0].headers['anthropic-beta'], 'experimental-cc-routine-2026-04-01');
  assert.deepEqual(f[0].payload, { text: 'owner_approved' });
  assert.ok(!JSON.stringify(f[0].payload).includes('teams:'), 'no task key in the fire');
  assert.match(lastReply(e), /Claude เริ่มทำแล้ว/);
  assert.match(lastReply(e), /ยังไม่มีสกิล/);
  assert.equal(decisions(e).length, 1, 'decision is written before the fire');
  assert.ok(!e.logText().includes(DOC_TOKEN));
});

test('doc on: approvals within the coalesce window fire once; decline and later never fire', () => {
  const e = env({ doc: true });
  postback(e, 'approve');
  postback(e, 'approve');
  postback(e, 'decline');
  postback(e, 'later');
  assert.equal(e.fires().length, 1);
  assert.equal(decisions(e).length, 4);
  assert.equal(lastReply(e), 'รับทราบ: ไว้ทีหลัง');
});

test('doc on: a failed fire is logged without the token and the reply falls back to the run', () => {
  const e = env({ doc: true, fireCode: 401 });
  postback(e, 'approve');
  assert.match(lastReply(e), /ไม่สำเร็จ/);
  assert.match(e.logText(), /fire failed: HTTP 401/);
  assert.ok(!e.logText().includes(DOC_TOKEN));
  e.setFire(200);
  postback(e, 'approve');
  assert.equal(e.fires().length, 2, 'a failed fire does not block the next approval');
});

test('postbacks from others never fire', () => {
  const e = env({ doc: true });
  postback(e, 'approve', OTHER);
  assert.equal(e.fires().length, 0);
  assert.equal(decisions(e).length, 0);
});

test('setup page: document token box validates, stores, never shows the token, and test-fires', () => {
  const e = env({ local: true });
  const st = e.ctx.setupStatus('c0de');
  assert.equal(st.docAvailable, true);
  assert.equal(st.docSet, false);
  assert.equal(e.ctx.setupSaveDocToken('c0de', 'nope').ok, false);
  assert.throws(() => e.ctx.setupSaveDocToken('wrong', DOC_TOKEN));
  const r = e.ctx.setupSaveDocToken('c0de', ' ' + DOC_TOKEN + '\n');
  assert.equal(r.ok, true);
  assert.equal(e.mocks.props.store.DOC_FIRE_TOKEN, DOC_TOKEN);
  assert.equal(e.mocks.props.store.DOC_ROUTINE_ID, DOC_ROUTINE);
  assert.ok(!JSON.stringify(r).includes(DOC_TOKEN));
  assert.equal(e.ctx.setupTestDoc('c0de').ok, true);
  assert.deepEqual(e.fires()[0].payload, { text: 'setup_test' });
  e.setFire(404);
  assert.match(e.ctx.setupTestDoc('c0de').message, /404/);
  assert.match(e.ctx.doGet({ parameter: { setup: 'c0de' } }).getContent(), /ร่างเอกสารทันทีหลังกดอนุญาต/);
  assert.ok(!e.logText().includes(DOC_TOKEN));
});
