'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, makeResponse } = require('./harness');

const GOOD = 'good-channel-token-0123456789abcdef';
const EXEC = 'https://script.google.com/macros/s/DEPLOY123/exec';
const LOCAL = (sw) => `var SETUP_LOCAL = { code: 'c0de', execUrl: '${EXEC}', webhookKey: 'presetkey1234567890', sheetId: 'SHEET123', switchEnabled: ${sw} };`;

function env(opts) {
  opts = opts || {};
  let endpoint = 'https://hook.make.example/old';
  const e = load('line-receiver/Code.gs', {
    extraFiles: ['line-receiver/SetupPage.gs'],
    extraSource: opts.noLocal ? '' : LOCAL(!!opts.switchEnabled),
    props: opts.props || {},
    router: (call) => {
      const auth = call.headers.Authorization || '';
      if (call.url.endsWith('/v2/bot/info')) {
        return auth === 'Bearer ' + GOOD ? makeResponse(200, { displayName: 'บอททดสอบ' }) : makeResponse(401, { message: 'invalid' });
      }
      if (call.url.endsWith('/v2/bot/channel/webhook/endpoint') && call.method === 'get') return makeResponse(200, { endpoint, active: true });
      if (call.url.endsWith('/v2/bot/channel/webhook/endpoint') && call.method === 'put') { endpoint = call.payload.endpoint; return makeResponse(200, '{}'); }
      if (call.url.endsWith('/v2/bot/channel/webhook/test')) return makeResponse(200, { success: false, statusCode: 302, reason: 'redirect' });
      return makeResponse(200, '{}');
    }
  });
  e.endpoint = () => endpoint;
  return e;
}

test('doGet answers Not found without Local.gs or with a wrong code', () => {
  assert.match(env({ noLocal: true }).ctx.doGet({ parameter: { setup: 'c0de' } }).getContent(), /Not found/);
  const e = env();
  assert.match(e.ctx.doGet({ parameter: { setup: 'nope' } }).getContent(), /Not found/);
  assert.match(e.ctx.doGet({ parameter: {} }).getContent(), /Not found/);
  const ok = e.ctx.doGet({ parameter: { setup: 'c0de' } }).getContent();
  assert.match(ok, /LINE Bot Hub/);
  assert.ok(!ok.includes('presetkey'), 'webhook key must not be in the page');
});

test('server functions refuse a wrong code', () => {
  const e = env();
  assert.throws(() => e.ctx.setupStatus('bad'));
  assert.throws(() => e.ctx.setupSaveToken('bad', GOOD));
  assert.throws(() => e.ctx.setupSwitchWebhook('bad'));
});

test('a token LINE rejects is not stored', () => {
  const e = env();
  const r = e.ctx.setupSaveToken('c0de', 'wrong-token-but-long-enough-xx');
  assert.equal(r.ok, false);
  assert.equal(e.mocks.props.store.LINE_CHANNEL_ACCESS_TOKEN, undefined);
});

test('a good token is stored, setup runs, preset key used, nothing secret logged or returned', () => {
  const e = env();
  const r = e.ctx.setupSaveToken('c0de', '  ' + GOOD + '\n');
  assert.equal(r.ok, true);
  assert.equal(r.botName, 'บอททดสอบ');
  const p = e.mocks.props.store;
  assert.equal(p.LINE_CHANNEL_ACCESS_TOKEN, GOOD);
  assert.equal(p.WEBHOOK_KEY, 'presetkey1234567890');
  assert.equal(p.SHEET_ID, 'SHEET123');
  assert.equal(e.mocks.script.triggers.length, 2);
  assert.equal(r.status.tokenSet, true);
  assert.equal(r.status.webhook, 'old');
  const dump = JSON.stringify(e.mocks.ss.rows('log')) + JSON.stringify(r);
  assert.ok(!dump.includes(GOOD), 'token leaked');
  assert.ok(!dump.includes('presetkey'), 'webhook key leaked');
  assert.ok(!dump.includes('hook.make.example'), 'old webhook URL leaked');
  assert.equal(r.status.ownerCode.length, 8);
});

test('webhook switch is refused until enabled', () => {
  const e = env();
  e.ctx.setupSaveToken('c0de', GOOD);
  const r = e.ctx.setupSwitchWebhook('c0de');
  assert.equal(r.ok, false);
  assert.equal(e.endpoint(), 'https://hook.make.example/old');
});

test('enabled switch points LINE at exec?key and reports the 302 test as reached', () => {
  const e = env({ switchEnabled: true });
  e.ctx.setupSaveToken('c0de', GOOD);
  const r = e.ctx.setupSwitchWebhook('c0de');
  assert.equal(r.ok, true);
  assert.equal(r.reached, true);
  assert.equal(e.endpoint(), EXEC + '?key=presetkey1234567890');
  assert.equal(r.status.webhook, 'new');
  const puts = e.mocks.fetch.calls.filter((c) => c.method === 'put');
  assert.equal(puts.length, 1);
});
