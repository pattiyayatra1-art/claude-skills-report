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
| Teams scripts | `node test/run_tests.js` passes 12/12. Microsoft hosts allowed in this environment (incl. `aadcdn.msftauthimages.net`, `aadcdn.msauthimages.net`, `browser.events.data.microsoft.com`: without them the sign-in page never posts the password) |
| Claude cycle, live end-to-end test (2026-12-20) | Passed against the real Sheet, Notion, Calendar and Drive: triage → Task Hub → Calendar (reminders 7 d / 1 d) → approval → doc-builder .docx (private) → QA answer from migrated messages → steward log + weekly page; re-upsert stayed `unchanged`. Test rows, outbox rows, decision and calendar event removed. Bugs fixed: duplicate course in calendar titles; login could save a signed-out session; outbox backlog before an owner is set |
| Scheduled task `LINE Bot Hub` | **Running.** `CRON_TZ=Asia/Bangkok 49 6,11,16,20 * * *`, fresh session per run, connectors added by the owner (Sheets, Drive, Calendar, Notion, Gmail). First real run 2026-12-21 08:52: 30 Classroom items triaged, 23 Task Hub pages, brief + 1 approval card sent to LINE by `sendOutbox` (sent=2, error=0), 0 errors. Teams was skipped (session saved minutes later). After it: stale rule (RUNBOOK §5, `stale_after_days` 30) so old-term work gets no approval card |
| LINE receiver (Apps Script, bound to the Sheet) | **Live since 2026-12-21 01:43.** Deployed with clasp as a web app; the LINE webhook now points at it (Make no longer receives). Owner bound with `/owner` (code redacted in `events`). Live checks passed: wrong key not stored, LINE Verify ignored, group text stored once (resend deduped), non-owner postback ignored, no ERROR in `log`; test rows removed. Setup page is **off** (`Local.gs` removed from the deployment). clasp credentials deleted from the container; the owner may revoke the clasp app in Google Account > Security. To redeploy later: `skills/apps-script-deploy (scripts/clasp_pkce_login.mjs)`, then push to the same script and `clasp deploy -i <deployment id>` so the webhook URL stays the same |
| Classroom fetcher (Apps Script, university account) | **Live since 2026-12-21 08:41.** Installed with skill `apps-script-deploy`: standalone script in the university account, Sheet shared to it as editor, owner opened the setup page once (`setup()` → trigger every 4 h). First fetch: 8 courses, 48 rows in `classroom`, no ERROR. Setup page off (`Local.gs` removed), clasp credentials deleted |
| Teams login + first real fetch (2026-12-21) | **Done.** University O365 account, no MFA prompt. Session saved privately to Drive `secure` (owner-only; id in `config.teams_state_file_id`, `teams_session = ok`); local copy deleted. First fetch: 20 assignments (6 upcoming with dates, 3 past due, 11 completed). Fixes found live: the password step must click **Sign in** after the page settles (Enter and early clicks are ignored); card titles come from `.fui-CardHeader__header` (the first line is the avatar initials); due dates come from the date group label above the cards. Past-due cards show no date label, so their `due_at` stays null |
| Teams vault (scheduled runs) | **Live 2026-12-21 10:09** (receiver deploy @5, same webhook URL). A run at ~09:50 had skipped Teams because the Drive connector only returns file content into the conversation. `line-receiver/Vault.gs` serves/replaces the session file behind a key in git-ignored `LocalVault.gs`; RUNBOOK 3B moves it with curl. Tested live: wrong key → `Not found` (GET and POST); right key → state (31 cookies); `teams_fetch.js` with it → 20 items; refreshed state saved back → `{"ok":true}`, log row shows only the size. `vault_url`/`vault_key` are in the scheduled-task IDS block only. clasp credentials deleted |
| Two runs a day (2026-12-21) | **Done.** Owner asked: `CRON_TZ=Asia/Bangkok 49 6,16 * * *`; weekly health Sun 17:00; per-run limits doubled |
| Instant Claude Q&A + images in chat (2026-12-21) | **Code done (53 tests), not deployed.** Owner chose: Claude answers right away, images arrive in the chat. Owner question → receiver fires scheduled task "LINE Bot Hub Q&A" (API trigger, token on the setup page) → `QA_RUNBOOK.md` → qa-agent searches through the vault (`?search=1&q=`) → outbox `text` + `images` (shared by link for `public_image_days`=7, then private again). To finish: clasp login (personal) → push Qa.gs etc. + Local.gs with `qaRoutineId` + LocalVault.gs (same key) → deploy `-i` → owner adds Sheets+Notion connectors and an API trigger token to the Q&A task, pastes the token on the setup page, presses ทดสอบ → test a real question with an image → remove Local.gs, redeploy |
| Make scenarios off, Make Core cancelled before 2027-01-19 | **Owner, after 1–2 days on the new system** |

## Next steps (in order)

0. Read the result of the vault test run (fired 10:10) and the next 17:00 run: `teams>0` in the `claude-run` log row.
1. Check the Sheet after the first real group messages: new rows (not `make:`) in `events`, no ERROR rows in
   `log`, `outbox` rows reach `sent`. (`owner_user_id` is set.) `classroom` should refresh every 4 h.
2. Read the next runs' results (Teams included) and adjust triage if the brief is noisy.
3. Teams works. When a run reports `session_expired`, ask the owner to log in again in chat (RUNBOOK §Teams
   re-login). Use `--net-log` on `teams_login.js` to see which requests fail if the sign-in page stalls again.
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
