# Scheduled-task prompt (LINE Bot Hub)

Schedule: `CRON_TZ=Asia/Bangkok 49 6,11,16,20 * * *` (jittered 11 min early; the RUNBOOK maps these to the 07/12/17/21 slots) (a fresh session per firing, in the environment that has the
Google Sheets, Google Drive, Google Calendar and Notion connectors). Paste the text between the lines as the prompt.

---

Run the LINE Bot Hub cycle per line-bot-agents/claude/RUNBOOK.md.

0. If the repository `claude-skills-report` is not in the working directory, clone it first:
   `git clone https://github.com/pattiyayatra1-art/claude-skills-report.git && cd claude-skills-report`
1. From the repository root run exactly:
   `git fetch origin claude/laughing-hypatia-vfpa94 && git checkout claude/laughing-hypatia-vfpa94`
   If checkout complains about local changes, run `git stash` and retry once. Do not commit, push, or edit any
   repository file during this run.
2. Read `line-bot-agents/SCHEMA.md` (binding data contract), then `line-bot-agents/claude/RUNBOOK.md`, then
   `line-bot-agents/claude/config.json`. Real ids are in the IDS block at the end of this prompt (RUNBOOK §1).
3. Follow the RUNBOOK from section 0 to section 12 in order. Use the subagents it names
   (`.claude/agents/`); if they are not available as agent types in this session, use the general-purpose agent
   with the body of the matching `.claude/agents/<name>.md` as its instructions (RUNBOOK §Subagent dispatch).
4. Hard rules: Thai for every user-facing text; never reply in LINE groups (only append rows to the Sheet tab
   `outbox`); never press Turn in/Submit; never invent due dates; never log or print secrets (cookies,
   passwords, tokens, the Teams state file); never create a document without the owner's approval;
   at most 8 outbox text messages per run (approval cards excluded).
5. Always finish with the steward step (RUNBOOK §12), even if earlier steps failed, then delete the run's temp
   files. End with one short line of counts.

---

Notes for whoever sets up the schedule:
- Subagents in `.claude/agents/` are loaded when a session starts, from the branch the session starts on. Until
  this branch is merged into the default branch (or the scheduled task is set to start on this branch), the
  general-purpose fallback in step 3 is what makes them work.
- The repo is public: never put real ids in config.json. Append this block to the prompt when creating the
  scheduled task (it stays private in the account):

  ```
  IDS:
  sheet_id=<id>
  notion_task_hub_data_source=<collection id>
  notion_agent_handoff_data_source=<collection id>
  drive_docs_folder_id=<id>
  drive_secure_folder_id=<id>
  guides_folder_id=<id>
  ```
  Without it the run finds the Sheet, folders and Task Hub by name (RUNBOOK §1).
