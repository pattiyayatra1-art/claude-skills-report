---
name: "line-task-intake"
description: "ใช้เมื่อรับงานจากข้อความ LINE (เช่นอาจารย์สั่งงานในกลุ่ม หรือ WA วางข้อความมาให้) เพื่อสรุป ขออนุมัติ ลง Task Hub แล้วร่างเอกสารหลังอนุมัติ ผ่านระบบ LINE Bot Hub (ฟรี ไม่ใช้ Make)"
---

# line-task-intake (v2)

This skill takes one piece of work that came in through LINE and moves it through the pipeline:
summary, approval, Task Hub, document, handoff.

Version 2 uses **LINE Bot Hub**. Make is no longer used: the scenarios "LINE BOT C" and "Claude OA" are
retired, so never call them.

To find the Sheet `LINE Bot Hub` and the Notion database `Task Hub (LINE Bot Hub)` by name, follow skill
`line-bot-hub`, section 1. In Claude Code, the full cycle is `line-bot-agents/claude/RUNBOOK.md`.

## When to use

- WA pastes a LINE message, or a screenshot of one, and asks for help with it.
- A row in the Sheet's `events` tab is a task that needs a person's decision.
- WA asks "งานนี้ทำยังไง", "รับงานนี้", or "ร่างงานนี้ให้หน่อย" about a message from a group.

For the routine scheduled run, use the RUNBOOK, not this skill.

## Steps

1. **Read the work.** Pick out:
   - Title, course, and what has to be handed in.
   - Due date: only if the message states it. Otherwise write "ยังไม่ทราบกำหนดส่ง".
   - Links and files.
   - Whether a document must be made.

   If the message is unclear, ask WA one question before summarizing.
2. **Check for duplicates.** Query Task Hub by `task_key`. For a Sheet row the key is `line:<event_id>`; for a
   pasted message it is `manual:<yyyyMMdd>-<short title>`. Also check the title and course.
   - If the task already exists, update that page.
   - Never create a second page for the same task.
3. **Summarize and ask for approval.** Use the status block below. Ask where WA is:
   - **In chat:** ask directly ("อนุมัติ / ไม่ทำ / ไว้ก่อน").
   - **Through LINE:** append one `approval` row to the Sheet tab `outbox`.
     - Columns: `out_id, created_at, kind=approval, payload, status=pending, sent_at, error`.
     - `payload` is `{"task_key","title","summary","due_at"}`, with a Thai summary of at most 200 characters.
     - Apps Script sends the card. The button WA presses arrives in the `decisions` tab.
4. **Record the task.** Create or update the Task Hub page:
   - `งาน`, `task_key`, `แหล่ง=LINE`, `วิชา`, `กำหนดส่ง`.
   - `สถานะ`: `รออนุมัติ` when a document is needed, `ใหม่` otherwise.
   - `ต้องทำเอกสาร`, `ลิงก์ต้นทาง`, `หลักฐาน` (the quote the due date came from), `ขั้นถัดไป`.
5. **Act after the decision only.**
   - `อนุมัติ`:
     - Set `สถานะ=กำลังทำ`.
     - Draft the document. In Claude Code use subagent `doc-builder`. In claude.ai use the `docx` skill.
     - Follow WA's guide files in Drive.
     - Leave personal fields as highlighted blanks `[[กรอก: …]]`.
     - Save the file privately in Drive `LINE Bot Hub/docs`.
     - Set `ไฟล์ผลงาน=<link>` and `สถานะ=รอตรวจ`.
   - `ไม่ทำ`: set `สถานะ=ไม่ทำ`.
   - `ไว้ก่อน`: leave the status as `รออนุมัติ`.
6. **Check the result.**
   - Open the file and confirm it matches the work.
   - Check that it is not too short and that nothing was made up.
   - Check that the blanks are there.
   - If it fails, set `สถานะ=ติดปัญหา` and give the reason. Never claim success.
7. **Send it back.**
   - Through LINE: append a `text` row to `outbox` with the link and "ช่องสีเหลืองคือข้อมูลที่ต้องกรอกเอง ระบบไม่ได้กดส่งงานให้".
   - In chat: give the link.
8. **Hand off to another agent** if one has to continue. Create a page in the Notion **Agent Handoff** database
   with the task, the links, the status and the next step.

## Status block

```
[งาน] <title> (<course>)
[กำหนดส่ง] <date or ยังไม่ทราบกำหนดส่ง>
[สถานะ] รออนุมัติ / กำลังทำ / รอตรวจ / ส่งแล้ว / ไม่ทำ / ติดปัญหา
[ไฟล์] <link or ->
[ขั้นตอนถัดไป] <one line>
```

## Rules

- Answer in Thai.
- Never start a document before approval.
- Never press Turn in or Submit on Teams or Classroom. WA submits the work.
- Never reply in a LINE group. Messages go only to WA, and only through `outbox`.
- Never invent due dates, sources or content.
- Do not copy other students' personal data (names, student numbers, ID numbers) into Notion, documents or
  handoff pages.
- If a connector or tool fails, report it with the error message and do not guess the result.
