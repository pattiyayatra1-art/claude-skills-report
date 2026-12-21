# LINE Bot Hub: resume here

Read this first in a new chat, or after the context was compacted. Then read `SCHEMA.md`. Use `claude/RUNBOOK.md`
for a run. The repo is **public**: never write real ids, group ids, names, student numbers or message text into
it. Find the resources by name (skill `skills/line-bot-hub/SKILL.md`, section 1).

Answer the owner (WA) in Thai.

## Status (last updated 2026-12-20)

| Item | State |
|---|---|
| Sheet `LINE Bot Hub` + Drive folders `images` / `docs` / `secure` (personal Gmail) | Created |
| Make history (169 messages) in the `events` tab | Migrated. `make:` ids, status `done`, verified against the source |
| Notion `Task Hub (LINE Bot Hub)` | Created. Holds one closed test page `[ทดสอบระบบ]` (status ไม่ทำ) that can be deleted |
| Apps Script code (receiver + Classroom) | `node --test tests/*.test.js` passes 30/30 (incl. the setup page) |
| Teams scripts | `node test/run_tests.js` passes 11/11. Microsoft hosts allowed in this environment. The real login page was checked with a fake account: email → password → "wrong password" detected, no state saved |
| Claude cycle, live end-to-end test (2026-12-20) | Passed against the real Sheet, Notion, Calendar and Drive: triage → Task Hub → Calendar (reminders 7 d / 1 d) → approval → doc-builder .docx (private) → QA answer from migrated messages → steward log + weekly page; re-upsert stayed `unchanged`. Test rows, outbox rows, decision and calendar event removed. Bugs fixed: duplicate course in calendar titles; login could save a signed-out session; outbox backlog before an owner is set |
| Scheduled task `LINE Bot Hub` | Created: `CRON_TZ=Asia/Bangkok 49 6,11,16,20 * * *`, fresh session per run. **It stores no connectors**: the owner must add Google Sheets, Google Drive, Google Calendar and Notion to it in claude.ai (Code > Routines). Until then each run stops with "connectors missing" |
| LINE receiver (Apps Script, bound to the Sheet) | **Live since 2026-12-21 01:43.** Deployed with clasp as a web app; the LINE webhook now points at it (Make no longer receives). Owner bound with `/owner` (code redacted in `events`). Live checks passed: wrong key not stored, LINE Verify ignored, group text stored once (resend deduped), non-owner postback ignored, no ERROR in `log`; test rows removed. Setup page is **off** (`Local.gs` removed from the deployment). clasp credentials deleted from the container; the owner may revoke the clasp app in Google Account > Security. To redeploy later: `skills/apps-script-deploy (scripts/clasp_pkce_login.mjs)`, then push to the same script and `clasp deploy -i <deployment id>` so the webhook URL stays the same |
| Classroom fetcher (Apps Script, university account) | **Live since 2026-12-21 08:41.** Installed with skill `apps-script-deploy`: standalone script in the university account, Sheet shared to it as editor, owner opened the setup page once (`setup()` → trigger every 4 h). First fetch: 8 courses, 48 rows in `classroom`, no ERROR. Setup page off (`Local.gs` removed), clasp credentials deleted |
| First real Teams login | **Waiting for the owner's password in chat** (RUNBOOK §Teams re-login) |
| Make scenarios off, Make Core cancelled before 2027-01-19 | **Owner, after 1–2 days on the new system** |

## Next steps (in order)

1. Check the Sheet after the first real group messages: new rows (not `make:`) in `events`, no ERROR rows in
   `log`, `outbox` rows reach `sent`. (`owner_user_id` is set.) `classroom` should refresh every 4 h.
2. Confirm the scheduled task has its four connectors, then fire it once and read its result.
3. Teams login with the owner's password (env `TEAMS_PW` only), then one real `teams_fetch.js` run. The
   Assignments page may need more Microsoft hosts or selector fixes; the fetch reports `no_items_detected` with a
   screenshot if so.
4. Tell the owner to turn off Make and cancel Make Core.

## Known caveats

- Row 162 of `events` (Google Meet dial-in text): two non-breaking spaces may have become normal spaces.
  This is cosmetic.
- Some imported rows contain classmates' personal data, and one row may contain national ID numbers.
  - Keep the Sheet private.
  - Never copy that data to Notion, the repo or a message.
  - Remind the owner they may delete that row.
- If the university blocks sharing the Sheet with an outside account, use the fallback: the Classroom fetcher
  writes to a Sheet in the university account, and the run reads both Sheets. This fallback is not built yet.
- The free LINE plan allows about 300 push messages a month. Watch the `outbox` tab for `error` rows with HTTP 429.
