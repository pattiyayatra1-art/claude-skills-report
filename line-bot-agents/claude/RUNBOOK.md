# LINE Bot Hub — Claude Code cycle RUNBOOK

You are the **orchestrator** of one scheduled run (07:00 or 17:00 Asia/Bangkok; the slot list is `settings` in config.json).
The binding data contract is `line-bot-agents/SCHEMA.md`. Read it before step 1, every run. If this
runbook and SCHEMA disagree, SCHEMA wins.

You never send LINE messages. You only append rows to the Sheet tab `outbox`; Apps Script sends them
to the owner. Nothing ever goes to a group.

---

## 0. Hard rules (apply to every step and every subagent)

1. **User-facing text is Thai** (outbox texts, Notion task titles/notes, brief, answers). Call the owner by
   `config.owner_name`. Internal notes in `events.note`, `log` and JSON may be English.
2. **Never reply in groups.** Every outbox row goes to the owner only (Apps Script enforces this too).
3. **Never press Turn in / Submit / Hand in** on Teams or Classroom, never "Undo turn in". Read-only.
   Status "ส่งแล้ว" is set only when the source itself shows Turned in / TURNED_IN / Returned.
4. **Never invent due dates.** `กำหนดส่ง` / `due_at` only with evidence: an explicit date in the source text,
   a Classroom `due_at`, or a parsed Teams due text. Otherwise null, and say "ยังไม่ทราบกำหนดส่ง".
5. **Never log or print secrets**: no passwords, LINE tokens, cookies, storage-state contents, webhook keys.
   Do not `cat` the Teams state file. Do not paste it into `log`, Notion, outbox or your final message.
6. **Ask approval before creating any document.** A doc is built only for a task whose Notion `สถานะ` became
   `กำลังทำ` through an `approve` decision (step 8). Never create docs on your own initiative.
7. **Outbox budget**: at most `settings.max_outbox_text_per_run` (8) `text` rows per run. `approval` rows do
   not count. When over budget, merge messages into one text (≤ 4,500 chars) rather than dropping
   urgent items; drop/defer the least important (news) first.
8. **Group news is never pushed one by one.** NEWS goes into the next 07:00 brief.
   **Urgent** = TASK/EVENT not turned in whose `due_at` is within `settings.urgent_hours` (48 h) → push now
   (rule in step 9).
9. Never commit, push, or edit repository files during a run. Temp files go under `$TMPDIR/linebot-run/`
   and are deleted at the end.
10. If a connector call fails, follow §Idempotency: mark that row `error` with a note and continue.

---

## 1. Load config and determine the slot

1. Read `line-bot-agents/claude/config.json` for `settings`, `calendar_id`, `owner_name`, `timezone`. The repo is
   public, so every id there is `"FROM_PROMPT"`. Take the real ids from the `IDS:` block of the scheduled-task
   prompt (keys `sheet_id`, `notion_task_hub_data_source`, `notion_agent_handoff_data_source`,
   `drive_docs_folder_id`, `drive_secure_folder_id`, `guides_folder_id`, `vault_url`, `vault_key`).
   `vault_url`/`vault_key` reach the Teams session vault (step 3B); treat the key like a password: never print it,
   log it, put it in a Sheet, Notion, a message or a file other than the one curl config below. For any id still missing, look it up by
   name: Sheet = Drive file titled exactly `LINE Bot Hub` (mimeType spreadsheet); docs/secure = folders `docs`,
   `secure` inside the Drive folder `LINE Bot Hub`; Task Hub = Notion data source titled `Task Hub (LINE Bot Hub)`.
   `teams_state_file_id` lives in the Sheet `config` tab (key `teams_state_file_id`), not in the repo.
   If `sheet_id`, `notion_task_hub_data_source` or `drive_docs_folder_id` still cannot be resolved: stop the run,
   write nothing, and end with "LINE Bot Hub: ids not resolved (<keys>)". Never print or commit the ids.
2. `NOW=$(TZ=Asia/Bangkok date +%Y-%m-%dT%H:%M:%S+07:00)`; weekday = `TZ=Asia/Bangkok date +%a`.
3. Slot by local hour: 05–09 → `07:00`; 10–14 → `12:00`; 15–18 → `17:00`; 19–04 → `21:00`.
   Flags: `IS_BRIEF` = slot 07:00. `IS_TEAMS` = slot in `settings.teams_slots`.
   `IS_WEEKLY` = weekday and slot match `settings.weekly_health_slot` (Sun 17:00).
4. `mkdir -p "$TMPDIR/linebot-run" && chmod 700 "$TMPDIR/linebot-run"` (use `/tmp` if `TMPDIR` is unset).
   If `vault_url`/`vault_key` are known, write the curl config once (step 3B and the qa-agent use it):
   `umask 077; printf 'url = "%s?vault=%s"\n' "<vault_url>" "<vault_key>" > "$TMPDIR/linebot-run/vault.curl"`.
5. Start an in-memory run summary: `{slot, started_at, counts:{}, errors:[], outbox:[]}`.

## 2. Read the Sheet (Google Sheets connector, `sheet_id`)

Column letters (from SCHEMA):
- `events` A event_id · B received_at · C source_type · D group_id · E group_name · F user_id · G sender_name ·
  H msg_type · I text · J drive_file_id · K is_owner_dm · **L status · M processed_at · N note**
- `classroom` A item_key · B kind · C course_name · D title · E description · F due_at · G link ·
  H submission_state · I updated_at · J fetched_at · **K status**
- `outbox` A out_id · B created_at · C kind · D payload · E status · F sent_at · G error
- `decisions` A decision_id · B task_key · C action · D at · **E status**
- `config` A key · B value
- `log` A at · B level · C component · D message

Steps:
1. `config!A1:B` → map. Note `teams_session`, `last_claude_run` (if empty use NOW − 6 h) and the row
   number of each key (needed for writes).
2. `events!L1:L` (status column only) → row numbers whose status is `new`. Take the first
   `max_events_per_run` (oldest first); then read those rows `events!A{r}:N{r}` (group contiguous rows into
   one range).
3. Same for `classroom!K1:K` → rows `new` (first `max_classroom_per_run`) → `classroom!A{r}:K{r}`.
4. `decisions!A1:E` → rows with status `new`.
5. `outbox!A1:E` → keep rows whose `created_at` is within the last 48 h (used for de-duplication).
6. Pre-sort events (no model needed):
   - `msg_type = postback` → status `ignored`, note `postback→decisions` (Apps Script already wrote decisions).
   - `msg_type = other` with empty text → `ignored`.
   - everything else (group/room/owner DM text, image, file) → triage batch.
   Text of images/files is the file name; triage must not guess image contents.

## 3. Parallel fetch (one message, several Agent calls)

Launch together:
- **A. `task-registry`**, mode `list_open` → compact list of open tasks
  (`สถานะ` not in ส่งแล้ว/ไม่ทำ) `{task_key, title, course, due_at, status, calendar_event_id, needs_doc, file_url}`.
- **B. Teams** (only if `IS_TEAMS` and Sheet `config.teams_state_file_id` is non-empty and `config.teams_session` ≠ `expired`):
  Needs `vault_url` and `vault_key` from the IDS block; without them log WARN "teams-fetch skipped: no vault" and
  skip B. Never fetch the state with a Drive connector tool: those return the cookies into the conversation.
  1. Download straight to disk with curl, never displaying it:
     ```bash
     D="$TMPDIR/linebot-run"   # vault.curl was written in step 1.4; the key stays out of argv and logs
     curl -sSL --max-time 60 -K "$D/vault.curl" -o "$D/teams_state.json"
     node -e 'let j;try{j=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))}catch(e){console.log("BAD not_json");process.exit(1)}
       if(!j||!Array.isArray(j.cookies)){console.log("BAD",String((j&&j.error)||"shape").slice(0,20));process.exit(1)} console.log("STATE_OK")' "$D/teams_state.json"
     ```
     The check prints only `STATE_OK` or `BAD <error code>`. `BAD` or a non-JSON answer (e.g. `Not found` = wrong key)
     → log WARN "teams-fetch skipped: vault <code>", keep `teams_session` unchanged, skip the rest of B.
  2. Agent **`teams-fetcher`** with `{state_path:"$D/teams_state.json", out_path:"$D/teams_out.json", url: settings.teams_url}`.
  3. Result `ok` → push the refreshed state back (curl turns the POST into a GET on Apps Script's 302; that is right,
     the save already happened) and check the answer is exactly `{"ok":true}`:
     ```bash
     curl -sSL --max-time 60 -K "$D/vault.curl" -H 'Content-Type: application/json' --data-binary @"$D/teams_state.json"
     ```
     Anything else → log WARN "vault save failed: <answer if it is a short {"error":…} JSON, else 'unexpected'>".
     Set `config.teams_session = ok`. Teams items join the triage batch as `teams:<id>`.
  4. Result `session_expired` → `config.teams_session = expired`; queue ONE Thai text (only if it was not already
     `expired`): "เซสชัน Teams หมดอายุ วาช่วยเปิดแชท Claude แล้วพิมพ์ 'ล็อกอิน Teams ใหม่' ได้เลย ระหว่างนี้ระบบยังเก็บงานจาก LINE และ Classroom ตามปกติ".
  5. Result `error` → log WARN with the reason (no state content), keep `teams_session` unchanged, continue.
  6. Delete `teams_state.json`, `teams_out.json` and `vault.curl` at the end of the run (step 12) whatever happened.
  If `teams_session = expired`, skip B entirely; the brief keeps reminding.

## 4. Triage

If the batch (events + classroom + teams) is empty, skip to step 7.
Write the batch to `$TMPDIR/linebot-run/triage_in.json` and call **`line-triage`** once (split into chunks of
≤ 40 items if larger, run chunks in parallel). Input contract is in `.claude/agents/line-triage.md`; give it
`now`, `owner_name`, the open-task list from 3A, and the items:
- events: `{ref:"events:<row>", source:"LINE", key:event_id, at:received_at, group_name, sender_name, is_owner_dm, msg_type, text}`
- classroom: `{ref:"classroom:<row>", source:"Classroom", key:item_key, kind, course_name, title, description, due_at, link, submission_state}`
- teams: `{ref:"teams:<id>", source:"Teams", key:id, title, class_name, due_text, due_at, status, url}`

Post-process each result (you, not a model):
- `confidence < triage_min_confidence` and type TASK/EVENT → keep as TASK/EVENT but no urgent push, no approval;
  `ขั้นถัดไป` = "ตรวจสอบ: ระบบไม่แน่ใจ" and list it in the next brief.
- Validate `due_at`: must be null or ISO with offset, and for LINE items the `evidence` quote must contain a
  date/time expression. Otherwise set null.
- `urgent` is recomputed here: `due_at` within 48 h of NOW and not turned in.

## 5. Register tasks (Notion Task Hub)

Call **`task-registry`** mode `upsert` with every TASK and EVENT (and Teams/Classroom items even when only
their status changed). Mapping:
- `task_key`: `line:<event_id>`, `classroom:<item_key>`, `teams:<id>`; if `duplicate_of` is set, upsert into that
  key instead (append the new evidence, fill `กำหนดส่ง` only if it was empty and the new evidence is explicit).
- **Stale rule** (added 2026-12-21 after the first live run): a task whose `due_at` is more than
  `settings.stale_after_days` (30) days in the past and not turned in is probably from an earlier term. Create it
  as `ใหม่` even if `needs_doc`, send no approval card or urgent push, and list it only as a count in the brief
  ("งานเก่าเลยกำหนดเกิน 30 วัน N งาน: ดูใน Notion"). It gets an approval card only if the owner moves it to
  `รออนุมัติ` or asks in LINE.
- `สถานะ`: new task → `ใหม่`; new task with `needs_doc` and confidence ok (and not stale) → `รออนุมัติ`;
  source shows Turned in/TURNED_IN/Returned → `ส่งแล้ว`; otherwise keep the existing status.
- `แหล่ง`, `วิชา`, `กำหนดส่ง`, `ต้องทำเอกสาร`, `ลิงก์ต้นทาง`, `หลักฐาน` (evidence quote), `ขั้นถัดไป`.
It returns `[{task_key, page_id, action: created|updated|unchanged, status, due_at, calendar_event_id, error?}]`.

Mark source rows: TASK/EVENT/NEWS/QUESTION → `done`; IGNORE → `ignored`; per-item failure → `error`.
`events.note` format (used by the brief): `<TYPE>|<course or ->|<Thai one-line summary ≤ 120 chars>|<task_key or ->`.

## 6. Approvals to send

For each task that this run moved to `รออนุมัติ` (created now, or needs_doc newly true), unless an `approval`
row for the same `task_key` exists in the last-48 h outbox: queue an `approval` row with payload JSON
`{"task_key","title","summary","due_at"}` (summary Thai ≤ 200 chars, due_at or null).

## 7. Parallel work (one message)

Launch together, each only if it has input:
- **`calendar-agent`** with tasks that have `due_at` and (`calendar_event_id` empty or due changed) and status not
  in ส่งแล้ว/ไม่ทำ. Returns `[{task_key, calendar_event_id, action}]`.
- **`qa-agent`** with owner-DM items typed QUESTION (`{ref, question, at}`), plus `sheet_id`,
  `notion_task_hub_data_source`, `vault_curl`. Usually the instant Q&A run (claude/QA_RUNBOOK.md) has already
  answered them (status `done`), so this is only for leftovers. Returns `answers` → per answer one outbox `text`
  row (prefix "ตอบคำถาม: <first 40 chars of question>\n") and, if `image_ids`, one `images` row
  `{"file_ids":[...]}` right after it.
- **Decisions** (step 8) and **doc-builder** (step 8.3).

Then one `task-registry` call mode `patch` to store `calendar_event_id`s and doc links returned above.

## 8. Decisions and documents

1. For each `decisions` row `new`, by `action`:
   - `approve` → task-registry patch `สถานะ = กำลังทำ`, `ขั้นถัดไป = "รอสร้างเอกสาร"`.
   - `decline` → `สถานะ = ไม่ทำ`.
   - `later` → keep `รออนุมัติ`; it appears in the next brief (no new approval card).
   - unknown task_key → note in log WARN.
   After the Notion write succeeds set the decision row `E = consumed`.
2. Doc queue = open tasks with `สถานะ = กำลังทำ`, `ต้องทำเอกสาร = true`, empty `ไฟล์ผลงาน`
   (from 3A plus the ones approved just now). Skip any task whose `ขั้นถัดไป` starts with `รอสกิล`: the owner
   is building a skill for that document type with Claude in chat, so do not draft it and do not change it. Also skip a task whose `ขั้นถัดไป` starts with `กำลังร่าง` and whose
   time in it is less than 60 minutes old: the instant doc run (`DOC_RUNBOOK.md`) is drafting it. Sort by `due_at`
   (nulls last). Take `max_docs_per_run` (2). Before calling doc-builder for a task, patch
   `ขั้นถัดไป = "กำลังร่าง <NOW>"` (the claim), so the other run skips it.
3. For each, call **`doc-builder`** (they may run in parallel) with
   `{task_key, title, course, due_at, evidence, source_link, notes, guides_folder_id, drive_docs_folder_id, owner_name}`.
   - success → patch `ไฟล์ผลงาน = <link>`, `สถานะ = รอตรวจ`, `ขั้นถัดไป = "วาตรวจและกรอกช่องสีเหลือง แล้วส่งเอง"`;
     queue text "ร่างเอกสาร <title> เสร็จแล้ว: <link>\n(PDF: <pdf_link>, only when doc-builder returned one)\nช่องสีเหลืองคือข้อมูลส่วนตัวที่ต้องกรอกเอง ระบบไม่ได้กดส่งงานให้".
   - failure 1st time → `ขั้นถัดไป = "doc_retry: <reason ≤ 80 chars>"` (stays กำลังทำ, retried next run).
   - failure when `ขั้นถัดไป` already starts with `doc_retry` → `สถานะ = ติดปัญหา`, include in steward errors.
   - `needs_skill` → no draft (owner rule: a document type without a skill is not drafted). Patch
     `ขั้นถัดไป = "รอสกิล: <doc_type> (สร้างสกิลกับ Claude ในแชทก่อน)"` (stays กำลังทำ) and queue text
     "งาน <title> ยังไม่มีสกิลสำหรับ <doc_type> ระบบจึงยังไม่ร่าง พักไว้ก่อน\nบอก Claude ในแชทว่า \"สร้างสกิล <doc_type>\" แล้วจะร่างให้".
     The hold rule in step 2 keeps it out of later runs.

## 9. Urgent pushes and answers

Urgent = task with `due_at` not null, not ส่งแล้ว/ไม่ทำ, confidence ok, and either
(a) created in this run with `due_at − NOW ≤ 48 h`, or
(b) existing task whose `due_at − 48 h` falls in `(last_claude_run, NOW]` (just entered the window).
This is stateless and idempotent across runs. One text per urgent task:
"ด่วน: <title> (<course>) ส่ง <วัน d MMM HH:mm> เหลือ <n> ชม.\n<source link>" (Thai date, Buddhist year not needed).
If more than 3 urgent tasks, merge them into one text.

Order of text rows when trimming to budget: urgent → answers → doc-ready → Teams expired → steward error.

## 10. Daily brief (only when `IS_BRIEF`)

One text, ≤ 4,500 chars, Thai, sections omitted when empty:
1. "สวัสดีตอนเช้า <owner_name>" + date.
2. **ใกล้กำหนด 7 วัน**: open tasks by due date: `• <วัน dd/MM HH:mm> <title> (<วิชา>) [<สถานะ>]`.
3. **งานใหม่ตั้งแต่เมื่อวาน**: tasks created in the last 24 h.
4. **ข่าวจากกลุ่ม**: read `events!L1:N` and summarise rows with `processed_at` in the last 24 h whose note starts
   `NEWS|` or `EVENT|` — group by course/group, ≤ 8 bullets total, no duplicates.
5. **รออนุมัติ / ระบบไม่แน่ใจ**: tasks in รออนุมัติ (including `later`) and low-confidence ones.
6. **สถานะระบบ**: Teams session expired reminder; count of `error` rows if any.
The brief counts as one text row.

## 11. Write results back

0. **No owner yet:** if `config.owner_user_id` is empty (Apps Script deployed but `/owner` not sent, or not
   deployed at all), append NO outbox rows this run. Tasks, Calendar and row statuses are still written. Add
   `outbox skipped: owner_user_id empty (<n> rows)` to the steward summary. This prevents a backlog of briefs
   being pushed all at once when the owner is set later.
1. Append all queued outbox rows in ONE `append_values` call to `outbox!A:G`:
   `out_id = out-<yyyyMMddHHmmss>-<n>` (n = 1..k in this run), `created_at = NOW`, `kind`, `payload`,
   `status = pending`, empty F, G. Before appending, drop any row whose `kind+payload` already exists in the
   last-48 h outbox (crash-replay protection).
2. Update `events` L:N and `classroom` K for every processed row (contiguous rows in one range):
   `status`, `processed_at = NOW`, `note`.
3. Update `decisions` E for consumed rows; `config` B for `teams_session` if changed.

## 12. Steward (always last, even after failures)

Call **`line-steward`** with the run summary:
`{slot, started_at, finished_at, is_weekly, counts:{events, classroom, teams, tasks_created, tasks_updated, approvals,
texts, docs, calendar}, errors:[{component, ref, message}], teams_session, outbox_queued}`.
It appends to `log`, writes `config.last_claude_run = started_at` (start time, so the next urgent window has no
gap), queues one error text if needed, and on `IS_WEEKLY` writes the health page to Notion Agent Handoff.
Then `rm -rf "$TMPDIR/linebot-run"`.

Final message of the session (not sent anywhere): one short English line with the counts.

---

## Idempotency

- **Upsert by `task_key`** — never create a Notion page without first querying the key. Calendar events are
  found by `calendar_event_id`, else by the marker `task_key: <key>` in the event description.
- **Mark rows only after success.** A source row becomes `done`/`ignored` only after its Notion/Calendar writes
  succeeded. Decisions become `consumed` only after the Notion status write.
- **On failure**: set that row `status = error`, `note = "<component>: <short reason>"` (no secrets), add to
  `errors`, and continue with the next item. `error` rows are not retried automatically; the owner (or a chat
  session) resets them to `new`.
- **Outbox replay guard**: identical `kind+payload` within 48 h is never appended twice. Approval cards are
  never re-sent for a task_key that has one in the last 48 h.
- **Urgent window** uses `(last_claude_run, NOW]`, so a re-run after a crash at most re-sends what the replay guard
  then removes.
- Re-running the whole cycle on the same input must produce no new pages, events or messages.

## Subagent dispatch

Subagents live in `.claude/agents/*.md`. If the Agent tool does not list them (they are loaded when the session
starts, and this branch may have been checked out after start), use the `general-purpose` subagent and pass the
body of the matching `.claude/agents/<name>.md` as the first part of its prompt, followed by the input JSON.
Always ask subagents for JSON only, and validate it (parse; on failure retry once with "return valid JSON only").

| name | when | model |
|---|---|---|
| line-triage | step 4 | sonnet |
| task-registry | steps 3A, 5, 7, 8 | sonnet |
| calendar-agent | step 7 | sonnet |
| qa-agent | step 7 | sonnet |
| doc-builder | step 8 | inherit |
| teams-fetcher | step 3B | sonnet |
| line-steward | step 12 | sonnet |

## Teams re-login (chat session only, never in the scheduled run)

When the owner asks in chat to log in again:
1. `cd line-bot-agents/teams && TEAMS_PW='<password typed by the owner>' node teams_login.js --email <email> --state "$TMPDIR/teams_state.json" --mfa-wait 300`
   (add `--net-log` to print failed requests if the sign-in page stalls)
   — pass the password only as that one command's environment; never write it to a file, log or memory, and do not
   repeat it back.
2. Relay `MFA_NUMBER nn` to the owner immediately (they approve in Authenticator within 120 s).
   `MFA_CODE_REQUIRED` → re-run with `--otc-file <path>` in the background and write the code the owner gives to
   that path. Exit 2 = wrong password, 3 = MFA timeout, 4 = unknown page (look at the screenshot).
3. Exit 0 → save the state without it passing through the conversation: if `vault_url`/`vault_key` are known,
   POST it with the step-3B curl command and expect `{"ok":true}`; otherwise upload it with
   `mcp__Google_Drive__create_file` using the file reference `sha256:<hash>:<absolute path>` (never paste content)
   into `drive_secure_folder_id` and write the new id to Sheet `config` key `teams_state_file_id`.
   Set `config.teams_session = ok`, delete the local file.
