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
| Notion `Task Hub (LINE Bot Hub)` | Created, empty |
| Apps Script code (receiver + Classroom) | Written. `node --test tests/*.test.js` passes 24/24 |
| Teams fetcher | Written. `node test/run_tests.js` passes 10/10 offline. Never run against the real Teams site |
| Subagents `.claude/agents/*` + RUNBOOK + trigger prompt | Written |
| Owner deploys Apps Script (SETUP_TH.md steps 1–6) | **Waiting for the owner** |
| Scheduled task 4 runs a day | **Not created.** Create it after the deploy (step 7) |
| Microsoft hosts in the network allowlist + first Teams login | **Not done** (step 8) |
| Make scenarios off, Make Core cancelled before 2027-01-19 | **Owner, after 1–2 days on the new system** |

## Next steps (in order)

1. When the owner says the deploy is done, check the Sheet:
   - `config.owner_user_id` is non-empty.
   - New rows (not `make:`) appear in `events`.
   - `log` has no ERROR rows.
   - The `classroom` tab has rows.
2. Create the scheduled task:
   - Prompt: `claude/TRIGGER_PROMPT.md`, with the private `IDS:` block appended. Find the ids by name; never
     commit them.
   - Schedule: `CRON_TZ=Asia/Bangkok`, 4 runs a day at 07, 12, 17 and 21, with jittered minutes.
   - A fresh session per run.
   - Connectors: Google Sheets, Google Drive, Google Calendar and Notion.
3. Teams:
   - Propose adding the Microsoft login and Teams hosts to the environment with `update_environment`.
   - Run the RUNBOOK's Teams re-login.
   - Then do one real `teams_fetch.js` run. Fix the selectors if the real page differs from the fixtures.
4. Run one cycle by hand and check what it changed:
   - The Notion Task Hub.
   - Google Calendar.
   - The `outbox` tab.
5. Tell the owner to turn off Make and cancel Make Core.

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
