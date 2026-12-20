---
name: "line-bot-hub"
description: "ใช้เมื่อ WA ถามเรื่องข้อความกลุ่ม LINE ที่ผ่านมา งานจาก LINE/Classroom/Teams กำหนดส่ง สถานะงาน หรือสั่งให้ทำต่อ/ล็อกอิน Teams/ตรวจระบบ LINE Bot Hub ใช้ได้ทั้ง claude.ai และ Claude Code"
---

# LINE Bot Hub

LINE Bot Hub is WA's free automation stack. It replaced Make.com. Use this skill to answer questions about it,
to work on it, or to pick up a run from any session. Nothing about it lives in chat history: all state is in the
Sheet, Notion and this repo, so a new chat or a session after compaction can always continue.

| Piece | Where it lives | What it holds |
|---|---|---|
| Google Sheet **`LINE Bot Hub`** (WA's personal Gmail) | Drive folder `LINE Bot Hub` | `events` (every LINE message since the Make days, kept forever), `classroom`, `outbox`, `decisions`, `config`, `log` |
| Notion database **`Task Hub (LINE Bot Hub)`** | WA's workspace | One page per task (`task_key`), with status, due date, links and evidence |
| Drive folders `LINE Bot Hub/{images,docs,secure}` | personal Gmail | Private images, drafted documents, the Teams session file |
| Repo `pattiyayatra1-art/claude-skills-report`, branch `claude/laughing-hypatia-vfpa94` | GitHub (**public**) | Code and docs under `line-bot-agents/` |

The data contract is `line-bot-agents/SCHEMA.md`. In claude.ai, where the repo is not open, the column lists
below are enough.

## Hard rules

- **Never put real ids, group ids, message text, names or student numbers into the repo, an issue, a commit or
  any public place.** The repo is public. Ids are found by name (below), never written down in it.
- Never reply in a LINE group. A message to WA goes in as one row in the `outbox` tab; Apps Script sends it.
- Never press Turn in, Submit or Hand in on Teams or Classroom.
- Never invent a due date. Without a date in the source, say "ยังไม่ทราบกำหนดส่ง".
- Never print or store passwords, tokens, cookies or the Teams state file.
- Make no document until WA approves it.
- Answer WA in Thai.

## 1. Find the resources (every session)

1. Sheet: Google Drive search for a spreadsheet titled exactly `LINE Bot Hub`. If several match, use the one in
   the folder `LINE Bot Hub` and tell WA there is a duplicate.
2. Task Hub: Notion search for `Task Hub (LINE Bot Hub)`, then fetch it to get its data source
   (`collection://…`).
3. If a scheduled-task prompt carries an `IDS:` block, use those ids instead of searching.
4. If a connector is missing (claude.ai: Google Drive / Google Sheets / Notion off), say which one to turn on
   and stop. Do not guess the data.

## 2. Answer questions about past LINE messages

`events` columns: A event_id · B received_at · C source_type · D group_id · E group_name · F user_id ·
G sender_name · H msg_type · I text · J drive_file_id · K is_owner_dm · L status · M processed_at · N note.

- Rows with an event_id that starts with `make:` were imported from Make (169 messages up to Dec 2026).
  `group_name` may be blank for them; the group is then known only by `group_id`.
- `note` (after processing) reads `<TYPE>|<course>|<Thai summary>|<task_key>`, a quick index.
- `is_owner_dm = TRUE` rows are WA's own DMs to the bot. Leave them out when asked "what did the group say".

How to search:
1. Read `events!B:I` (date, group, sender, type, text). For large sheets read `events!B1:B` first and narrow by
   date, then read only the needed rows.
2. Thai has no spaces: match with several short keywords (course code, teacher's name, "สอบ", "ส่ง", date
   forms such as `15/1`, `15 ม.ค.`), not one long phrase.
3. Answer with: what was said, who said it, which group, and when (date in Thai). Quote short parts word for
   word. Say plainly if nothing matches and which words were searched.
4. Images and files: `text` is the file name only; `drive_file_id` points at the private copy. Do not describe
   an image you have not opened.

## 3. Answer questions about tasks and due dates

- Query the Task Hub data source. Open tasks are those whose `สถานะ` is not `ส่งแล้ว` or `ไม่ทำ`.
- Statuses: ใหม่ → รออนุมัติ → กำลังทำ → รอตรวจ → พร้อมส่ง → ส่งแล้ว (or ไม่ทำ / ติดปัญหา).
- `หลักฐาน` holds the quote the due date came from; give it when WA asks "where did this date come from".
- Classroom rows (`classroom` tab: item_key, kind, course_name, title, description, due_at, link,
  submission_state, …) are the raw source for Classroom work.

## 4. Do work on the system (Claude Code only)

Read `line-bot-agents/claude/RUNBOOK.md`. It is the full cycle (triage → Task Hub → Calendar → approvals →
documents → brief) and names the subagents in `.claude/agents/`.

- **Run one cycle now:** follow the RUNBOOK from §0 to §12.
- **"ล็อกอิน Teams ใหม่":** RUNBOOK §Teams re-login. The Microsoft hosts must be allowed in the environment's
  network first. Use the password only as `TEAMS_PW` for that one command, then tell WA to change it.
- **Health check:** read `config` (`last_claude_run`, `teams_session`, `owner_user_id` set or not) and the last
  20 rows of `log`; count `error` rows in `events`, `classroom` and `outbox`. Report in Thai.
- **Reset a failed row:** set its status back to `new` only when WA asks.

In claude.ai (no repo, no shell) you can do sections 1–3 and the health check. You cannot run Teams or the full
cycle there; say so and suggest Claude Code.

## 5. Resume after a lost context

1. Read `line-bot-agents/RESUME.md` (Claude Code) for the current status and the next steps.
2. In claude.ai, search Notion for the Agent Handoff page whose title starts with `LINE Bot Hub v2`. Its
   "Project knowledge: LINE Bot Hub" section has the same summary.
3. Check `config.last_claude_run` and the `log` tab to see what the last run did.
