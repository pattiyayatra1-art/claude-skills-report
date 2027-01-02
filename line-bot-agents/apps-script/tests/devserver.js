'use strict';
/**
 * The receiver on this machine, with in-memory mocks of Google and LINE, for trying my-agent end to end:
 *   node tests/devserver.js [port]
 * POST /exec answers with a redirect, as Apps Script does. GET /exec?room=… serves the real page, with
 * google.script.run replaced by fetch. POST /line {text|data} acts as the owner in LINE and returns the reply;
 * GET /line returns what was pushed. Only for tests: no real account is touched.
 */
const http = require('node:http');
const crypto = require('node:crypto');
const { load, makeResponse } = require('./harness');

const port = Number(process.argv[2] || 8787);
const url = `http://127.0.0.1:${port}/exec`;
const KEY = process.env.DEV_HUB_KEY || crypto.randomBytes(32).toString('hex');
const OWNER = 'Uowner000000000000000000000000000';

const e = load('line-receiver/Code.gs', {
  props: { LINE_CHANNEL_ACCESS_TOKEN: 'dev-token-abcdefghijklmnop', AGENT_URL: url, AGENT_FIRE_TOKEN: 'sk-ant-oat01-dev', AGENT_ROUTINE_ID: 'trig_dev' },
  extraSource: `var AGENT_LOCAL = { key: '${KEY}' };`,
  router: () => makeResponse(200, '{}')
});
e.ctx.setup();
e.ctx.setConfig_('owner_user_id', OWNER);
const calls = (end) => e.mocks.fetch.calls.filter((c) => c.url.endsWith(end)).map((c) => c.payload.messages);
const SHIM = '<script>var google={script:{get run(){var ok=function(){},bad=function(){};return{withSuccessHandler:function(f){ok=f;return this;},' +
  'withFailureHandler:function(f){bad=f;return this;},agentRoom:function(a,b,c){fetch("/run",{method:"POST",body:JSON.stringify([a,b,c])})' +
  '.then(function(r){return r.json();}).then(function(x){ok(x);},function(x){bad(x);});}};}}};</script>';
const echoes = {};
let seq = 0;

http.createServer((req, res) => {
  let body = '';
  req.on('data', (d) => { body += d; });
  req.on('end', () => {
    const u = new URL(req.url, url);
    const parameter = Object.fromEntries(u.searchParams);
    const json = (v) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(v)); };
    try {
      if (u.pathname === '/exec' && req.method === 'POST') {
        const id = crypto.randomUUID();
        echoes[id] = e.ctx.doPost({ parameter, postData: { contents: body } }).content;
        res.writeHead(302, { Location: '/echo?id=' + id });
        return res.end();
      }
      if (u.pathname === '/echo') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(echoes[parameter.id]); }
      if (u.pathname === '/exec') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(e.ctx.doGet({ parameter }).getContent().replace('<head>', '<head><meta name="viewport" content="width=device-width, initial-scale=1">' + SHIM));
      }
      if (u.pathname === '/run') return json(e.ctx.agentRoom(...JSON.parse(body)));
      if (u.pathname === '/line' && req.method === 'POST') {
        const b = JSON.parse(body);
        const ev = { webhookEventId: 'DEV' + (++seq), timestamp: Date.now(), replyToken: 'r', source: { type: 'user', userId: OWNER } };
        Object.assign(ev, b.data ? { type: 'postback', postback: { data: b.data } } : { type: 'message', message: { type: 'text', id: 'm', text: b.text } });
        const n = calls('/message/reply').length;
        e.ctx.doPost({ parameter: { key: e.mocks.props.store.WEBHOOK_KEY }, postData: { contents: JSON.stringify({ events: [ev] }) } });
        return json(calls('/message/reply').slice(n)[0] || null);
      }
      if (u.pathname === '/line') { e.ctx.sendOutbox(); return json(calls('/message/push')); }
    } catch (err) {
      res.writeHead(500);
      return res.end(String(err.stack));
    }
    res.writeHead(404);
    res.end();
  });
}).listen(port, '127.0.0.1', () => console.log(`url=${url}\nkey=${KEY}`));
