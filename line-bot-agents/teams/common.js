'use strict';
// Shared helpers for teams_fetch.js and teams_login.js.
// No secrets are ever logged from here.

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const DEFAULT_URL = 'https://assignments.edu.cloud.microsoft/';
// The Assignments app shows a blank page to a signed-out browser instead of redirecting to login, so
// teams_login.js starts here (it always redirects to the Microsoft login) and opens DEFAULT_URL afterwards.
const LOGIN_START_URL = 'https://www.office.com/login';
// Documented fallbacks (unverified against the real tenant, try in this order):
//   1. https://assignments.edu.cloud.microsoft/            (default, standalone Assignments web app)
//   2. https://teams.microsoft.com/v2/                       (Teams web; open the Assignments app from the left rail)
// teams.cloud.microsoft is known to show ScriptLoadError for this account (see PLAN.md).
const FALLBACK_URLS = ['https://teams.microsoft.com/v2/'];

const LOGIN_HOST_RE = /(^|\.)(login\.microsoftonline\.com|login\.microsoft\.com|login\.live\.com|login\.windows\.net|adfs\.|sts\.)/i;

// Anything that could hand in / submit work. We never click these.
const FORBIDDEN_CLICK_RE = /turn\s*in|hand\s*in|submit|unsubmit|undo\s*turn|ส่งงาน|ยกเลิกการส่ง/i;

function loadPlaywright() {
  for (const name of ['playwright', 'playwright-core']) {
    try { return require(name); } catch (_) { /* try next */ }
  }
  console.error('ERROR playwright not found. Install with: npm i -g playwright && npx playwright install chromium');
  process.exit(5);
}

function parseArgs(argv, spec) {
  // spec: { name: default } ; supports --name value and --flag (boolean if default is false)
  const out = Object.assign({}, spec);
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      if (!(key in spec)) throw new Error(`unknown option ${a}`);
      if (spec[key] === false) { out[key] = true; continue; }
      if (i + 1 >= argv.length) throw new Error(`missing value for ${a}`);
      out[key] = argv[++i];
    } else {
      positional.push(a);
    }
  }
  out._ = positional;
  return out;
}

function makeDebugDir(given) {
  const dir = given || fs.mkdtempSync(path.join(os.tmpdir(), 'teams-debug-'));
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function writeJsonAtomic(file, obj) {
  const tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2));
  fs.renameSync(tmp, file);
}

async function saveStorageStateAtomic(context, file) {
  const state = await context.storageState();
  writeJsonAtomic(file, state);
  try { fs.chmodSync(file, 0o600); } catch (_) { /* best effort */ }
}

function isLoginUrl(u) {
  try { return LOGIN_HOST_RE.test(new URL(u).hostname); } catch (_) { return false; }
}

async function elementLabel(locator) {
  try {
    return await locator.evaluate((el) => [
      el.innerText || '', el.getAttribute('aria-label') || '', el.getAttribute('value') || '', el.getAttribute('title') || '',
    ].join(' ').trim());
  } catch (_) { return ''; }
}

// Click only if the element does not look like Turn in / Submit.
async function safeClick(locator, opts = {}) {
  const label = await elementLabel(locator);
  const forbidden = opts.forbidden || FORBIDDEN_CLICK_RE;
  if (forbidden.test(label)) {
    throw new Error(`safeClick refused a forbidden control: "${label.slice(0, 60)}"`);
  }
  await locator.click({ timeout: opts.timeout || 5000 });
}

function sha1(s) { return crypto.createHash('sha1').update(String(s)).digest('hex'); }

// ---------------------------------------------------------------- due parsing
// Returns ISO string with +07:00, or null when the text is not clearly a date.
// Never guesses: ambiguous numeric dates (both parts <= 12) return null.
const TZ_OFFSET_MIN = 7 * 60; // Asia/Bangkok, no DST
const MONTHS = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6,
  jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11,
  dec: 12, december: 12,
  'ม.ค.': 1, 'มกราคม': 1, 'ก.พ.': 2, 'กุมภาพันธ์': 2, 'มี.ค.': 3, 'มีนาคม': 3, 'เม.ย.': 4, 'เมษายน': 4,
  'พ.ค.': 5, 'พฤษภาคม': 5, 'มิ.ย.': 6, 'มิถุนายน': 6, 'ก.ค.': 7, 'กรกฎาคม': 7, 'ส.ค.': 8, 'สิงหาคม': 8,
  'ก.ย.': 9, 'กันยายน': 9, 'ต.ค.': 10, 'ตุลาคม': 10, 'พ.ย.': 11, 'พฤศจิกายน': 11, 'ธ.ค.': 12, 'ธันวาคม': 12,
};
const WEEKDAYS = { sunday: 0, sun: 0, monday: 1, mon: 1, tuesday: 2, tue: 2, tues: 2, wednesday: 3, wed: 3, thursday: 4, thu: 4, thur: 4, thurs: 4, friday: 5, fri: 5, saturday: 6, sat: 6,
  'อาทิตย์': 0, 'จันทร์': 1, 'อังคาร': 2, 'พุธ': 3, 'พฤหัสบดี': 4, 'พฤหัส': 4, 'ศุกร์': 5, 'เสาร์': 6 };

function bkkParts(date) {
  const d = new Date(date.getTime() + TZ_OFFSET_MIN * 60000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), wd: d.getUTCDay() };
}
function pad(n) { return String(n).padStart(2, '0'); }
function isoBkk(y, m, d, hh, mm) {
  // validate the calendar date
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;
  if (hh > 23 || mm > 59) return null;
  return `${y}-${pad(m)}-${pad(d)}T${pad(hh)}:${pad(mm)}:00+07:00`;
}
function addDays(p, n) {
  const t = new Date(Date.UTC(p.y, p.m - 1, p.d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

function parseTime(s) {
  const m = s.match(/(\d{1,2})[:.](\d{2})\s*(am|pm|a\.m\.|p\.m\.)?/i) || s.match(/(\d{1,2})\s*(am|pm)\b/i);
  if (!m) return null;
  let hh = parseInt(m[1], 10);
  let mm = m[2] && /^\d+$/.test(m[2]) ? parseInt(m[2], 10) : 0;
  const ap = (m[3] || (m[2] && !/^\d+$/.test(m[2]) ? m[2] : '') || '').toLowerCase().replace(/\./g, '');
  if (ap === 'pm' && hh < 12) hh += 12;
  if (ap === 'am' && hh === 12) hh = 0;
  return { hh, mm };
}

function parseDue(text, now = new Date()) {
  if (!text) return null;
  let s = String(text).replace(/\s+/g, ' ').trim();
  s = s.replace(/^(due|closes|closed|กำหนดส่ง|ครบกำหนด|ส่งภายใน)\s*:?\s*/i, '');
  if (!s || /no due date|ไม่มีกำหนด/i.test(s)) return null;
  const lower = s.toLowerCase();
  const timeSrc = s
    .replace(/\b\d{1,2}[/.]\d{1,2}[/.]\d{2,4}\b/g, ' ')
    .replace(/\b20\d{2}-\d{1,2}-\d{1,2}\b/g, ' ')
    .replace(/\b(19|20|25)\d{2}\b/g, ' ');
  const time = parseTime(timeSrc) || { hh: 23, mm: 59 };
  const today = bkkParts(now);

  if (/\btoday\b|วันนี้/.test(lower)) return isoBkk(today.y, today.m, today.d, time.hh, time.mm);
  if (/\btomorrow\b|พรุ่งนี้/.test(lower)) { const t = addDays(today, 1); return isoBkk(t.y, t.m, t.d, time.hh, time.mm); }
  if (/\byesterday\b|เมื่อวาน/.test(lower)) { const t = addDays(today, -1); return isoBkk(t.y, t.m, t.d, time.hh, time.mm); }

  // ISO-like 2026-12-22
  let m = s.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (m) return isoBkk(+m[1], +m[2], +m[3], time.hh, time.mm);

  // Month-name forms: "Dec 22, 2026", "December 22", "22 December 2026", "22 ธ.ค. 2569"
  const monthKeys = Object.keys(MONTHS).sort((a, b) => b.length - a.length).map((k) => k.replace(/\./g, '\\.'));
  const monRe = `(${monthKeys.join('|')})`;
  m = s.match(new RegExp(`${monRe}\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*(\\d{4}))?`, 'i'));
  let day; let mon; let year;
  if (m) { mon = MONTHS[m[1].toLowerCase()]; day = +m[2]; year = m[3] ? +m[3] : null; } else {
    m = s.match(new RegExp(`(\\d{1,2})\\s*${monRe}(?:\\s*,?\\s*(\\d{4}))?`, 'i'));
    if (m) { day = +m[1]; mon = MONTHS[m[2].toLowerCase()]; year = m[3] ? +m[3] : null; }
  }
  if (mon) {
    if (year && year > 2400) year -= 543; // Buddhist Era
    if (!year) {
      year = today.y;
      // a month-day without a year that is > 6 months in the past is next year
      const cand = Date.UTC(year, mon - 1, day); const nowU = Date.UTC(today.y, today.m - 1, today.d);
      if (nowU - cand > 183 * 86400000) year += 1;
    }
    return isoBkk(year, mon, day, time.hh, time.mm);
  }

  // Numeric d/m/y or m/d/y — only when unambiguous
  m = s.match(/\b(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})\b/);
  if (m) {
    let a = +m[1]; let b = +m[2]; let y = +m[3];
    if (y < 100) y += 2000; if (y > 2400) y -= 543;
    if (a > 12 && b <= 12) return isoBkk(y, b, a, time.hh, time.mm); // d/m/y
    if (b > 12 && a <= 12) return isoBkk(y, a, b, time.hh, time.mm); // m/d/y
    return null; // ambiguous
  }

  // Weekday only: "Monday at 11:59 PM" = next occurrence (today counts)
  for (const [name, wd] of Object.entries(WEEKDAYS)) {
    if (new RegExp(`(^|[^a-z])${name}([^a-z]|$)`, 'i').test(lower)) {
      const delta = (wd - today.wd + 7) % 7;
      const t = addDays(today, delta);
      return isoBkk(t.y, t.m, t.d, time.hh, time.mm);
    }
  }
  return null;
}

module.exports = {
  DEFAULT_URL, LOGIN_START_URL, FALLBACK_URLS, FORBIDDEN_CLICK_RE, loadPlaywright, parseArgs, makeDebugDir, writeJsonAtomic,
  saveStorageStateAtomic, isLoginUrl, safeClick, sha1, parseDue,
};
