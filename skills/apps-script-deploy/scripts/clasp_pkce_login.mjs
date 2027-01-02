// Restart-safe clasp login for cloud sessions: no long-running process waits for the code.
//   node clasp_pkce_login.mjs start            -> prints a Google consent URL
//   node clasp_pkce_login.mjs finish '<url>'   -> exchanges the code, writes ~/.clasprc.json (clasp 3 format)
// The PKCE verifier is kept in $CLASP_PKCE_DIR/pkce.json (mode 600). Point CLASP_PKCE_DIR at a scratch dir,
// never at a repo. Delete ~/.clasprc.json when the install is done.
import crypto from 'node:crypto'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execSync } from 'node:child_process';
const root = execSync('npm root -g').toString().trim();
const { DEFAULT_CLASP_OAUTH_CLIENT_ID: ID, DEFAULT_CLASP_OAUTH_CLIENT_SECRET: SECRET } =
  await import(path.join(root, '@google/clasp/build/src/auth/oauth_client.js'));
const DIR = process.env.CLASP_PKCE_DIR || path.join(os.tmpdir(), 'clasp-pkce');
fs.mkdirSync(DIR, { recursive: true, mode: 0o700 });
const STATE = path.join(DIR, 'pkce.json');
const REDIRECT = 'http://localhost:8888';
const SCOPES = ['script.deployments', 'script.projects', 'script.webapp.deploy', 'drive.metadata.readonly', 'drive.file',
  'service.management', 'logging.read', 'userinfo.email', 'userinfo.profile', 'cloud-platform']
  .map(s => 'https://www.googleapis.com/auth/' + s);
const b64 = b => b.toString('base64url');
const cmd = process.argv[2];
if (cmd === 'start') {
  const verifier = b64(crypto.randomBytes(48)), state = b64(crypto.randomBytes(24));
  fs.writeFileSync(STATE, JSON.stringify({ verifier, state }), { mode: 0o600 });
  const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  Object.entries({ client_id: ID, redirect_uri: REDIRECT, response_type: 'code', scope: SCOPES.join(' '),
    access_type: 'offline', prompt: 'consent select_account', state,
    code_challenge: b64(crypto.createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256' })
    .forEach(([k, v]) => u.searchParams.set(k, v));
  console.log(u.toString());
} else if (cmd === 'finish') {
  if (!fs.existsSync(STATE)) { console.error('NO_STATE: run start first (or CLASP_PKCE_DIR changed)'); process.exit(2); }
  const saved = JSON.parse(fs.readFileSync(STATE, 'utf8'));
  const r = new URL(process.argv[3] || '');
  if (r.searchParams.get('error')) { console.error('CONSENT_ERROR', r.searchParams.get('error')); process.exit(2); }
  if (r.searchParams.get('state') !== saved.state) { console.error('STATE_MISMATCH: this URL belongs to an older link'); process.exit(2); }
  const res = await fetch('https://oauth2.googleapis.com/token', { method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code: r.searchParams.get('code'), client_id: ID, client_secret: SECRET,
      redirect_uri: REDIRECT, grant_type: 'authorization_code', code_verifier: saved.verifier }) });
  const t = await res.json();
  if (!res.ok || !t.refresh_token) { console.error('TOKEN_ERROR', res.status, t.error, t.error_description); process.exit(3); }
  const f = path.join(os.homedir(), '.clasprc.json');
  fs.writeFileSync(f, JSON.stringify({ tokens: { default: { client_id: ID, client_secret: SECRET, type: 'authorized_user',
    refresh_token: t.refresh_token, access_token: t.access_token, expiry_date: Date.now() + t.expires_in * 1000 } } }),
    { mode: 0o600 });
  fs.unlinkSync(STATE);
  console.log('SAVED', f);
} else {
  console.error('usage: node clasp_pkce_login.mjs start | finish <redirect url>'); process.exit(1);
}
