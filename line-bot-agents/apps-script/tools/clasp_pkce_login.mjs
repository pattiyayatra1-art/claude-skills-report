// Restart-safe clasp login for cloud sessions (no long-running process).
// 1) node clasp_pkce_login.mjs start  -> prints a Google consent URL (state kept in pkce.json next to this file, mode 600).
// 2) owner opens it, allows, copies the localhost:8888 URL from the address bar.
// 3) node clasp_pkce_login.mjs finish "<that URL>" -> writes ~/.clasprc.json (clasp 3 format). Delete it when done.
// Copy this file to a scratch dir before use so pkce.json never lands in the repo.
import crypto from 'node:crypto'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const C = '/opt/node22/lib/node_modules/@google/clasp/build/src/auth/oauth_client.js';
const { DEFAULT_CLASP_OAUTH_CLIENT_ID: ID, DEFAULT_CLASP_OAUTH_CLIENT_SECRET: SECRET } = await import(C);
const DIR = path.dirname(new URL(import.meta.url).pathname), STATE = path.join(DIR, 'pkce.json');
const REDIRECT = 'http://localhost:8888';
const SCOPES = ['script.deployments','script.projects','script.webapp.deploy','drive.metadata.readonly','drive.file','service.management','logging.read','userinfo.email','userinfo.profile','cloud-platform'].map(s => 'https://www.googleapis.com/auth/' + s);
const b64 = b => b.toString('base64url');
if (process.argv[2] === 'start') {
  const verifier = b64(crypto.randomBytes(48)), state = b64(crypto.randomBytes(24));
  fs.writeFileSync(STATE, JSON.stringify({ verifier, state }), { mode: 0o600 });
  const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  Object.entries({ client_id: ID, redirect_uri: REDIRECT, response_type: 'code', scope: SCOPES.join(' '), access_type: 'offline', prompt: 'consent', state,
    code_challenge: b64(crypto.createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256' }).forEach(([k, v]) => u.searchParams.set(k, v));
  console.log(u.toString());
} else if (process.argv[2] === 'finish') {
  const saved = JSON.parse(fs.readFileSync(STATE, 'utf8')), r = new URL(process.argv[3]);
  if (r.searchParams.get('state') !== saved.state) { console.error('STATE_MISMATCH: this URL is from an older link'); process.exit(2); }
  const res = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code: r.searchParams.get('code'), client_id: ID, client_secret: SECRET, redirect_uri: REDIRECT, grant_type: 'authorization_code', code_verifier: saved.verifier }) });
  const t = await res.json();
  if (!res.ok || !t.refresh_token) { console.error('TOKEN_ERROR', res.status, t.error, t.error_description); process.exit(3); }
  const f = path.join(os.homedir(), '.clasprc.json');
  fs.writeFileSync(f, JSON.stringify({ tokens: { default: { client_id: ID, client_secret: SECRET, type: 'authorized_user', refresh_token: t.refresh_token, access_token: t.access_token, expiry_date: Date.now() + t.expires_in * 1000 } } }), { mode: 0o600 });
  fs.unlinkSync(STATE); console.log('SAVED', f, 'scopes:', (t.scope || '').split(' ').length);
}
