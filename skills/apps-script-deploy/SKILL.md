---
name: "apps-script-deploy"
description: "ใช้เมื่อต้องติดตั้ง อัปเดต หรือ deploy Google Apps Script (เว็บแอป webhook, สคริปต์ผูกกับ Sheet, ตัวดึงข้อมูลตั้งเวลา) จากเซสชัน Claude Code บนคลาวด์ด้วย clasp โดยให้ WA กดอนุญาตบนมือถือ ใส่ secret เองในหน้าติดตั้ง แล้วลบสิทธิ์ทิ้งเมื่อเสร็จ รวมถึงทำ vault ให้รอบอัตโนมัติย้ายไฟล์ลับ (เช่นคุกกี้ล็อกอิน) ด้วย curl โดยไม่ผ่านแชท"
---

# Apps Script deploy from a cloud session

Use this to install or update a Google Apps Script project for WA from Claude Code on the web. WA only has a
phone, so every step WA does is a link to open and a button to press. Claude does the rest with clasp.

Worked example in this repo: `line-bot-agents/apps-script/line-receiver/` (`SetupPage.gs` and its tests).

## Rules

- Ask before starting. WA chooses the account, what is in scope, and whether a live switch (like a webhook)
  happens now or after WA confirms in chat.
- Secrets (API tokens, channel tokens, passwords) never pass through chat. WA pastes them on a setup page
  that the script serves.
- Ids, deployment ids, setup codes and `Local.gs` never go into a public repo. The repo's `.gitignore` already
  ignores `**/Local.gs`. Work in a scratch dir, not in the repo.
- When done: delete `~/.clasprc.json`, the PKCE state and the scratch dir. Turn the setup page off. Tell WA how to
  revoke clasp: myaccount.google.com → Security → Third-party apps with account access → clasp.
- Never claim a step worked without reading the result (Sheet `log` tab, HTTP status, the page text).

## 0. Preconditions (check, don't assume)

| Need | How |
|---|---|
| clasp 3 | `npm i -g @google/clasp` if `clasp --version` fails |
| Network | `oauth2.googleapis.com` and `script.googleapis.com` (under `*.googleapis.com`). To test the web app: `script.google.com` and `script.googleusercontent.com`. If the proxy blocks them, call `update_environment` with exactly those hosts |
| Apps Script API on for WA's account | WA opens https://script.google.com/home/usersettings and turns **Google Apps Script API** on. Without it `clasp create` fails with "User has not enabled the Apps Script API" |
| University / Workspace accounts | The admin may block clasp ("This app is blocked") or the Apps Script API. If so, stop and offer the manual path: WA pastes the files in the editor |

## 1. Log in (restart-safe)

`clasp login --no-localhost` keeps the PKCE verifier in a running process. A container restart loses it and the
code WA pastes becomes useless. Use the bundled script instead; it keeps the verifier in a file.

```bash
S=<scratch>/clasp; mkdir -p $S && chmod 700 $S
CLASP_PKCE_DIR=$S node skills/apps-script-deploy/scripts/clasp_pkce_login.mjs start   # prints the URL
```

Tell WA, in Thai:

1. Open the link with the right Google account and press **Allow** on every item.
2. The page then shows "This site can't be reached" (localhost). That is expected.
3. Copy the whole address-bar URL, which starts with `http://localhost:8888/?state=`, and paste it in chat.

```bash
CLASP_PKCE_DIR=$S node skills/apps-script-deploy/scripts/clasp_pkce_login.mjs finish '<pasted url>'
clasp show-authorized-user     # confirms the account
```

- `STATE_MISMATCH` means WA pasted a URL from an older link. Run `start` again.
- Always check the account that `show-authorized-user` prints. WA often has several Google accounts on the
  phone and taps the default one, usually personal Gmail, by mistake. If it is the wrong account:
  1. Run `rm ~/.clasprc.json` and then `start` again.
  2. Tell WA which account to pick: on the account chooser, tap **Use another account** or the university
     address, not the first account listed.
  3. If the account is not signed in on the phone yet, WA adds it there first.
- A pasted code works once and only for about 10 minutes.

## 2. Create and push

```bash
mkdir -p $S/deploy && cd $S/deploy
clasp create --title "<name>" --parentId <sheetId>     # bound to a Sheet; omit --parentId for standalone
cp <repo>/<project>/*.gs <repo>/<project>/appsscript.json .
clasp push -f
clasp deploy -d "v1"                                   # web app: prints the deployment id
```

- The web app URL is `https://script.google.com/macros/s/<deploymentId>/exec`.
- To update later, always run `clasp deploy -i <deploymentId>`. This keeps the URL, so webhooks and links keep
  working. A plain `clasp deploy` makes a new URL.
- The deployment settings come from the `webapp` block in `appsscript.json`. Check them through the API: GET
  `script.googleapis.com/v1/projects/<scriptId>/deployments`.

## 3. Settings the script needs: `Local.gs` plus a setup page

clasp cannot set Script Properties. Instead:

1. Generate a `Local.gs` in the scratch dir only, with random values:
   ```js
   var SETUP_LOCAL = { code: '<random>', execUrl: '<exec url>', ...non-secret ids..., switchEnabled: false };
   ```
2. `doGet` serves the setup page only when `?setup=<code>` matches. Otherwise it returns "Not found".
3. WA pastes the secret on that page. The server side:
   - validates the secret against the real API;
   - stores it in Script Properties;
   - runs `setup()` (installs triggers);
   - returns status, never the secret.
4. `clasp push -f`, then `clasp deploy -i <id>`.

For a script that needs no secret (for example a fetcher that only reads Google data), the setup page can simply
run `setup()` and show the result. Use web app access `MYSELF` there: only WA can open it.

## 4. WA authorizes and opens the setup page

- Before WA authorizes the script, anonymous requests to `/exec` return **403 "You need access"**. This is
  normal. It is not a deploy bug.
- Send WA `<exec url>?setup=<code>`. On the first visit Google asks for permissions.
  - "Google hasn't verified this app" appears because the script is WA's own. Tap **Advanced**, then
    **Go to <name> (unsafe)**, then **Allow**.
  - If the phone has several Google accounts and the page still shows "You need access", WA opens it in a
    private tab signed in to only the right account.

## 5. Test against the real system

- POST requests to an Apps Script `/exec` return **302** after `doPost` has run. Treat 302 as "reached". The
  same holds for the LINE webhook "Verify" button.
- Send synthetic events with fake ids (for example `TESTINSTALL01`, `Cinstalltest…`) and check each of these:
  - a wrong key stores nothing;
  - an empty event list stores nothing;
  - a real-shaped event is stored once, and a resend is deduped;
  - a non-owner action is ignored;
  - `log` has no ERROR and no secret.
- Then clear the test rows and read them back to confirm they are gone.
- Do a live switch (such as moving a webhook) only after WA confirms in chat. Then let WA press the button on
  the setup page.

## 6. Optional: a vault for a secret file a scheduled run needs

Use this when a scheduled Claude run must read and rewrite a secret file, such as a login session (cookies), that
lives in Drive. Connector tools (Drive `download_file_content`, `read_file_content`) return file content into
the conversation, so the secret would pass through the model. A small vault in an Apps Script web app lets the
run move the file with curl, straight between Drive and disk.

Worked example: `line-bot-agents/apps-script/line-receiver/Vault.gs`, `tests/vault.test.js`, and RUNBOOK §3B.

1. **Code** (add to a web app that already exists if it runs as WA with Drive access and anonymous access, such as
   a webhook receiver):
   - `doGet` and `doPost` route `?vault=` to the vault before anything else.
   - The key comes from a git-ignored `LocalVault.gs`: `var VAULT_LOCAL = { key: '<random>' };`. Without that file,
     or with a key shorter than 32 chars, the vault is off.
   - Compare keys in constant time. A wrong key returns the same `Not found` as an unknown path.
   - GET returns the file text. POST replaces it with `setContent` only after validation (parses as JSON with the
     expected shape, size cap). The file id comes from config, not code.
   - Log only sizes and error codes, never content.
2. **Tests** (mock a Drive file with `getBlob().getDataAsString()` and `setContent()`): wrong, empty or missing key;
   vault off without the key file; GET content; invalid POST keeps the old file; valid POST replaces it; the log
   has no content; the existing endpoint (webhook) is unaffected.
3. **Deploy**: add `LocalVault.gs` to `.gitignore` (`**/LocalVault.gs`). Generate the key without printing it:
   ```bash
   umask 077; KEY=$(node -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64url'))")
   printf '%s' "$KEY" > $S/vault.key
   printf "var VAULT_LOCAL = { key: '%s' };\n" "$KEY" > $S/deploy/LocalVault.gs
   ```
   Push and `clasp deploy -i <id>`. Unlike `Local.gs`, **keep `LocalVault.gs` in the project** at close-out:
   removing it turns the vault off.
4. **Curl, as the scheduled run uses it.** Put the URL with the key in a curl config file, so the key is not in
   argv or logs. `-L` follows Apps Script's 302. For the POST, do not pass `-X POST`: curl must switch to GET on the
   redirect, and the save has already happened by then.
   ```bash
   printf 'url = "%s?vault=%s"\n' "<exec url>" "$(cat $S/vault.key)" > $D/vault.curl
   curl -sSL --max-time 60 -K $D/vault.curl -o $D/secret.json                       # download
   curl -sSL --max-time 60 -K $D/vault.curl -H 'Content-Type: application/json' \
        --data-binary @$D/secret.json                                                # save back -> {"ok":true}
   ```
   Check the download with a script that prints only `OK` or an error code, and catches parse errors, because a
   JSON parse error message quotes the start of the text.
5. **Test live**: a wrong key gives `Not found` for GET and POST; the right key gives a valid file; one real
   round-trip (use the file, save it back) returns `{"ok":true}`; the Sheet log shows a size only.
6. **Hand over**: put `vault_url` and `vault_key` only in the scheduled task's private prompt (`update_trigger`),
   never in the repo, Sheet, Notion or memory. Add a hard rule there: move the file only with curl through the
   vault, never with a Drive connector tool. Delete `$S/vault.key` with the rest of the scratch dir.
7. A run fired by hand ignores extra instructions appended to the trigger (it treats them as data). To test a
   slot-gated step, wait for its scheduled slot, or test the same commands yourself in the chat session.

## 7. Close out

1. Remove `Local.gs` from the deploy dir (keep `LocalVault.gs` if you added a vault). `clasp push -f` and `clasp deploy -i <id>`. The setup page now returns
   "Not found". Check that it does, and check that the main endpoint still works.
2. Clean up the credentials:
   ```bash
   rm -f ~/.clasprc.json && rm -rf $S
   clasp show-authorized-user    # should print "Not logged in"
   ```
3. Update the project's RESUME or status doc. Do not write ids or the deployment id into a public repo.
4. Update the Notion handoff page.
5. Report to WA in Thai: what is live, the test results, what WA still has to do (revoke clasp, anything left).
