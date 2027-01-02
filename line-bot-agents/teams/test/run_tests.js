#!/usr/bin/env node
'use strict';
// Offline tests for teams_fetch.js / teams_login.js against local HTML fixtures.
// Run: node line-bot-agents/teams/test/run_tests.js
// Two local servers on different ports stand in for the Assignments app and the Microsoft login host.

const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { spawn } = require('child_process');
const { parseDue } = require('../common');

const FIX = path.join(__dirname, 'fixtures');
const TEAMS = path.join(__dirname, '..');
const NOW = '2026-12-20T10:00:00+07:00'; // a Sunday
const TEST_PW = 'correct-horse'; // dummy password understood only by the fixture

let turnInHits = 0;
let appPort; let loginPort;

function cookies(req) {
  return Object.fromEntries((req.headers.cookie || '').split(/;\s*/).filter(Boolean).map((c) => c.split('=')));
}
function sendFile(res, name) {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'set-cookie': 'refreshed=1; Path=/' });
  res.end(fs.readFileSync(path.join(FIX, name)));
}

const app = http.createServer((req, res) => {
  const u = new URL(req.url, `http://127.0.0.1:${appPort}`);
  if (u.pathname.startsWith('/turned-in')) { turnInHits++; res.end('BAD'); return; }
  if (u.pathname === '/login-complete') {
    res.writeHead(302, { 'set-cookie': 'sess=valid; Path=/; Max-Age=86400', location: '/assignments' });
    res.end(); return;
  }
  // Like the real Assignments app: a signed-out visit gets a blank page, not a redirect to login.
  if (u.pathname === '/blank-app') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<html><body></body></html>'); return; }
  const authed = cookies(req).sess === 'valid';
  if (!authed) {
    res.writeHead(302, { location: `http://localhost:${loginPort}/login.html?back=${encodeURIComponent(`http://127.0.0.1:${appPort}`)}` });
    res.end(); return;
  }
  if (u.pathname === '/assignments') return sendFile(res, 'assignments_list.html');
  if (u.pathname === '/cards') return sendFile(res, 'assignments_cards.html');
  if (u.pathname === '/fluent') return sendFile(res, 'assignments_fluent.html');
  if (u.pathname === '/empty') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<p>No upcoming assignments</p>'); return; }
  if (u.pathname === '/broken') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<div>Something went wrong</div>'); return; }
  res.writeHead(404); res.end();
});
const login = http.createServer((req, res) => {
  if (req.url.startsWith('/login.html')) return sendFile(res, 'login.html');
  res.writeHead(404); res.end();
});

function run(script, args, env = {}) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [path.join(TEAMS, script), ...args], { env: Object.assign({}, process.env, env) });
    let out = ''; let err = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => resolve({ code, out, err }));
  });
}

function stateWithSession(file) {
  fs.writeFileSync(file, JSON.stringify({
    cookies: [{ name: 'sess', value: 'valid', domain: '127.0.0.1', path: '/', expires: -1, httpOnly: false, secure: false, sameSite: 'Lax' }],
    origins: [],
  }));
}

const results = [];
async function test(name, fn) {
  try { await fn(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, e.message]); }
}

async function main() {
  await new Promise((r) => app.listen(0, '127.0.0.1', r));
  await new Promise((r) => login.listen(0, '127.0.0.1', r));
  appPort = app.address().port; loginPort = login.address().port;
  const base = `http://127.0.0.1:${appPort}`;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'teams-test-'));

  await test('parseDue unit cases', async () => {
    const now = new Date(NOW);
    const cases = [
      ['Due tomorrow at 11:59 PM', '2026-12-21T23:59:00+07:00'],
      ['Due today at 5:00 PM', '2026-12-20T17:00:00+07:00'],
      ['Due Monday, December 28, 2026 9:00 AM', '2026-12-28T09:00:00+07:00'],
      ['Due Dec 31, 2026', '2026-12-31T23:59:00+07:00'],
      ['Due Jan 5', '2027-01-05T23:59:00+07:00'],
      ['กำหนดส่ง 25 ธ.ค. 2569 23:59', '2026-12-25T23:59:00+07:00'],
      ['Due 22/12/2026 23:59', '2026-12-22T23:59:00+07:00'],
      ['Due 22.12.2026', '2026-12-22T23:59:00+07:00'],
      ['Due 12/01/2027', null],
      ['Due Friday at 8:00 AM', '2026-12-25T08:00:00+07:00'],
      ['No due date', null],
      ['', null],
    ];
    for (const [txt, want] of cases) assert.strictEqual(parseDue(txt, now), want, `parseDue("${txt}")`);
  });

  await test('fetch: list page with tabs + late item → ok, statuses, ISO dates, state refreshed', async () => {
    const state = path.join(tmp, 's1.json'); const out = path.join(tmp, 'o1.json');
    stateWithSession(state);
    const r = await run('teams_fetch.js', ['--state', state, '--out', out, '--url', `${base}/assignments`, '--now', NOW, '--timeout', '60000']);
    assert.strictEqual(r.code, 0, `exit ${r.code} ${r.out} ${r.err}`);
    const j = JSON.parse(fs.readFileSync(out, 'utf8'));
    assert.strictEqual(j.status, 'ok');
    const by = Object.fromEntries(j.items.map((i) => [i.title, i]));
    assert.deepStrictEqual(Object.keys(by).sort(), ['Homework 1', 'Homework 2', "Lab Report 3: Ohm's Law", 'Project Proposal Draft', 'Quiz 4 Corrections', 'Weekly Reflection Week 12'].sort());
    const lab = by["Lab Report 3: Ohm's Law"];
    assert.strictEqual(lab.class_name, 'PCE01 Circuits');
    assert.strictEqual(lab.due_at, '2026-12-21T23:59:00+07:00');
    assert.strictEqual(lab.status, 'Not turned in');
    assert.strictEqual(lab.task_key, 'teams:7f3c2a10-1111-2222-3333-444455556666');
    assert.ok(lab.url.endsWith('/assignments/7f3c2a10-1111-2222-3333-444455556666'));
    assert.strictEqual(by['Weekly Reflection Week 12'].due_at, '2026-12-28T09:00:00+07:00');
    assert.strictEqual(by['Project Proposal Draft'].due_time_assumed, true);
    assert.strictEqual(by['Quiz 4 Corrections'].status, 'Missing');
    assert.strictEqual(by['Quiz 4 Corrections'].due_at, '2026-12-19T17:00:00+07:00');
    assert.strictEqual(by['Homework 2'].status, 'Turned in');
    assert.strictEqual(by['Homework 1'].status, 'Returned');
    const saved = JSON.parse(fs.readFileSync(state, 'utf8'));
    assert.ok(saved.cookies.some((c) => c.name === 'refreshed'), 'storage state was not refreshed');
  });

  await test('fetch: variant anchor/Thai cards → ok, ambiguous date stays null', async () => {
    const state = path.join(tmp, 's2.json'); const out = path.join(tmp, 'o2.json');
    stateWithSession(state);
    const r = await run('teams_fetch.js', ['--state', state, '--out', out, '--url', `${base}/cards`, '--now', NOW, '--no-tabs']);
    assert.strictEqual(r.code, 0, `exit ${r.code} ${r.out} ${r.err}`);
    const j = JSON.parse(fs.readFileSync(out, 'utf8'));
    assert.strictEqual(j.items.length, 2, JSON.stringify(j.items));
    const th = j.items.find((i) => i.title === 'รายงานสหกิจ บทที่ 2');
    assert.strictEqual(th.class_name, 'สหกิจศึกษา PCE01');
    assert.strictEqual(th.due_at, '2026-12-25T23:59:00+07:00');
    assert.strictEqual(th.status, 'Not turned in');
    assert.strictEqual(th.task_key, 'teams:abc123def');
    const rq = j.items.find((i) => i.title === 'Reading quiz');
    assert.strictEqual(rq.due_at, null);
    assert.strictEqual(rq.due_text, 'Due 12/01/2027');
  });

  await test('fetch: real 2026 card layout → title not the avatar, date from the group label', async () => {
    const state = path.join(tmp, 's2f.json'); const out = path.join(tmp, 'o2f.json');
    stateWithSession(state);
    const r = await run('teams_fetch.js', ['--state', state, '--out', out, '--url', `${base}/fluent`, '--now', NOW, '--no-tabs']);
    assert.strictEqual(r.code, 0, `exit ${r.code} ${r.out} ${r.err}`);
    const j = JSON.parse(fs.readFileSync(out, 'utf8'));
    assert.strictEqual(j.items.length, 2, JSON.stringify(j.items));
    const a = j.items.find((i) => i.title === 'Lab report 1');
    assert.ok(a, 'title taken from the card header: ' + JSON.stringify(j.items.map((i) => i.title)));
    assert.strictEqual(a.class_name, 'TEST101');
    assert.strictEqual(a.due_at, '2026-12-24T23:59:00+07:00');
    const b = j.items.find((i) => i.title === 'งานกลุ่ม บทที่ 3');
    assert.strictEqual(b.class_name, 'TEST202');
    assert.strictEqual(b.due_at, '2027-01-08T16:30:00+07:00');
  });

  await test('fetch: empty state → ok with 0 items', async () => {
    const state = path.join(tmp, 's3.json'); const out = path.join(tmp, 'o3.json');
    stateWithSession(state);
    const r = await run('teams_fetch.js', ['--state', state, '--out', out, '--url', `${base}/empty`]);
    assert.strictEqual(r.code, 0, `exit ${r.code} ${r.out} ${r.err}`);
    assert.strictEqual(JSON.parse(fs.readFileSync(out, 'utf8')).items.length, 0);
  });

  await test('fetch: no session cookie → login redirect → exit 3 session_expired, state untouched', async () => {
    const state = path.join(tmp, 's4.json'); const out = path.join(tmp, 'o4.json');
    fs.writeFileSync(state, JSON.stringify({ cookies: [], origins: [] }));
    const before = fs.readFileSync(state, 'utf8');
    const r = await run('teams_fetch.js', ['--state', state, '--out', out, '--url', `${base}/assignments`]);
    assert.strictEqual(r.code, 3, `exit ${r.code} ${r.out} ${r.err}`);
    assert.strictEqual(JSON.parse(fs.readFileSync(out, 'utf8')).status, 'session_expired');
    assert.strictEqual(fs.readFileSync(state, 'utf8'), before);
  });

  await test('fetch: missing state file → exit 3', async () => {
    const out = path.join(tmp, 'o5.json');
    const r = await run('teams_fetch.js', ['--state', path.join(tmp, 'nope.json'), '--out', out, '--url', `${base}/assignments`]);
    assert.strictEqual(r.code, 3);
  });

  await test('fetch: unrecognised page → exit 4 with screenshot', async () => {
    const state = path.join(tmp, 's6.json'); const out = path.join(tmp, 'o6.json');
    stateWithSession(state);
    const r = await run('teams_fetch.js', ['--state', state, '--out', out, '--url', `${base}/broken`, '--timeout', '20000', '--debug-dir', path.join(tmp, 'dbg')]);
    assert.strictEqual(r.code, 4, `exit ${r.code} ${r.out} ${r.err}`);
    const j = JSON.parse(fs.readFileSync(out, 'utf8'));
    assert.strictEqual(j.status, 'error');
    assert.ok(j.screenshot && fs.existsSync(j.screenshot), 'screenshot missing');
    assert.ok(j.html_length > 0);
  });

  await test('login: wrong password → exit 2', async () => {
    const r = await run('teams_login.js', ['--email', 'student@example.ac.th', '--state', path.join(tmp, 'l1.json'), '--url', `${base}/assignments`, '--timeout', '60'], { TEAMS_PW: 'wrong' });
    assert.strictEqual(r.code, 2, `exit ${r.code} ${r.out} ${r.err}`);
    assert.ok(!r.out.includes('wrong'), 'password echoed');
  });

  await test('login: email → password → MFA number → stay signed in → state saved; fetch then works', async () => {
    const state = path.join(tmp, 'l2.json');
    const r = await run('teams_login.js', ['--email', 'student@example.ac.th', '--state', state, '--url', `${base}/assignments`, '--timeout', '90'], { TEAMS_PW: TEST_PW });
    assert.strictEqual(r.code, 0, `exit ${r.code} ${r.out} ${r.err}`);
    assert.ok(/MFA_NUMBER 42/.test(r.out), r.out);
    assert.ok(/STEP stay_signed_in_yes/.test(r.out), r.out);
    assert.ok(!r.out.includes(TEST_PW) && !r.err.includes(TEST_PW), 'password echoed');
    assert.ok(!fs.readFileSync(state, 'utf8').includes(TEST_PW), 'password in state file');
    const out = path.join(tmp, 'l2-out.json');
    const f = await run('teams_fetch.js', ['--state', state, '--out', out, '--url', `${base}/assignments`, '--now', NOW, '--no-tabs']);
    assert.strictEqual(f.code, 0, `fetch exit ${f.code} ${f.out}`);
  });

  await test('login: signed-out app shows a blank page (no redirect) → never saved as a session', async () => {
    const state = path.join(tmp, 'l3.json');
    const r = await run('teams_login.js', ['--email', 'student@example.ac.th', '--state', state, '--url', `${base}/blank-app`, '--timeout', '60', '--debug-dir', path.join(tmp, 'dbg3')], { TEAMS_PW: TEST_PW });
    assert.strictEqual(r.code, 4, `exit ${r.code} ${r.out} ${r.err}`);
    assert.ok(/target_reached_without_login/.test(r.out), r.out);
    assert.ok(!fs.existsSync(state), 'state must not be saved without a real sign-in');
  });

  await test('safety: no Turn in / Submit control was ever clicked', async () => {
    assert.strictEqual(turnInHits, 0);
  });

  app.close(); login.close();
  for (const r of results) console.log(r.join(' | '));
  const failed = results.filter((r) => r[0] === 'FAIL').length;
  console.log(`RESULT ${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
}

main();
