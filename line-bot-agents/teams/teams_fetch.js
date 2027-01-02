#!/usr/bin/env node
'use strict';
/*
 * teams_fetch.js — read-only fetch of Microsoft Teams Assignments with a saved Playwright storage state.
 *
 * Usage:
 *   node teams_fetch.js --state <storage_state.json> --out <result.json>
 *        [--url <assignments url>] [--timeout 90000] [--debug-dir <dir>] [--no-tabs] [--now <ISO>]
 *   (positional form also works: node teams_fetch.js <state.json> <out.json>)
 *
 * Exit codes:
 *   0  ok                → out = {"status":"ok","items":[...],"fetched_at":...,"source_url":...}
 *   2  bad arguments
 *   3  session expired   → out = {"status":"session_expired",...}  (stdout also prints the JSON)
 *   4  page/parse failure → out = {"status":"error","reason":...,"debug_dir":...}; screenshot + HTML length saved
 *   5  playwright missing
 *
 * Safety: never clicks Turn in / Submit (safeClick guard). Only role=tab controls named like
 * Upcoming / Past due / Completed are ever clicked. The storage state is rewritten (refreshed) only on success.
 * Selectors are heuristic (role/text based) and have NOT been verified against the real tenant.
 */

const fs = require('fs');
const path = require('path');
const {
  DEFAULT_URL, loadPlaywright, parseArgs, makeDebugDir, writeJsonAtomic, saveStorageStateAtomic,
  isLoginUrl, safeClick, sha1, parseDue,
} = require('./common');

const TAB_NAMES = [/^upcoming$/i, /^past due$/i, /^completed$/i, /^กำลังจะมาถึง$/, /^เลยกำหนด/, /^เสร็จสมบูรณ์$/, /^เสร็จแล้ว$/];
const MAX_ITEMS_PER_VIEW = 150;

// ------------------------------------------------------------ in-page logic
// Runs inside every frame. Must be self-contained (serialised by Playwright).
function pageProbe() {
  // note: \b does not work after Thai letters, so Thai prefixes are matched without it
  const DUE_RE = /^(?:(?:due|closes|closed|past due|overdue)\b|กำหนดส่ง|ครบกำหนด|เลยกำหนด|ส่งภายใน)/i;
  const STATUS_RE = /(not turned in|turned in late|turned in|returned|missing|graded|ยังไม่ได้ส่ง|ส่งแล้ว|ส่งคืนแล้ว|ส่งกลับแล้ว|ขาดส่ง|ให้คะแนนแล้ว)/i;
  const EMPTY_RE = /(no (upcoming )?assignments|you('| a)re all caught up|nothing (is )?due|ไม่มีงานที่มอบหมาย|ไม่มีงาน)/i;
  const POINTS_RE = /^\d+(\.\d+)?\s*(points?|pts|คะแนน)$/i;

  const visible = (el) => {
    if (!el || !el.getBoundingClientRect) return false;
    const r = el.getBoundingClientRect();
    const st = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none';
  };
  const linesOf = (el) => (el.innerText || '').split('\n').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean)
    .filter((s, i, a) => s !== a[i - 1]);

  const loginField = document.querySelector('input[name="loginfmt"], input[type="email"][name*="login" i], input[type="password"]');
  const bodyText = document.body ? document.body.innerText || '' : '';

  const sel = '[role="listitem"], [role="row"], [role="article"], [role="gridcell"], a[href], li, [data-testid*="assignment" i], [data-tid*="assignment" i]';
  const all = Array.from(document.querySelectorAll(sel)).filter(visible);
  const qualifies = (el) => {
    const t = el.innerText || '';
    if (t.length > 1200) return false;
    const ls = linesOf(el);
    return ls.length >= 2 && ls.some((l) => DUE_RE.test(l) || STATUS_RE.test(l));
  };
  const q = all.filter(qualifies);
  // innermost qualifying element = one card
  const cards = q.filter((el) => !q.some((o) => o !== el && el.contains(o)));

  const DATE_LABEL_RE = /^(today|tomorrow|yesterday|วันนี้|พรุ่งนี้|เมื่อวาน|(mon|tue|wed|thu|fri|sat|sun)[a-z]*,?\s+)?((jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(,?\s*\d{4})?|\d{1,2}\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|ม\.?ค\.?|ก\.?พ\.?|มี\.?ค\.?|เม\.?ย\.?|พ\.?ค\.?|มิ\.?ย\.?|ก\.?ค\.?|ส\.?ค\.?|ก\.?ย\.?|ต\.?ค\.?|พ\.?ย\.?|ธ\.?ค\.?)[a-zก-๙.]*\s*\d{0,4})?$/i;
  const HAS_DATE_RE = /\b(today|tomorrow|yesterday)\b|วันนี้|พรุ่งนี้|\d{1,2}[/.-]\d{1,2}|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}|\d{1,2}\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;
  const dateLabels = Array.from(document.querySelectorAll('span, div, h2, h3, h4, [role="heading"]'))
    .filter((n) => n.children.length === 0 && visible(n) && !cards.some((c) => c.contains(n)))
    .filter((n) => { const t = (n.innerText || '').trim(); return t.length > 0 && t.length < 40 && DATE_LABEL_RE.test(t); });
  const groupDateOf = (card) => {
    let label = null;
    for (const n of dateLabels) {
      if (n.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING) label = (n.innerText || '').trim(); else break;
    }
    return label;
  };

  const items = cards.map((el) => {
    // The card avatar shows the title's initials ("ง", "มต"): never take it as the title.
    const avatar = el.querySelector('[data-testid="card-avatar"], .fui-Avatar');
    const avatarText = avatar ? (avatar.innerText || '').trim() : '';
    let ls = linesOf(el).filter((l, i) => !(i === 0 && avatarText && l === avatarText));
    let dueText = null;
    for (let i = 0; i < ls.length; i++) {
      if (DUE_RE.test(ls[i])) {
        dueText = ls[i];
        if (/^(due|กำหนดส่ง|ครบกำหนด)\s*:?$/i.test(ls[i]) && ls[i + 1]) dueText = `${ls[i]} ${ls[i + 1]}`;
        break;
      }
    }
    if (dueText && !HAS_DATE_RE.test(dueText)) { const g = groupDateOf(el); if (g) dueText = `${dueText} ${g}`; }
    const statusLine = ls.find((l) => STATUS_RE.test(l));
    const status = statusLine ? statusLine.match(STATUS_RE)[1] : null;

    const firstOf = (sels) => { for (const s of sels) { const f = el.querySelector(s); if (f && (f.innerText || '').trim()) return f; } return null; };
    const heading = firstOf(['.fui-CardHeader__header', '[role="heading"]', 'h1, h2, h3, h4, h5, h6', '[data-testid*="title" i]', '[class*="title" i]:not([class*="subtitle" i])']);
    let title = heading ? linesOf(heading)[0] : null;
    const classEl = firstOf(['[data-testid*="class" i]', '[class*="class-name" i], [class*="classname" i]', '[aria-label^="Class" i]', '[class*="course" i]']);
    let className = classEl ? linesOf(classEl)[0] : null;

    const rest = ls.filter((l) => l !== dueText && !(dueText && dueText.startsWith(l)) && !STATUS_RE.test(l)
      && !POINTS_RE.test(l) && !DUE_RE.test(l) && l !== title && l !== className);
    if (!title) title = rest.shift() || null; else if (rest[0] === title) rest.shift();
    if (!className) className = rest.find((l) => l !== title) || null;

    let a = el.matches('a[href]') ? el : el.querySelector('a[href]');
    if (!a) a = el.closest('a[href]');
    const url = a ? new URL(a.getAttribute('href'), location.href).href : null;
    const dataId = el.getAttribute('data-assignment-id') || el.getAttribute('data-id') || null;
    return { title, class_name: className, due_text: dueText, status, url, data_id: dataId };
  });

  const tabs = Array.from(document.querySelectorAll('[role="tab"]')).filter(visible)
    .map((t) => (t.innerText || t.getAttribute('aria-label') || '').trim());

  return {
    href: location.href,
    login: !!loginField,
    empty: EMPTY_RE.test(bodyText) && items.length === 0,
    items,
    tabs,
    htmlLength: document.documentElement.outerHTML.length,
  };
}

// ------------------------------------------------------------ helpers
async function probeAll(page) {
  const out = { login: isLoginUrl(page.url()), empty: false, items: [], tabs: [], htmlLength: 0 };
  for (const frame of page.frames()) {
    let r;
    try { r = await frame.evaluate(pageProbe); } catch (_) { continue; }
    if (isLoginUrl(r.href)) out.login = true;
    out.login = out.login || r.login;
    out.empty = out.empty || r.empty;
    out.items.push(...r.items);
    out.tabs.push(...r.tabs);
    out.htmlLength += r.htmlLength;
  }
  return out;
}

async function waitForSettled(page, deadline) {
  // Poll until: login detected, or items count stable for 2 polls (after >= 2.5s), or empty state stable.
  const start = Date.now();
  let lastCount = -1; let stable = 0; let last = null;
  while (Date.now() < deadline) {
    last = await probeAll(page);
    if (last.login) return last;
    const n = last.items.length;
    if ((n > 0 || last.empty) && n === lastCount) stable++; else stable = 0;
    lastCount = n;
    if (stable >= 2 && Date.now() - start > 2500) return last;
    await page.waitForTimeout(600);
  }
  return last || { login: false, empty: false, items: [], tabs: [], htmlLength: 0, timedOut: true };
}

function normaliseStatus(s) {
  if (!s) return null;
  const t = s.toLowerCase();
  if (/not turned in|ยังไม่ได้ส่ง/.test(t)) return 'Not turned in';
  if (/missing|ขาดส่ง/.test(t)) return 'Missing';
  if (/turned in late/.test(t)) return 'Turned in late';
  if (/turned in|ส่งแล้ว/.test(t)) return 'Turned in';
  if (/returned|graded|ส่งคืนแล้ว|ส่งกลับแล้ว|ให้คะแนนแล้ว/.test(t)) return 'Returned';
  return s;
}

function idFor(it) {
  if (it.data_id) return it.data_id;
  if (it.url) {
    const m = it.url.match(/assignments?\/([0-9a-f-]{16,})/i) || it.url.match(/[?&#](?:assignmentId|id)=([\w-]{6,})/i);
    if (m) return m[1];
    return `u${sha1(it.url).slice(0, 16)}`;
  }
  return `h${sha1(`${it.title}|${it.class_name}`).slice(0, 16)}`;
}

function finalise(rawItems, view, now) {
  return rawItems.slice(0, MAX_ITEMS_PER_VIEW).filter((it) => it.title).map((it) => {
    const dueAt = parseDue(it.due_text, now);
    const id = idFor(it);
    return {
      id,
      task_key: `teams:${id}`,
      title: it.title,
      class_name: it.class_name,
      due_text: it.due_text,
      due_at: dueAt,
      due_time_assumed: !!(dueAt && it.due_text && !/\d{1,2}[:.]\d{2}|\d\s*(am|pm)/i.test(it.due_text)),
      status: normaliseStatus(it.status),
      url: it.url,
      view,
    };
  });
}

async function dumpDebug(page, dir, tag) {
  const out = { debug_dir: dir };
  try {
    const shot = path.join(dir, `${tag}.png`);
    await page.screenshot({ path: shot, fullPage: true, timeout: 10000 });
    out.screenshot = shot;
  } catch (_) { /* ignore */ }
  try { out.html_length = (await page.content()).length; } catch (_) { out.html_length = null; }
  try { out.page_url = page.url().split('?')[0]; } catch (_) { /* ignore */ }
  return out;
}

// ------------------------------------------------------------ main
async function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2), {
      state: null, out: null, url: DEFAULT_URL, timeout: '90000', debugDir: null, noTabs: false, now: null, headed: false,
    });
  } catch (e) { console.error(`ERROR ${e.message}`); process.exit(2); }
  args.state = args.state || args._[0];
  args.out = args.out || args._[1];
  if (!args.state || !args.out) {
    console.error('usage: node teams_fetch.js --state <state.json> --out <out.json> [--url URL] [--timeout ms] [--debug-dir dir] [--no-tabs]');
    process.exit(2);
  }
  const timeoutMs = parseInt(args.timeout, 10) || 90000;
  const now = args.now ? new Date(args.now) : new Date();
  const deadline = Date.now() + timeoutMs - 5000;
  const fetchedAt = new Date().toISOString();

  const finish = (code, obj) => {
    writeJsonAtomic(args.out, obj);
    console.log(JSON.stringify(obj.status === 'ok' ? { status: 'ok', count: obj.items.length } : obj));
    process.exit(code);
  };

  if (!fs.existsSync(args.state) || fs.statSync(args.state).size < 10) {
    finish(3, { status: 'session_expired', reason: 'state_file_missing', fetched_at: fetchedAt });
  }

  const { chromium } = loadPlaywright();
  const hardTimer = setTimeout(() => {
    try { writeJsonAtomic(args.out, { status: 'error', reason: 'hard_timeout', fetched_at: fetchedAt }); } catch (_) { /* ignore */ }
    console.error('ERROR hard timeout');
    process.exit(4);
  }, timeoutMs);
  hardTimer.unref();

  const browser = await chromium.launch({ headless: !args.headed });
  const context = await browser.newContext({
    storageState: args.state,
    locale: 'en-US',
    timezoneId: 'Asia/Bangkok',
    viewport: { width: 1366, height: 900 },
  });
  const page = await context.newPage();
  let debugDir = null;
  try {
    await page.goto(args.url, { waitUntil: 'domcontentloaded', timeout: Math.min(45000, timeoutMs) });
    let snap = await waitForSettled(page, deadline);
    if (snap.login) {
      await browser.close();
      finish(3, { status: 'session_expired', reason: 'login_redirect', fetched_at: fetchedAt });
    }
    let items = finalise(snap.items, 'default', now);

    // Optional: visit the Upcoming / Past due / Completed tabs (tabs only, never action buttons).
    if (!args.noTabs) {
      const tabs = page.getByRole('tab');
      const n = Math.min(await tabs.count().catch(() => 0), 12);
      for (let i = 0; i < n && Date.now() < deadline - 8000; i++) {
        const tab = tabs.nth(i);
        const name = ((await tab.innerText().catch(() => '')) || '').trim();
        if (!TAB_NAMES.some((re) => re.test(name))) continue;
        try {
          await safeClick(tab);
          snap = await waitForSettled(page, Math.min(deadline, Date.now() + 15000));
          if (snap.login) break;
          items = items.concat(finalise(snap.items, name, now));
        } catch (e) { console.error(`WARN tab "${name}": ${e.message.split('\n')[0]}`); }
      }
    }

    // de-duplicate (same assignment visible in several views)
    const seen = new Map();
    for (const it of items) {
      const k = it.id;
      if (!seen.has(k)) seen.set(k, it);
      else if (!seen.get(k).due_at && it.due_at) seen.set(k, Object.assign({}, it, { view: seen.get(k).view }));
    }
    items = Array.from(seen.values());

    if (items.length === 0 && !snap.empty) {
      debugDir = makeDebugDir(args.debugDir);
      const dbg = await dumpDebug(page, debugDir, 'no-items');
      await browser.close();
      finish(4, Object.assign({ status: 'error', reason: 'no_items_detected', fetched_at: fetchedAt }, dbg));
    }

    await saveStorageStateAtomic(context, args.state); // refreshed cookies for next run
    await browser.close();
    finish(0, { status: 'ok', items, fetched_at: fetchedAt, source_url: args.url.split('?')[0] });
  } catch (e) {
    debugDir = debugDir || makeDebugDir(args.debugDir);
    const dbg = await dumpDebug(page, debugDir, 'exception');
    await browser.close().catch(() => {});
    finish(4, Object.assign({ status: 'error', reason: e.message.split('\n')[0].slice(0, 300), fetched_at: fetchedAt }, dbg));
  }
}

if (require.main === module) main();
module.exports = { pageProbe, normaliseStatus, idFor };
