#!/usr/bin/env node
'use strict';
/*
 * teams_login.js — one-time interactive login for Teams Assignments, run from a chat session.
 *
 * Usage (password only via env, only for this one command, never written to disk):
 *   TEAMS_PW='...' node teams_login.js --email <student email> --state <out storage_state.json>
 *        [--url <assignments url>] [--debug-dir <dir>] [--mfa-wait 120] [--otc-file <path>] [--timeout 300]
 *
 * Progress lines on stdout (never secrets):
 *   STEP email_submitted | STEP password_submitted | MFA_NUMBER 42 | MFA_APPROVE_PUSH | MFA_CODE_REQUIRED
 *   STEP stay_signed_in_yes | STATE_SAVED <path> | UNKNOWN_PAGE screenshot=<path>
 *
 * Exit codes: 0 ok, 2 wrong password / user unknown, 3 MFA timeout, 4 unknown page (screenshot path printed),
 *             5 playwright missing, 6 bad arguments / TEAMS_PW not set.
 *
 * MFA: number matching → prints the 2-digit number, waits up to --mfa-wait seconds for approval in Authenticator.
 *      One-time code (SMS/app code) → prints MFA_CODE_REQUIRED and waits for the code to appear in --otc-file
 *      (the file is read once and deleted). Without --otc-file this exits 4.
 */

const fs = require('fs');
const { DEFAULT_URL, LOGIN_START_URL, loadPlaywright, parseArgs, makeDebugDir, saveStorageStateAtomic, isLoginUrl } = require('./common');

const say = (line) => console.log(line);
const FORBIDDEN_LOGIN_CLICK = /turn\s*in|hand\s*in|ส่งงาน/i;

// Detects which screen we are on, across all frames.
async function detect(page, targetOrigin) {
  const url = page.url();
  for (const frame of page.frames()) {
    let r;
    try {
      r = await frame.evaluate(() => {
        const vis = (el) => !!el && el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility !== 'hidden';
        const q = (s) => Array.from(document.querySelectorAll(s)).find(vis) || null;
        const text = (document.body && document.body.innerText) || '';
        const num = q('#idRichContext_DisplaySign, [data-testid="displaySign"], .displaySign');
        return {
          errorPw: !!q('#passwordError, #errorText:not(:empty), #usernameError, [role="alert"]')
            && /incorrect|wrong|doesn.?t exist|not exist|ไม่ถูกต้อง|ไม่มีอยู่|invalid/i.test(text),
          number: num ? (num.innerText || '').trim() : null,
          otc: !!q('input[name="otc"], input[autocomplete="one-time-code"], #idTxtBx_SAOTCC_OTC'),
          push: /approve (the )?sign.?in request|open your authenticator|อนุมัติคำขอลงชื่อเข้าใช้/i.test(text),
          kmsi: !!q('#KmsiCheckboxField, #KmsiDescription') || /stay signed in\?|ลงชื่อเข้าใช้ค้างไว้/i.test(text),
          email: !!q('input[name="loginfmt"], input[type="email"]'),
          password: !!q('input[type="password"]'),
        };
      });
    } catch (_) { continue; }
    if (r.errorPw) return { state: 'error_pw', frame };
    if (r.number && /^\d{1,3}$/.test(r.number)) return { state: 'mfa_number', number: r.number, frame };
    if (r.otc) return { state: 'otc', frame };
    if (r.push) return { state: 'mfa_push', frame };
    if (r.kmsi) return { state: 'kmsi', frame };
    if (r.password) return { state: 'password', frame };
    if (r.email) return { state: 'email', frame };
  }
  let origin = '';
  try { origin = new URL(url).origin; } catch (_) { /* ignore */ }
  if (origin === targetOrigin && !isLoginUrl(url)) return { state: 'done' };
  return { state: 'unknown' };
}

async function clickPrimary(frame, namesRe) {
  const candidates = [
    frame.locator('#idSIButton9'),
    frame.getByRole('button', { name: namesRe }),
    frame.locator('input[type="submit"]'),
    frame.locator('button[type="submit"]'),
  ];
  for (const loc of candidates) {
    const el = loc.first();
    if (await el.isVisible().catch(() => false)) {
      const label = await el.evaluate((n) => `${n.innerText || ''} ${n.value || ''}`).catch(() => '');
      if (FORBIDDEN_LOGIN_CLICK.test(label)) continue;
      await el.click({ timeout: 5000 });
      return true;
    }
  }
  return false;
}

async function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2), {
      email: null, state: null, url: DEFAULT_URL, start: null, debugDir: null, mfaWait: '120', otcFile: null, timeout: '300', headed: false, netLog: false,
    });
  } catch (e) { console.error(`ERROR ${e.message}`); process.exit(6); }
  const pw = process.env.TEAMS_PW;
  if (!args.email || !args.state) { console.error('usage: TEAMS_PW=... node teams_login.js --email <email> --state <state.json>'); process.exit(6); }
  if (!pw) { console.error('ERROR TEAMS_PW is not set'); process.exit(6); }
  delete process.env.TEAMS_PW; // do not leak into child processes

  const targetOrigin = new URL(args.url).origin;
  const mfaWaitMs = (parseInt(args.mfaWait, 10) || 120) * 1000;
  const overallDeadline = Date.now() + (parseInt(args.timeout, 10) || 300) * 1000;

  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({ headless: !args.headed });
  const context = await browser.newContext({ locale: 'en-US', timezoneId: 'Asia/Bangkok', viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  // Diagnostics (no bodies, no headers): failed requests, HTTP errors and page errors, printed only with --net-log.
  const netLog = [];
  if (args.netLog) {
    page.on('requestfailed', (r) => netLog.push(`FAIL ${r.method()} ${new URL(r.url()).host}${new URL(r.url()).pathname.slice(0, 60)} ${r.failure() && r.failure().errorText}`));
    page.on('response', (r) => { if (r.status() >= 400) netLog.push(`HTTP ${r.status()} ${r.request().method()} ${new URL(r.url()).host}${new URL(r.url()).pathname.slice(0, 60)}`); });
    page.on('request', (r) => { if (r.method() === 'POST') netLog.push(`POST ${new URL(r.url()).host}${new URL(r.url()).pathname.slice(0, 60)}`); });
    page.on('pageerror', (e) => netLog.push(`PAGEERROR ${String(e.message).slice(0, 120)}`));
  }

  const exitWith = async (code, line) => {
    if (line) say(line);
    await browser.close().catch(() => {});
    process.exit(code);
  };
  // Wrong password / user: keep evidence (screenshot + the page's own error text + host; never the password).
  const wrongPw = async (why) => {
    const dir = makeDebugDir(args.debugDir);
    const shot = `${dir}/login-error.png`;
    await page.screenshot({ path: shot, fullPage: true }).catch(() => {});
    let msg = '';
    for (const f of page.frames()) {
      msg = await f.evaluate(() => {
        const el = document.querySelector('#passwordError, #errorText, #usernameError, #error, .alert-error, [role="alert"]');
        return el ? (el.innerText || '').trim() : '';
      }).catch(() => '');
      if (msg) break;
    }
    netLog.slice(-25).forEach((l) => say(`NET ${l}`));
    say(`ERROR_DETAIL host=${new URL(page.url()).host} why=${why} text=${JSON.stringify(msg.slice(0, 200))} screenshot=${shot}`);
    await exitWith(2, 'WRONG_PASSWORD_OR_USER');
  };
  const unknown = async (why) => {
    const dir = makeDebugDir(args.debugDir);
    const shot = `${dir}/login-unknown.png`;
    await page.screenshot({ path: shot, fullPage: true }).catch(() => {});
    say(`UNKNOWN_PAGE screenshot=${shot} reason=${why}`);
    await exitWith(4);
  };

  try {
    // Signed-out Assignments renders a blank page (no redirect), so begin at a URL that always asks to log in.
    const startUrl = args.start || (args.url === DEFAULT_URL ? LOGIN_START_URL : args.url);
    await page.goto(startUrl, { waitUntil: 'domcontentloaded', timeout: 45000 });
  } catch (e) { await unknown(`goto_failed:${e.message.split('\n')[0].slice(0, 80)}`); }

  // Open the target app with the new sign-in cookies, check it did not bounce back to login, save the state.
  const finishAtTarget = async () => {
    if (new URL(page.url()).origin !== targetOrigin) {
      try { await page.goto(args.url, { waitUntil: 'domcontentloaded', timeout: 45000 }); } catch (_) { /* checked below */ }
    }
    await page.waitForTimeout(8000); // let the app finish its silent sign-in and set its tokens
    if (isLoginUrl(page.url())) { await unknown('target_redirected_to_login_after_signin'); return; }
    const rendered = await page.evaluate(() => ((document.body && document.body.innerText) || '').trim().length > 0).catch(() => false);
    await saveStorageStateAtomic(context, args.state);
    await exitWith(0, `STATE_SAVED ${args.state} app=${rendered ? 'rendered' : 'blank'}`);
  };

  let lastState = null; let stateSince = Date.now(); let emailDone = false; let pwDone = false; let pwSubmits = 0; let mfaPrinted = null;
  while (Date.now() < overallDeadline) {
    const d = await detect(page, targetOrigin);
    if (d.state !== lastState) { lastState = d.state; stateSince = Date.now(); }
    const inStateMs = Date.now() - stateSince;

    switch (d.state) {
      case 'done': {
        // Never trust a target page we reached without signing in: a signed-out app can look "loaded".
        if (!pwDone) { if (inStateMs > 25000) await unknown('target_reached_without_login'); break; }
        await finishAtTarget();
        break;
      }
      case 'error_pw':
        await wrongPw('error_shown');
        break;
      case 'email':
        if (!emailDone || inStateMs > 8000) {
          const input = d.frame.locator('input[name="loginfmt"], input[type="email"]').first();
          await input.fill(args.email);
          if (!(await clickPrimary(d.frame, /^(next|ถัดไป|continue|ดำเนินการต่อ)$/i))) await input.press('Enter');
          emailDone = true; stateSince = Date.now();
          say('STEP email_submitted');
        }
        break;
      case 'password': {
        // The page slides from the email step to the password step; a click during that animation is ignored.
        // So: let it settle, fill, click Sign in; if nothing happens, click once more; only then give up.
        const submit = async () => {
          const input = d.frame.locator('input[type="password"]').first();
          if ((await input.inputValue().catch(() => '')) !== pw) await input.fill(pw);
          if (!(await clickPrimary(d.frame, /^(sign in|เข้าสู่ระบบ|next|ถัดไป|log ?in)$/i))) await input.press('Enter');
          pwSubmits++; stateSince = Date.now();
        };
        if (!pwDone) {
          await page.waitForTimeout(2500);
          const user = d.frame.locator('input[type="email"], input[name="UserName"], input[name="username"]').first();
          if (await user.isVisible().catch(() => false) && !(await user.inputValue().catch(() => ''))) await user.fill(args.email);
          await submit();
          pwDone = true;
          say('STEP password_submitted');
        } else if (pwSubmits < 2 && inStateMs > 10000) {
          await submit();
          say('STEP password_resubmitted');
        } else if (pwSubmits >= 2 && inStateMs > 15000) {
          await wrongPw('still_on_password_page');
        }
        break;
      }
      case 'mfa_number':
        if (mfaPrinted !== d.number) { say(`MFA_NUMBER ${d.number}`); mfaPrinted = d.number; }
        if (inStateMs > mfaWaitMs) await exitWith(3, 'MFA_TIMEOUT');
        break;
      case 'mfa_push':
        if (mfaPrinted !== 'push') { say('MFA_APPROVE_PUSH'); mfaPrinted = 'push'; }
        if (inStateMs > mfaWaitMs) await exitWith(3, 'MFA_TIMEOUT');
        break;
      case 'otc': {
        if (mfaPrinted !== 'otc') { say('MFA_CODE_REQUIRED'); mfaPrinted = 'otc'; }
        if (!args.otcFile) { await unknown('otc_required_without_otc_file'); break; }
        if (fs.existsSync(args.otcFile)) {
          const code = fs.readFileSync(args.otcFile, 'utf8').trim();
          fs.unlinkSync(args.otcFile);
          const input = d.frame.locator('input[name="otc"], input[autocomplete="one-time-code"], #idTxtBx_SAOTCC_OTC').first();
          await input.fill(code);
          await input.press('Enter');
          say('STEP code_submitted');
        } else if (inStateMs > mfaWaitMs) await exitWith(3, 'MFA_TIMEOUT');
        break;
      }
      case 'kmsi': {
        const dont = d.frame.locator('#KmsiCheckboxField').first();
        if (await dont.isVisible().catch(() => false)) await dont.check().catch(() => {});
        if (await clickPrimary(d.frame, /^(yes|ใช่)$/i)) say('STEP stay_signed_in_yes');
        else if (inStateMs > 10000) await unknown('kmsi_button_not_found');
        break;
      }
      default:
        // Signed in and left the login pages (e.g. the office.com landing page): open the target app.
        if (pwDone && !isLoginUrl(page.url()) && inStateMs > 3000) { await finishAtTarget(); break; }
        if (inStateMs > 25000) await unknown('unrecognised_page');
    }
    await page.waitForTimeout(700);
  }
  await unknown('overall_timeout');
}

if (require.main === module) main().catch(async (e) => { console.log(`UNKNOWN_PAGE reason=${e.message.split('\n')[0].slice(0, 120)}`); process.exit(4); });
