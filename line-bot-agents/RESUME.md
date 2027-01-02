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
| Instant Claude Q&A + images in chat (2026-12-21) | **Live (receiver deploy @7, same URL).** Owner DM → receiver replies at once (keyword search, best match in full + up to 3 nearby images) and fires scheduled task "LINE Bot Hub Q&A" (`QA_FIRE_TOKEN`/`QA_ROUTINE_ID` in Script Properties; token saved on the setup page, test fire HTTP 200) → `QA_RUNBOOK.md` → qa-agent searches through the vault → outbox `text` + `images` (public link for `public_image_days`=7, revoked by `cleanup`). Measured: question 16:18:23 → answer 16:22:47 (≈4.5 min; 12 messages + 8 images, all `sent`). Fixed after the first real test: Thai has no spaces so filler phrases now split the question, numbers must stand alone and links are ignored, rows are ranked before the top 3. Q&A task model set to Haiku 5.5 on 2026-12-21 by the owner (qa-agent file still says sonnet; not yet compared). Main task still the default model (Opus 5.5). Setup page is **off** again. 55 tests pass |
| my-agent in LINE (2027-01-02) | **Code ready and tested against mocks with real Claude; not deployed yet.** `Agent.gs` + `AgentPage.gs`, worker in `my-agent/`. This code is on branch `claude/bold-johnson-vrduv7`. Deploy from a branch that has `Agent.gs`, and keep `LocalAgent.gs` and `LocalVault.gs` in the live project, or the feature turns off |
| Make scenarios off, Make Core cancelled before 2027-01-19 | **Owner, after 1–2 days on the new system** |

## Next steps (in order)

0. Done 2026-12-21: the 16:49 run logged `claude-run 17:00 events=5 classroom=0 teams=20 created=20 updated=6 approvals=3 cal=6`, vault INFO `Teams session updated` at 16:51, no WARN rows. Teams step 3B works from a scheduled run.
0b. Done 2026-12-21: Haiku answered the same อาภากร question with the same 8 images (qa-run round2 16:46). Keep Haiku.
0c. Skill gaps for approved tasks (audit 2026-12-21): short essay, A4 info sheet, speech/script, short worksheet, mind map still have no skill. Resume is done: `skills/resume-th` (research in references/research.md, Word + one-page PDF, ATS checks), routed from doc-builder; PCE01 งานที่ 2 draft uploaded 2026-12-21 (Task Hub รอตรวจ, 28 yellow blanks).
   Owner rule (2026-12-21): before building any skill or doing a task, research how that work is done well first.
   Hold rule: a task whose `ขั้นถัดไป` starts with `รอสกิล` is skipped by the doc queue (RUNBOOK §8.2).
   PCE01 งานที่ 3 "สถานประกอบการในฝัน" (held, รอสกิล): the Teams brief asks for 3 companies taken from the faculty's
   coop company database (finance major, PDF per year on the coop office's shared Drive folder), a contact check with
   each company (owner does it), database screenshots, the attached Word form, one PDF. The owner's first pick is not
   in the finance lists 2565-2569, so the owner must pick from the lists. The attached form is only in Teams
   (Reference materials), not on Drive. Owner chose (2026-12-21): บล.บัวหลวง, บล.ฟิลลิป, ทิสโก้. Waiting for the form file.
0d. Done 2026-12-22: instant drafting on approve (owner chose Sonnet; no draft without a skill). Receiver `Doc.gs`
   fires the scheduled task "LINE Bot Hub เอกสาร" (no cron, Sonnet, Sheets+Notion+Drive, runs `claude/DOC_RUNBOOK.md`);
   doc-builder returns `needs_skill` for types without a skill and RUNBOOK §8.3 holds them (`รอสกิล`). Receiver
   version 9 (same URL), setup page off, clasp credentials deleted; vault still answers. Log 00:32 doc test fire 200
   + doc-run row; Q&A token re-saved 00:34 (test 200) after the owner first pasted the doc token in the Q&A box.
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
