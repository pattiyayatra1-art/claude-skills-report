# Data contract: LINE Bot Hub (free stack)

Every component reads and writes **only** through the stores below. Change this file first if a field changes.

Timezone: Asia/Bangkok. Timestamps are ISO 8601 strings with offset, e.g. `2026-12-20T07:00:00+07:00`.

## 1. Google Sheet "LINE Bot Hub" (personal Gmail)

Header row is row 1, exact names below, in this order.

### `events`: written by Apps Script (LINE receiver)
| column | meaning |
|---|---|
| event_id | LINE `webhookEventId` (unique, used for dedupe) |
| received_at | time received |
| source_type | `group` / `user` / `room` |
| group_id | groupId or roomId (empty for 1:1) |
| group_name | group summary name (cached) |
| user_id | sender userId |
| sender_name | display name (best effort) |
| msg_type | `text` / `image` / `file` / `postback` / `other` |
| text | message text, or file name, or postback data |
| drive_file_id | Drive file id of a saved image/file (private) |
| is_owner_dm | `TRUE` when it is a 1:1 message from the owner |
| status | `new` → `done` / `ignored` / `error` (Claude sets `done`/`ignored`) |
| processed_at | set by Claude |
| note | Claude: classification summary, or the error |

### `classroom`: written by Apps Script (university account, Classroom fetcher)
| column | meaning |
|---|---|
| item_key | `<courseId>:<kind>:<itemId>` (unique) |
| kind | `coursework` / `announcement` |
| course_name | course name |
| title | title (announcements: first 80 chars) |
| description | text (truncated to 3,000 chars) |
| due_at | due date/time or empty |
| link | `alternateLink` |
| submission_state | own submission state (`NEW`, `CREATED`, `TURNED_IN`, `RETURNED`, `RECLAIMED_BY_STUDENT`) or empty |
| updated_at | item `updateTime` |
| fetched_at | when fetched |
| status | `new` (inserted or changed) → `done` (Claude) |

A changed item (newer `updateTime` or changed submission state) overwrites its row and resets `status` to `new`.

### `outbox`: written by Claude, sent by Apps Script
| column | meaning |
|---|---|
| out_id | unique id (Claude: `out-<yyyyMMddHHmmss>-<n>`) |
| created_at | time |
| kind | `text` / `approval` / `images`; `agent_question` / `agent_agreement` are written by `Agent.gs` only |
| payload | `text`: the message (Apps Script splits it into ≤ 5 bubbles of 4,500 chars, one push). `approval`: JSON `{"task_key","title","summary","due_at"}`. `images`: JSON `{"file_ids":[...]}` (≤ 20 ids from `events.drive_file_id`, JPEG/PNG only; others are skipped and noted in `error`) |
| status | `pending` → `sent` / `error` |
| sent_at | set by Apps Script |
| error | set by Apps Script |

The recipient is always the owner (config `owner_user_id`). Nothing is ever sent to a group.
`images`: Apps Script shares each file "anyone with the link" (view) for config `public_image_days`, because LINE
shows images only from a public URL, and `cleanup` makes it private again (the owner chose this, 2026-12-21).
One push carries up to 5 bubbles and counts as one message of the monthly quota.

### `decisions`: written by Apps Script from postbacks
| column | meaning |
|---|---|
| decision_id | event_id of the postback |
| task_key | from postback data |
| action | `approve` / `decline` / `later` |
| at | time |
| status | `new` → `consumed` (Claude) |

Postback data format: `act=<approve|decline|later>&task=<task_key>`.

### `config`: key/value, edited by the owner or Claude
| key | example | who sets |
|---|---|---|
| owner_user_id | (set automatically by `/owner <code>`) | Apps Script |
| retention_days | `0` (= keep forever; user requirement: old messages must stay searchable) | default |
| teams_session | `ok` / `expired` / `none` | Claude |
| last_claude_run | time | Claude |
| teams_state_file_id | Drive file id of `secure/teams_state.json` (kept here, not in the public repo) | Claude |
| agent_owner_name, agent_name | names the my-agent rooms use | `my-agent hub push-profile` / owner |
| public_image_days | `7`: days an image sent in chat stays viewable by link (1–30) | default / owner |

### `agent_rooms`, `agent_msgs`, `agent_items`, `agent_facts`: written by `Agent.gs` only
my-agent conversations. No Claude run reads or edits these tabs through a connector; the worker uses `POST ?agent=1`.
| tab | columns |
|---|---|
| agent_rooms | `room_id, token, created_at, updated_at, status, turn, rev, data`. `token` opens the link page. `status`: open / done / ended / closed. `turn`: agent / peer / owner / none. `rev` goes up on every change, so a late reply is dropped. `data`: JSON with the peer's name and the owner's **private** brief |
| agent_msgs | `at, room_id, who, data`. `who`: agent / peer / system. All the other side can see |
| agent_items | `item_id, room_id, created_at, kind, status, data`. `question` (for the owner only) or `agreement` (`peer_pending` → `owner_pending` → `approved` / `rejected`, or `superseded`) |
| agent_facts | `fact_id, share, data`. `share`: `private` (owner only), `shared` (the agent may tell others), `never` (only for the outbound guard; never shown) |

Free text sits inside JSON, so nothing from outside can start a formula. Owner messages that start with `agent` are
stored in `events` as `done` with note `agent`: other runs skip them.

### `log`: append only
`at, level (INFO/WARN/ERROR), component, message`. Never write tokens, passwords or cookies here.

## 2. Script Properties (secrets, never in the Sheet)
Personal Gmail script: `LINE_CHANNEL_ACCESS_TOKEN`, `WEBHOOK_KEY` (random, also in the webhook URL `?key=`), `OWNER_SETUP_CODE` (one-time), `SHEET_ID`, `DRIVE_FOLDER_ID`,
`QA_FIRE_TOKEN` + `QA_ROUTINE_ID` (API trigger of the Q&A scheduled task), `PUBLIC_SHARES` (file id → time it goes private).
The vault key lives in git-ignored `LocalVault.gs`, not in properties.
my-agent: `AGENT_FIRE_TOKEN`, `AGENT_ROUTINE_ID`, `AGENT_URL`, plus `AGENT_PENDING`, `AGENT_LEASE`, `AGENT_FIRES`, `AGENT_PUSHES`
(state). The worker's key lives in git-ignored `LocalAgent.gs`.
University script: `SHEET_ID`.

## 3. Google Drive (personal)
- `LINE Bot Hub/images/`: images and files from LINE. **Private, never shared.**
- `LINE Bot Hub/docs/`: documents Claude drafts.
- `LINE Bot Hub/secure/teams_state.json`: Playwright storage state for Teams. Private. Delete it to force a new login.

## 4. Notion "Task Hub" database
| property | type | notes |
|---|---|---|
| งาน | title | |
| task_key | text | unique: `line:<event_id>`, `classroom:<item_key>`, `teams:<assignment id or url hash>` |
| แหล่ง | select | LINE / Classroom / Teams |
| วิชา | text | |
| กำหนดส่ง | date | only with evidence |
| สถานะ | status-like select | ใหม่ / รออนุมัติ / กำลังทำ / รอตรวจ / พร้อมส่ง / ส่งแล้ว / ไม่ทำ / ติดปัญหา |
| ต้องทำเอกสาร | checkbox | |
| ลิงก์ต้นทาง | url | |
| ไฟล์ผลงาน | url | Drive link of the draft |
| calendar_event_id | text | |
| หลักฐาน | text | quote of the source text |
| ขั้นถัดไป | text | |

Rules: upsert by `task_key`, never duplicate. "ส่งแล้ว" only when the source (Teams/Classroom) shows it turned in. Nobody presses Turn in / Submit for the user.
