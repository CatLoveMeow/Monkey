export function renderHTML() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SLCMMonkey</title>
<link rel="icon" type="image/png" href="/icon.png">
<link rel="stylesheet" href="/style.css">
</head>
<body>
<div class="container">
  <div class="page-head">
    <div class="head-left">
      <img src="/icon.png" alt="SLCM Watcher">
      <div>
        <h1>SLCMMonkey</h1>
        <p class="subtitle">Automated 5-minute polling · Token-protected · Wiped to <code>NULL</code> on fetch or stop</p>
      </div>
    </div>
    <div class="head-right">
      <button id="themeBtn" type="button" class="btn-sm" data-tip="Switch between light (white) and dark mode." data-tip-pos="bottom">Dark Mode</button>
      <button id="notifyBtn" type="button" class="btn-sm" data-tip="Request browser permission to alert you the moment your GPA is fetched." data-tip-pos="bottom">Enable Alerts</button>
      <div id="headPill"><span class="pill"><span class="dot muted"></span>Not watching</span></div>
    </div>
  </div>

  <div class="grid">
    <div class="col">
      <div id="resultArea" class="hidden">
        <div class="section-label">Your Saved Record</div>
        <div id="stepper" class="stepper"></div>
        <div id="termBanner" class="term-banner hidden">
          <span id="termText"></span>
          <button id="termActionBtn" type="button" class="btn-sm hidden" data-tip="Jump to the form below to re-enter your password or restart watching.">Update Password</button>
        </div>
        <div id="gpaCard" class="gpa-card hidden">
          <div class="gpa-main">
            <div>
              <div class="gpa-label" id="gpaCardSem">Semester GPA</div>
              <div class="gpa-value" id="gpaCardVal">-</div>
            </div>
            <div class="gpa-btns">
              <button id="copyGpaBtn" type="button" class="btn-sm" data-tip="Copy a formatted summary of your GPA, CGPA, and credits to the clipboard.">Share / Copy</button>
            </div>
          </div>
          <div class="gpa-meta" id="gpaCardMeta"></div>
          <div class="gpa-ttl" id="gpaCardTtl">Saved for 7 days, then auto-deleted.</div>
        </div>
        <div class="group" id="resultBody"></div>
        <div class="manage-bar">
          <span class="manage-label">Manage watcher</span>
          <span id="timeLeftVal" class="mono" style="font-size: 11px; color: var(--orange); font-weight: bold; margin-right: auto; margin-left: 10px;">--:--</span>
          <div class="manage-actions">
            <button id="checkBtn" type="button" data-tip="Pull the latest watcher status and saved GPA from the server." data-tip-pos="top">Refresh</button>
            <button id="copyTokenBtn" type="button" data-tip="Copy this token to check your GPA on another device.">Copy Token</button>
            <button id="newWatchBtn" type="button">Start New Watch</button>
            <button id="logoutBtn" type="button" data-tip="Forget the access token on this browser only. Your server watcher keeps running." data-tip-pos="bottom">Log Out</button>
            <button id="stopBtn" type="button" class="danger" data-tip="Stop 5-minute polling and immediately wipe your encrypted password to NULL." data-tip-pos="top">Stop &amp; Wipe</button>
            <button id="deleteBtn" type="button" data-tip="Permanently delete your entire record (status, GPA, and token) from the database." data-tip-pos="right">Delete</button>
          </div>
          <div id="manageMsg" class="manage-msg" role="status" aria-live="polite"></div>
        </div>
        <div class="field-hint" style="margin: 8px 2px 14px; font-size: 12px; color: var(--muted);">Saved automatically on this browser — just reopen this page anytime. To view your watcher or GPA on a different device (like your phone) or in Incognito, click <strong>Copy Token</strong> and keep it safe.</div>
      </div>

      <div id="formWrapper">
      <div class="section-label">Choose Your Path</div>
      <div class="path-grid" role="tablist" aria-label="Watch mode">
        <button id="modePwBtn" type="button" class="path-card active" role="tab" aria-selected="true" data-tip="Saves your encrypted password in D1 to check in the background until GPA is fetched." data-tip-pos="top">
          <div class="path-head"><span class="path-dot orange"></span>Password Mode</div>
          <ul class="path-list">
            <li>Encrypted password in D1</li>
            <li>Automatic background polling</li>
            <li>Wiped to NULL on fetch or stop</li>
          </ul>
          <span class="path-cta">Selected</span>
        </button>
        <button id="modeSessBtn" type="button" class="path-card" role="tab" aria-selected="false" data-tip="Logs in once, wipes your password, and uses only a secure session cookie. Note: Due to server limits, sessions may expire early if too many users are active." data-tip-pos="top">
          <div class="path-head"><span class="path-dot green"></span>12-Hour Maximum Privacy</div>
          <ul class="path-list">
            <li>Password NEVER stored</li>
            <li>Strict 12-Hour limit</li>
            <li>Soft user capacity limit</li>
          </ul>
          <span class="path-cta">Select Mode</span>
        </button>
      </div>
      <p id="modeDesc" class="mode-desc">Saves your encrypted password to check in the background until your GPA is fetched.</p>
      <form class="group" id="watchForm">
        <div class="row">
          <div class="row-label">
            <label class="row-title" for="username">SLCM Username</label>
            <div class="row-desc">Exact case, without <code>@muj.manipal.edu</code></div>
          </div>
          <div class="row-control">
            <input id="username" name="username" placeholder="Name.2400000000" autocomplete="username" autocapitalize="none" spellcheck="false" required>
          </div>
        </div>

        <div class="row" id="tokenRow">
          <div class="row-label">
            <label class="row-title" for="accessToken">Access Token (Optional)</label>
            <div class="row-desc">Already started a watcher on another device? Paste your copied Access Token here to view your status or GPA without logging in again.</div>
          </div>
          <div class="row-control">
            <input id="accessToken" name="accessToken" type="text" placeholder="Paste token here" autocomplete="off">
          </div>
        </div>
        <div class="row" id="pwRow">
          <div class="row-label">
            <label class="row-title" for="password">SLCM Password</label>
            <div class="row-desc" id="pwDesc">AES-256-GCM encrypted in D1 while waiting; wiped to <code>NULL</code> on fetch or stop.</div>
          </div>
          <div class="row-control pw-wrap">
            <input id="password" name="password" type="password" placeholder="Enter SLCM password" autocomplete="current-password">
            <button id="togglePwBtn" type="button" class="btn-sm" data-tip="Temporarily reveal or mask the SLCM password you typed.">Show</button>
          </div>
        </div>
        <div class="row">
          <div class="row-label">
            <label class="row-title" for="semester">Target Semester</label>
            <div class="row-desc">Semester row to watch on SLCM</div>
          </div>
          <div class="row-control">
            <select id="semester" name="semester">
              <option value="I">Sem I</option>
              <option value="II">Sem II</option>
              <option value="III">Sem III</option>
              <option value="IV">Sem IV</option>
              <option value="V">Sem V</option>
              <option value="VI" selected>Sem VI</option>
              <option value="VII">Sem VII</option>
              <option value="VIII">Sem VIII</option>
              <option value="IX">Sem IX</option>
              <option value="X">Sem X</option>
            </select>
          </div>
        </div>
        <div class="row" id="branchRow">
          <div class="row-label">
            <label class="row-title" for="branch">Branch</label>
            <div class="row-desc">Grouped into one canary slot per (Sem, Branch)</div>
          </div>
          <div class="row-control">
            <select id="branch" name="branch">
              <option value="CSE">CSE</option>
              <option value="IT">IT</option>
              <option value="CCE">CCE</option>
              <option value="AIML">CSE (AIML)</option>
              <option value="DS">Data Science</option>
              <option value="CYBER">Cyber Security</option>
              <option value="ECE">ECE</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
        </div>
        <div class="group-foot">
          <div id="formMsg" role="status" aria-live="polite"></div>
          <div class="actions">
            <span id="slotHint" class="slot-hint">Slots: --/11</span>
            <span id="nextTick" class="slot-hint">Next: --:--</span>
            <button id="checkFormBtn" type="button" data-tip="Fetch your saved status or GPA using the token stored on this browser." data-tip-pos="bottom">Check Status</button>
            <button id="startBtn" type="submit" class="primary" data-tip="Verify credentials with SLCM now, fetch GPA if out, or queue 5-min polling." data-tip-pos="right">Start Watching</button>
          </div>
        </div>
      </form>
      </div>
    </div>

    <div class="col">
      <div class="section-label">Live System Capacity</div>
      <div class="group">
        <div class="row">
          <div class="row-label">
            <div class="row-title">Active (Semester, Branch) Slots</div>
            <div class="row-desc">Max 11 simultaneous branches (44/50 subrequests)</div>
          </div>
          <div id="slotPill" class="row-val"><span class="pill"><span class="dot muted"></span>Loading...</span></div>
        </div>
        <div class="row">
          <div class="row-label">
            <div class="row-title">Completed Fetches</div>
            <div class="row-desc">Students whose GPA is saved &amp; password wiped</div>
          </div>
          <div id="doneCount" class="mono row-val val-muted">0</div>
        </div>
      </div>

      <details class="how-details">
        <summary class="section-label how-summary">How It Works</summary>
        <div class="group">
          <div class="row">
            <div class="row-label">
              <div class="row-title">1. Canary Polling</div>
              <div class="row-desc">Only 1 student per active <code>(Semester, Branch)</code> is checked every 5 minutes (1-request session reuse).</div>
            </div>
          </div>
          <div class="row">
            <div class="row-label">
              <div class="row-title">2. Fan-Out Sweep</div>
              <div class="row-desc">Once a branch canary detects a real GPA, queued students in that branch are swept in batches every 5 minutes.</div>
            </div>
          </div>
          <div class="row">
            <div class="row-label">
              <div class="row-title">3. Token-Protected &amp; Auto-Wiped</div>
              <div class="row-desc">Only your browser's secret token can view or stop your watcher. Passwords are wiped to <code>NULL</code> on fetch, auth failure, expiry (15d), or stop.</div>
            </div>
          </div>
        </div>
      </details>

      <details class="how-details">
        <summary class="section-label how-summary">Privacy &amp; Limitations</summary>
        <div class="group">
          <div class="row">
            <div class="row-label">
              <div class="row-title">Encrypted Waiting State</div>
              <div class="row-desc" id="privEncDesc">In Password Mode, your password is stored in Cloudflare D1 as an AES-256-GCM ciphertext (with per-user HKDF subkeys) while waiting, and wiped to <code>NULL</code> on fetch or Stop &amp; Wipe.</div>
            </div>
          </div>
          <div class="row">
            <div class="row-label">
              <div class="row-title">Cloudflare Platform Limits</div>
              <div class="row-desc" id="privPlatDesc">Cloudflare D1 automated backups auto-delete after 7 days (platform-managed retention). Free-tier Workers are capped at 50 subrequests per 5-minute tick (max 11 active branch slots).</div>
            </div>
          </div>
          <div class="row">
            <div class="row-label">
              <div class="row-title">Session Mode Capacity</div>
              <div class="row-desc">To respect Cloudflare's 50-subrequest limit, Session Mode is a "best effort" service. We can only keep a limited number of sessions alive at once. If there are too many users in your branch, your session may expire, and you will need to re-enter your password.</div>
            </div>
          </div>
          <div class="row">
            <div class="row-label">
              <div class="row-title">Local Browser Token</div>
              <div class="row-desc" id="privTokDesc">Saved automatically on this browser — just reopen this page anytime. To view your watcher or GPA on a different device (like your phone) or in Incognito, click <strong>Copy Token</strong> and keep it safe.</div>
            </div>
          </div>
        </div>
      </details>
    </div>
  </div>
  <footer class="site-foot">
    Don't trust us? Read the code — 100% open source.
  </footer>
</div>

<div id="toasts" aria-live="polite" aria-atomic="true"></div>
<div id="tipPop" class="tip-pop" role="tooltip" aria-hidden="true"></div>

<dialog id="confirmDialog">
  <h3 id="confirmTitle">Confirm Action</h3>
  <p id="confirmBody">Are you sure?</p>
  <div class="dialog-actions">
    <button id="confirmCopy" type="button" class="btn-sm" style="display:none;margin-right:auto;">Copy Token</button>
    <button id="confirmCancel" type="button">Cancel</button>
    <button id="confirmOk" type="button" class="danger">Confirm</button>
  </div>
</dialog>

<script src="/app.js"></script>
</body>
</html>`;
}

export function renderCSS() {
  return `:root {
  --bg: #ffffff;
  --surface: #fafafa;
  --border: #e5e7eb;
  --border-soft: #f0f0f0;
  --text: #111827;
  --muted: #6b7280;
  --code-bg: #f3f4f6;
  --input-border: #d1d5db;
  --orange: #f6821f;
  --orange-hover: #e06d0c;
  --red: #e53935;
  --red-hover: #c62828;
  --green: #16a34a;
  --ok-text: #15803d;
  --err-text: #b91c1c;
}
:root[data-theme="dark"] {
  --bg: #0f1115;
  --surface: #161920;
  --border: #262a34;
  --border-soft: #1e222b;
  --text: #f3f4f6;
  --muted: #9ca3af;
  --code-bg: #1f2430;
  --input-border: #333947;
  --ok-text: #4ade80;
  --err-text: #f87171;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg: #0f1115;
    --surface: #161920;
    --border: #262a34;
    --border-soft: #1e222b;
    --text: #f3f4f6;
    --muted: #9ca3af;
    --code-bg: #1f2430;
    --input-border: #333947;
    --ok-text: #4ade80;
    --err-text: #f87171;
  }
}
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
  font-size: 14px;
  line-height: 1.5;
  color: var(--text);
  background: var(--bg);
  -webkit-font-smoothing: antialiased;
}
.container { max-width: 1040px; margin: 0 auto; padding: 28px 24px 64px; }
.page-head {
  display: flex; align-items: center; justify-content: space-between;
  gap: 16px; flex-wrap: wrap; padding-bottom: 18px; margin-bottom: 24px;
  border-bottom: 1px solid var(--border);
}
.head-left { display: flex; align-items: center; gap: 14px; }
.head-right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.page-head img {
  width: 44px; height: 44px; flex-shrink: 0; border-radius: 10px;
  border: 1px solid var(--border); background: #fff; padding: 3px; object-fit: contain;
}
.grid { display: grid; grid-template-columns: 1.25fr 0.95fr; gap: 24px; align-items: start; }
.col { min-width: 0; }
h1 { font-size: 21px; font-weight: 600; letter-spacing: -0.015em; margin: 0 0 2px; }
.subtitle { margin: 0; font-size: 13px; color: var(--muted); }
.section-label { font-size: 13px; font-weight: 600; color: var(--text); margin: 22px 0 8px; }
.col > .section-label:first-child { margin-top: 0; }
.how-details { margin-top: 18px; }
.how-summary { cursor: pointer; margin: 0 0 8px; user-select: none; }
.group { border: 1px solid var(--border); border-radius: 10px; background: var(--bg); overflow: hidden; }
.row {
  display: flex; align-items: center; justify-content: space-between;
  gap: 16px; padding: 13px 16px; border-bottom: 1px solid var(--border-soft);
}
.row:last-child { border-bottom: none; }
.row-label { flex: 1; min-width: 0; }
#resultBody .row { align-items: flex-start; }
#resultBody .row-label { flex: 0 0 145px; }
#resultBody .row-val { flex: 1; min-width: 0; text-align: right; line-height: 1.45; }
.row-title { display: block; font-size: 13.5px; font-weight: 500; color: var(--text); }
.row-desc { font-size: 12px; color: var(--muted); margin-top: 2px; }
.row-control { flex: 0 0 240px; width: 240px; display: flex; justify-content: flex-end; gap: 6px; }
.pw-wrap { position: relative; }
.pw-wrap input { flex: 1; min-width: 0; padding-right: 62px; }
#togglePwBtn {
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  padding: 4px 8px;
  font-size: 11.5px;
}
.row-val { text-align: right; word-break: break-word; }
input, select {
  width: 100%; font-family: inherit; font-size: 13.5px; padding: 8px 10px;
  border: 1px solid var(--input-border); border-radius: 7px; background: var(--bg); color: var(--text);
  transition: border-color 0.12s ease, box-shadow 0.12s ease;
}
input:focus, select:focus { outline: none; border-color: var(--orange); box-shadow: 0 0 0 2px rgba(246, 130, 31, 0.18); }
.group-foot {
  display: flex; flex-direction: column; align-items: stretch; gap: 10px;
  padding: 12px 16px; background: var(--surface); border-top: 1px solid var(--border);
}
.actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.slot-hint { font-size: 12px; color: var(--muted); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
#slotHint { margin-right: auto; }
button {
  font-family: inherit; font-size: 13px; font-weight: 500; padding: 8px 14px;
  border-radius: 7px; border: 1px solid var(--input-border); background: var(--bg); color: var(--text);
  cursor: pointer; transition: background-color 0.12s ease, border-color 0.12s ease, opacity 0.12s ease, transform 0.08s ease;
  -webkit-tap-highlight-color: transparent;
}
button.btn-sm { padding: 5px 10px; font-size: 12px; }
button:hover:not(:disabled) { background: var(--surface); }
button:active:not(:disabled) { transform: translateY(1px); }
button:disabled { opacity: 0.5; cursor: not-allowed; }
button.primary { background: var(--orange); border-color: var(--orange); color: #fff; }
button.primary:hover:not(:disabled) { background: var(--orange-hover); border-color: var(--orange-hover); }
button.danger { background: var(--red); border-color: var(--red); color: #fff; }
button.danger:hover:not(:disabled) { background: var(--red-hover); border-color: var(--red-hover); }
.pill {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 9px;
  border-radius: 999px; border: 1px solid var(--border); background: var(--bg);
  font-size: 12px; font-weight: 500; color: var(--text);
}
.dot { width: 7px; height: 7px; border-radius: 50%; background: var(--green); flex-shrink: 0; }
.dot.warn { background: #d97706; }
.dot.err { background: var(--red); }
.dot.muted { background: #9ca3af; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12.5px; }
#formMsg, .manage-msg { font-size: 12.5px; font-weight: 500; line-height: 1.45; }
#formMsg:empty, .manage-msg:empty { display: none; }
#formMsg.ok, .manage-msg.ok { color: var(--ok-text); }
#formMsg.err, .manage-msg.err { color: var(--err-text); }
#formMsg.info, .manage-msg.info { color: var(--muted); }
.manage-msg { width: 100%; }
code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; background: var(--code-bg); padding: 1px 5px; border-radius: 4px; }
.hidden { display: none !important; }
.gpa-ok { color: var(--ok-text); font-weight: 600; }
.val-muted { color: var(--muted); }
.stepper { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 10px; }
.step { padding: 7px 8px; border-radius: 7px; border: 1px solid var(--border); font-size: 11.5px; text-align: center; color: var(--muted); background: var(--surface); }
.step.done { border-color: var(--green); color: var(--ok-text); font-weight: 600; }
.step.active { border-color: var(--orange); color: var(--orange); font-weight: 600; }
.term-banner {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 10px 14px; border-radius: 9px; border: 1px solid var(--border); background: var(--surface);
  margin-bottom: 10px; font-size: 13px; font-weight: 500;
}
.term-banner.err { border-color: var(--red); color: var(--err-text); }
.term-banner.ok { border-color: var(--green); color: var(--ok-text); }
.gpa-card { border: 1px solid var(--green); border-radius: 10px; padding: 14px 16px; margin-bottom: 10px; background: var(--surface); }
.gpa-main { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.gpa-label { font-size: 12px; color: var(--muted); font-weight: 500; }
.gpa-value { font-size: 26px; font-weight: 700; color: var(--ok-text); letter-spacing: -0.02em; }
.gpa-meta { margin-top: 6px; font-size: 12.5px; color: var(--text); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.gpa-ttl { margin-top: 4px; font-size: 11.5px; color: var(--muted); }
.manage-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  margin-top: 10px; margin-bottom: 20px; padding: 10px 12px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface);
}
.manage-label { font-size: 12px; color: var(--muted); font-weight: 500; }
.manage-actions { display: flex; gap: 8px; flex-wrap: wrap; }
#toasts { position: fixed; bottom: 16px; right: 16px; display: flex; flex-direction: column; gap: 8px; z-index: 100; }
.toast {
  padding: 10px 14px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg);
  box-shadow: 0 6px 20px rgba(0,0,0,0.12); font-size: 13px; max-width: 340px;
}
.toast.ok { border-color: var(--green); }
.toast.err { border-color: var(--red); }
dialog {
  border: 1px solid var(--border); border-radius: 10px; padding: 18px 20px;
  max-width: 380px; width: calc(100% - 32px); background: var(--bg); color: var(--text);
}
dialog::backdrop { background: rgba(0, 0, 0, 0.45); }
dialog h3 { margin: 0 0 6px; font-size: 16px; }
dialog p { margin: 0 0 16px; font-size: 13px; color: var(--muted); }
.dialog-actions { display: flex; justify-content: flex-end; gap: 8px; }
@media (max-width: 840px) { .grid { grid-template-columns: 1fr; gap: 20px; } }
@media (max-width: 600px) {
  .container { padding: 18px 14px 48px; }
  .page-head { gap: 12px; margin-bottom: 18px; padding-bottom: 14px; }
  .page-head img { width: 40px; height: 40px; }
  h1 { font-size: 19px; }
  .row { flex-direction: column; align-items: stretch; gap: 6px; padding: 12px 14px; }
  .row-label, #resultBody .row-label { flex: none; min-width: 0; }
  .row-control { flex: none; width: 100%; max-width: none; justify-content: flex-start; }
  #resultBody .row-val, .row-val { text-align: left; }
  input, select { font-size: 16px; padding: 10px 12px; }
  .actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  #slotHint, #nextTick { margin-right: 0; }
  button { padding: 10px 12px; font-size: 13.5px; }
  button.primary { grid-column: 1 / -1; order: -1; }
  .stepper { grid-template-columns: 1fr 1fr; }
}
.tip-pop {
  position: fixed;
  z-index: 200;
  max-width: 240px;
  padding: 8px 11px;
  border-radius: 8px;
  background: #ffffff;
  color: #111827;
  border: 1px solid #e5e7eb;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.14);
  font-size: 12px;
  line-height: 1.45;
  pointer-events: none;
  opacity: 0;
  transform: translateY(3px) scale(0.98);
  transition: opacity 0.14s ease, transform 0.14s ease, background-color 0.15s ease, color 0.15s ease;
}
.tip-pop.show {
  opacity: 1;
  transform: translateY(0) scale(1);
}
:root[data-theme="dark"] .tip-pop {
  background: #1c1f26;
  color: #f3f4f6;
  border-color: #333947;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .tip-pop {
    background: #1c1f26;
    color: #f3f4f6;
    border-color: #333947;
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
  }
}
.path-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px; }
.path-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  text-align: left;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  cursor: pointer;
  transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
}
.path-card:hover { border-color: var(--muted); }
.path-card.active {
  background: var(--bg);
  border-color: var(--orange);
  box-shadow: 0 0 0 1px var(--orange);
}
.path-head { display: flex; align-items: center; gap: 7px; font-weight: 700; font-size: 13.5px; margin-bottom: 6px; }
.path-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.path-dot.orange { background: var(--orange); }
.path-dot.green { background: var(--green); }
.path-list { margin: 0 0 10px; padding-left: 16px; font-size: 12px; color: var(--muted); line-height: 1.5; }
.path-cta {
  margin-top: auto;
  font-size: 11.5px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid var(--border);
  color: var(--muted);
}
.path-card.active .path-cta { background: var(--orange); border-color: var(--orange); color: #fff; }
.path-card:disabled { opacity: 0.55; cursor: not-allowed; }
.banner-warning {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  padding: 10px 14px;
  border-radius: 9px;
  border: 1px solid rgba(245, 158, 11, 0.45);
  background: rgba(245, 158, 11, 0.12);
  color: #b45309;
  font-size: 13px;
  line-height: 1.45;
}
.banner-close {
  flex-shrink: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 16px;
  line-height: 1;
  padding: 0 4px;
  cursor: pointer;
  opacity: 0.75;
}
.banner-close:hover { opacity: 1; }
:root[data-theme="dark"] .banner-warning { color: #fbbf24; }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .banner-warning { color: #fbbf24; }
}
@media (max-width: 600px) { .path-grid { grid-template-columns: 1fr; } }
.seg-toggle { display: inline-flex; border: 1px solid var(--border); border-radius: 8px; overflow: hidden; }
.seg-btn {
  border: 0;
  border-radius: 0;
  background: var(--surface);
  color: var(--muted);
  padding: 6px 11px;
  font-size: 12.5px;
  font-weight: 600;
}
.seg-btn.active { background: var(--orange); color: #fff; }
.mode-desc { font-size: 12.5px; color: var(--muted); margin: 0 0 12px; }
.mode-desc.secure { color: var(--ok-text); }
.site-foot {
  margin-top: 28px;
  padding-top: 16px;
  border-top: 1px solid var(--border-soft);
  text-align: center;
  font-size: 12.5px;
  color: var(--muted);
}
`;
}

export function renderJS() {
  return `const $ = id => document.getElementById(id);
let activeStatus = null;
let alertsDoneSent = false;
let currentMode = "PASSWORD"; // "PASSWORD" | "SESSION"
let activeExpiresAt = null;

function safeGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function safeSet(k, v) { try { localStorage.setItem(k, v); } catch {} }
function safeDel(k) { try { localStorage.removeItem(k); } catch {} }

function setFormMsg(text, type = "info") {
  const el = $("formMsg");
  el.textContent = text;
  el.className = type;
}

function setManageMsg(text, type = "info") {
  const el = $("manageMsg");
  el.textContent = text;
  el.className = "manage-msg " + type;
}

function showToast(text, type = "info") {
  const el = document.createElement("div");
  el.className = "toast " + type;
  el.textContent = text;
  $("toasts").appendChild(el);
  if (type !== "err") {
    setTimeout(() => el.remove(), 4500);
  } else {
    el.addEventListener("click", () => el.remove());
  }
}

function setBusy(busy) {
  for (const id of ["startBtn", "checkFormBtn", "checkBtn", "logoutBtn", "stopBtn", "deleteBtn"]) {
    $(id).disabled = busy;
  }
}

function tokenKey(u) { return "slcm_token_" + u.trim().split("@")[0].toLowerCase(); }
function getToken(u) { return safeGet(tokenKey(u)) || ""; }
function saveToken(u, tok) { if (tok) safeSet(tokenKey(u), tok); }

function makePill(text, dotClass = "") {
  const pill = document.createElement("span");
  pill.className = "pill";
  const dot = document.createElement("span");
  dot.className = "dot" + (dotClass ? " " + dotClass : "");
  pill.appendChild(dot);
  pill.appendChild(document.createTextNode(text));
  return pill;
}

function statusDot(status) {
  if (status === "DONE") return "";
  if (status === "WAITING" || status === "RELEASED_QUEUED") return "warn";
  if (status === "AUTH_FAILED" || status === "FAILED" || status === "EXPIRED") return "err";
  return "muted";
}

function humanStatus(status, queueInfo) {
  if (status === "WAITING") return "Waiting for branch release";
  if (status === "RELEASED_QUEUED") return "Branch results are out — fetching yours" + (queueInfo ? " (" + queueInfo + ")" : "");
  if (status === "DONE") return "Fetched & Saved";
  if (status === "STOPPED") return "Stopped";
  if (status === "AUTH_FAILED") return "Invalid Credentials";
  if (status === "FAILED") return "Failed (24h errors)";
  if (status === "EXPIRED") return "Expired (15d limit)";
  return status;
}

function renderStatusHeader(status, queueInfo) {
  const stepper = $("stepper");
  const banner = $("termBanner");
  const termText = $("termText");
  const termBtn = $("termActionBtn");
  const headPill = $("headPill");

  headPill.textContent = "";
  headPill.appendChild(makePill(humanStatus(status, null), statusDot(status)));

  if (status === "STOPPED" || status === "AUTH_FAILED" || status === "SESSION_EXPIRED" || status === "FAILED" || status === "EXPIRED") {
    stepper.classList.add("hidden");
    banner.classList.remove("hidden", "err", "ok");
    banner.classList.add("err");
    if (status === "STOPPED") termText.textContent = "Watcher stopped · Password wiped";
    else if (status === "AUTH_FAILED") termText.textContent = "Invalid credentials · Password wiped";
    else if (status === "SESSION_EXPIRED") termText.textContent = "Session expired (12h max) · Start again";
    else if (status === "FAILED") termText.textContent = "Stopped after 24h of SLCM errors";
    else termText.textContent = "Expired after max wait";

    if (status === "AUTH_FAILED" || status === "SESSION_EXPIRED" || status === "EXPIRED" || status === "FAILED") {
      termBtn.textContent = status === "AUTH_FAILED" ? "Update Password" : "Restart Watcher";
      termBtn.classList.remove("hidden");
    } else {
      termBtn.classList.add("hidden");
    }
    return;
  }

  banner.classList.add("hidden");
  stepper.classList.remove("hidden");
  stepper.textContent = "";
  const steps = ["Verified", "Waiting", "Branch Released", "Fetched"];
  let activeIdx = 0;
  if (status === "WAITING") activeIdx = 1;
  else if (status === "RELEASED_QUEUED") activeIdx = 2;
  else if (status === "DONE") activeIdx = 4;

  steps.forEach((label, i) => {
    const div = document.createElement("div");
    div.className = "step" + (i < activeIdx ? " done" : (i === activeIdx ? " active" : ""));
    div.textContent = label;
    stepper.appendChild(div);
  });
}

function formatTimeAgo(iso) {
  if (!iso) return "Not yet";
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 60) return diffSec + "s ago";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return mins + " min ago";
  return new Date(iso).toLocaleString();
}

function nextTickText() {
  const now = new Date();
  const minsLeft = 4 - (now.getMinutes() % 5);
  const secsLeft = (60 - now.getSeconds()) % 60;
  return "Next: " + minsLeft + ":" + String(secsLeft).padStart(2, "0");
}

function confirmModal(title, bodyText, opts = {}) {
  return new Promise(resolve => {
    const dlg = $("confirmDialog");
    const copyBtn = $("confirmCopy");
    $("confirmTitle").textContent = title;
    $("confirmBody").textContent = bodyText;
    copyBtn.style.display = opts.onCopy ? "inline-block" : "none";
    copyBtn.textContent = "Copy Token";
    const onCopyClick = () => {
      if (opts.onCopy && opts.onCopy()) {
        copyBtn.textContent = "Copied!";
        setTimeout(() => { copyBtn.textContent = "Copy Token"; }, 1500);
      }
    };
    const onOk = () => { cleanup(); resolve(true); };
    const onCancel = () => { cleanup(); resolve(false); };
    const onBackdrop = e => {
      const r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
        onCancel();
      }
    };
    const onKey = e => { if (e.key === "Enter") { e.preventDefault(); onCancel(); } };
    function cleanup() {
      $("confirmOk").removeEventListener("click", onOk);
      $("confirmCancel").removeEventListener("click", onCancel);
      copyBtn.removeEventListener("click", onCopyClick);
      copyBtn.style.display = "none";
      dlg.removeEventListener("cancel", onCancel);
      dlg.removeEventListener("click", onBackdrop);
      dlg.removeEventListener("keydown", onKey);
      dlg.close();
    }
    $("confirmOk").addEventListener("click", onOk);
    $("confirmCancel").addEventListener("click", onCancel);
    if (opts.onCopy) copyBtn.addEventListener("click", onCopyClick);
    dlg.addEventListener("cancel", onCancel);
    dlg.addEventListener("click", onBackdrop);
    dlg.addEventListener("keydown", onKey);
    dlg.showModal();
    $("confirmCancel").focus();
  });
}

function updateNotifyBtn() {
  if (!("Notification" in window)) { $("notifyBtn").classList.add("hidden"); return; }
  if (Notification.permission === "granted") {
    $("notifyBtn").textContent = "Alerts On";
    $("notifyBtn").disabled = true;
  } else if (Notification.permission === "denied") {
    $("notifyBtn").textContent = "Alerts Blocked";
    $("notifyBtn").disabled = true;
  }
}

$("notifyBtn").addEventListener("click", async () => {
  if (!("Notification" in window)) return;
  const perm = await Notification.requestPermission();
  updateNotifyBtn();
  if (perm === "granted") showToast("Browser alerts enabled while this tab is open.", "ok");
});

$("togglePwBtn").addEventListener("click", () => {
  const pw = $("password");
  const isPw = pw.type === "password";
  pw.type = isPw ? "text" : "password";
  $("togglePwBtn").textContent = isPw ? "Hide" : "Show";
});

$("termActionBtn").addEventListener("click", () => {
  $("password").focus();
  $("watchForm").scrollIntoView({ behavior: "smooth", block: "center" });
});

$("copyGpaBtn").addEventListener("click", async () => {
  const sem = $("gpaCardSem").textContent;
  const val = $("gpaCardVal").textContent;
  const meta = $("gpaCardMeta").textContent;
  const shareText = sem + ": " + val + " (" + meta + ")";
  try {
    await navigator.clipboard.writeText(shareText);
    $("copyGpaBtn").textContent = "Copied";
    setTimeout(() => { $("copyGpaBtn").textContent = "Share / Copy"; }, 1500);
  } catch {}
});

async function loadStats() {
  try {
    const res = await fetch("/api/stats");
    const data = await res.json();
    const full = data.active_buckets >= data.max_buckets;
    const slotText = data.active_buckets + " / " + data.max_buckets + (full ? " Full (existing branches open)" : " Open");
    const slotWrap = $("slotPill");
    slotWrap.textContent = "";
    slotWrap.appendChild(makePill(slotText, full ? "warn" : ""));
    $("slotHint").textContent = "Slots: " + data.active_buckets + "/" + data.max_buckets;
    $("doneCount").textContent = String(data.completed_users || 0);
  } catch {
    $("slotPill").textContent = "Unavailable";
  }
}

async function startWatch() {
  const username = $("username").value.trim();
  const pastedToken = $("accessToken").value.trim();

  if (username && pastedToken) {
    saveToken(username, pastedToken);
    $("accessToken").value = "";
    setFormMsg("Token applied. Checking status...", "ok");
    await checkStatus(false, false);
    return;
  }

  const password = $("password").value;
  const semester = $("semester").value;
  const branch = $("branch").value;
  if (!username || !password) {
    setFormMsg("Enter both username and password to start.", "err");
    return;
  }
  safeSet("slcm_username", username);
  setBusy(true);
  setFormMsg(currentMode === "SESSION" ? "Logging in once & wiping password..." : "Verifying with SLCM...", "info");
  try {
    const endpoint = currentMode === "SESSION" ? "/api/start-session" : "/api/start";
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username,
        password,
        semester,
        branch,
        token: getToken(username)
      })
    });
    const data = await res.json();
    if (data.token) saveToken(username, data.token);
    setFormMsg(data.ok ? data.message : data.error, data.ok ? "ok" : "err");
    if (data.ok || res.status === 401) {
      $("password").value = "";
      $("password").type = "password";
      $("togglePwBtn").textContent = "Show";
    }
    await loadStats();
    if (data.ok) {
      showToast((currentMode === "SESSION" ? "12h Secure Session: " : "Password Mode: ") + semester + ":" + branch, "ok");
      await checkStatus(true);
    }
  } catch {
    setFormMsg("Network error — password kept in field so you can retry.", "err");
  } finally {
    setBusy(false);
  }
}

async function stopWatch() {
  const username = $("username").value.trim();
  if (!username) { setManageMsg("Enter your username first.", "err"); return; }
  if (!(await confirmModal("Stop Watcher?", "This stops polling and wipes your encrypted password immediately."))) return;
  setBusy(true);
  setManageMsg("Stopping & wiping password...", "info");
  try {
    const res = await fetch("/api/stop", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username, token: getToken(username) })
    });
    const data = await res.json();
    setManageMsg(data.ok ? data.message : data.error, data.ok ? "ok" : "err");
    await loadStats();
    if (data.ok) await checkStatus(true);
  } catch {
    setManageMsg("Network error.", "err");
  } finally {
    setBusy(false);
  }
}

async function deleteRecord() {
  const username = $("username").value.trim();
  if (!username) return;
  if (!(await confirmModal("Delete Record?", "This permanently removes your row and saved GPA from the database."))) return;
  setBusy(true);
  setManageMsg("Deleting record...", "info");
  try {
    const res = await fetch("/api/delete", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username, token: getToken(username) })
    });
    const data = await res.json();
    if (data.ok) {
      safeDel(tokenKey(username));
      $("resultArea").classList.add("hidden");
  $("formWrapper").classList.remove("hidden");
      activeStatus = null;
      document.title = "SLCMMonkey";
      $("headPill").textContent = "";
      $("headPill").appendChild(makePill("Not watching", "muted"));
      showToast("Record deleted from database.", "ok");
      await loadStats();
    } else {
      setManageMsg(data.error, "err");
    }
  } catch {
    setManageMsg("Network error.", "err");
  } finally {
    setBusy(false);
  }
}

async function logoutLocal() {
  const username = $("username").value.trim();
  const token = username ? getToken(username) : null;
  if (!(await confirmModal("Log Out?", "Warning: This will delete your Access Token from this browser. If you haven't copied it, you will lose access to your saved GPA.", {
    onCopy: token ? () => {
      navigator.clipboard.writeText(token);
      showToast("Token copied to clipboard!", "ok");
      return true;
    } : null
  }))) return;
  if (username) safeDel(tokenKey(username));
  safeDel("slcm_username");
  $("resultArea").classList.add("hidden");
  $("formWrapper").classList.remove("hidden");
  activeStatus = null;
  document.title = "SLCMMonkey";
  $("headPill").textContent = "";
  $("headPill").appendChild(makePill("Logged out", "muted"));
  setFormMsg("Cleared local browser token.", "info");
}

async function checkStatus(silent = false, fromManage = false) {
  const username = $("username").value.trim();
  const setErr = msg => (fromManage ? setManageMsg(msg, "err") : setFormMsg(msg, "err"));
  if (!username) {
    if (!silent) setErr("Enter your username first.");
    return;
  }
  safeSet("slcm_username", username);
  if (!silent) {
    setBusy(true);
    (fromManage ? setManageMsg : setFormMsg)("Checking...", "info");
  }
  try {
    const res = await fetch("/api/status", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username, token: getToken(username) })
    });
    const data = await res.json();
    if (!data.ok) {
      if (!silent) setErr(data.error);
      $("resultArea").classList.add("hidden");
  $("formWrapper").classList.remove("hidden");
      activeStatus = null;
      return;
    }
    if (!silent) (fromManage ? setManageMsg : setFormMsg)("");
    const u = data.user;
    $("copyTokenBtn").onclick = () => {
      const token = getToken(u.username);
      if (token) {
        navigator.clipboard.writeText(token);
        showToast("Token copied to clipboard!", "ok");
        $("copyTokenBtn").textContent = "Copied!";
        setTimeout(() => { $("copyTokenBtn").textContent = "Copy Token"; }, 1500);
      }
    };
    const prevStatus = activeStatus;
    activeStatus = u.status;
    activeExpiresAt = u.expires_at; // Store expiry for the live timer
    
    $("resultArea").classList.remove("hidden");
    if (u.status !== "STOPPED" && u.status !== "EXPIRED" && u.status !== "AUTH_FAILED" && u.status !== "SESSION_EXPIRED") {
      $("formWrapper").classList.add("hidden");
    } else {
      $("formWrapper").classList.remove("hidden");
    }
    if (!silent) $("resultArea").scrollIntoView({ behavior: "smooth", block: "start" });
    renderStatusHeader(u.status, data.queueInfo);

    if (u.status === "DONE" && u.gpa_data) {
      $("gpaCard").classList.remove("hidden");
      $("gpaCardSem").textContent = "Sem " + u.gpa_data.sem + " · " + u.branch + " GPA";
      $("gpaCardVal").textContent = u.gpa_data.gpa;
      $("gpaCardMeta").textContent = "Credits: " + u.gpa_data.credits + "  ·  CGPA: " + u.gpa_data.cgpa + "  ·  Total Credits: " + u.gpa_data.totalCredits;
      $("gpaCardTtl").textContent = "Fetched " + formatTimeAgo(u.finished_at || u.last_checked_at) + " · Saved for 7 days, then auto-deleted.";
      document.title = "(GPA Out: " + u.gpa_data.gpa + ") SLCMMonkey";
      if (prevStatus && prevStatus !== "DONE" && !alertsDoneSent && "Notification" in window && Notification.permission === "granted") {
        alertsDoneSent = true;
        new Notification("SLCM GPA Released!", { body: "Sem " + u.gpa_data.sem + " GPA: " + u.gpa_data.gpa + " (CGPA: " + u.gpa_data.cgpa + ")" });
      }
    } else {
      $("gpaCard").classList.add("hidden");
      document.title = "SLCMMonkey";
    }

    const body = $("resultBody");
    body.textContent = "";
    const rows = [
      ["Username", u.username, false],
      ["Target", u.semester + " — " + u.branch, false],
      ["Status", humanStatus(u.status, data.queueInfo), "pill"],
      ["Saved GPA / Row", u.gpa_result || "Pending", false],
      ["Last Checked", formatTimeAgo(u.last_checked_at), false],
      ["System Note", u.status_note || "-", false]
    ];
    for (const [k, v, mode] of rows) {
      const row = document.createElement("div");
      row.className = "row";
      const lbl = document.createElement("div");
      lbl.className = "row-label";
      const title = document.createElement("div");
      title.className = "row-title";
      title.textContent = k;
      lbl.appendChild(title);
      row.appendChild(lbl);

      const val = document.createElement("div");
      if (mode === "pill") {
        val.appendChild(makePill(v, statusDot(u.status)));
      } else {
        val.className = "mono row-val " + (k === "Saved GPA / Row" && u.gpa_result ? "gpa-ok" : "val-muted");
        val.textContent = v;
      }
      row.appendChild(val);
      body.appendChild(row);
    }
  } catch {
    if (!silent) setErr("Network error.");
  } finally {
    if (!silent) setBusy(false);
  }
}

function formatTimeLeft(iso) {
  if (!iso) return "";
  const ms = Date.parse(iso) - Date.now();
  if (ms <= 0) return "Expired";
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  if (days > 0) return days + "d " + hrs + "h " + mins + "m";
  if (hrs > 0) return hrs + "h " + mins + "m";
  return mins + "m";
}

function setWatchMode(mode) {
  currentMode = mode;
  $("modePwBtn").classList.toggle("active", mode === "PASSWORD");
  $("modePwBtn").setAttribute("aria-selected", String(mode === "PASSWORD"));
  $("modePwBtn").querySelector(".path-cta").textContent = mode === "PASSWORD" ? "Selected" : "Select Mode";
  $("modeSessBtn").classList.toggle("active", mode === "SESSION");
  $("modeSessBtn").setAttribute("aria-selected", String(mode === "SESSION"));
  $("modeSessBtn").querySelector(".path-cta").textContent = mode === "SESSION" ? "Selected" : "Select Mode";
  const desc = $("modeDesc");
  if (mode === "SESSION") {
    desc.textContent = "Logs in once, wipes your password, and uses a secure cookie. Note: Due to Cloudflare server limits, we can only keep a limited number of sessions alive at once. If the server is busy, your session may expire early, and you will need to re-enter your password. For a 100% reliable background watcher, please use Password Mode.";
    desc.classList.remove("secure");
    $("pwDesc").textContent = "Used once to log in, then immediately discarded. Only an encrypted session cookie is kept.";
    $("privEncDesc").textContent = "In 12-Hour Maximum Privacy, your password is never stored — it is used once to log in and discarded, and only an encrypted SLCM session cookie is kept. To protect your account, this cookie is hard-deleted after 12 hours.";
    $("privPlatDesc").textContent = "Only the encrypted session cookie ever touches D1. Because Cloudflare Free-tier Workers are capped at 50 subrequests per 5-minute tick, we can only send a limited number of 'keep-alive' pings to SLCM. If the queue is full, your session may expire before your GPA is fetched.";
    $("privTokDesc").textContent = "Saved automatically on this browser — just reopen this page anytime. To view your watcher or GPA on a different device (like your phone) or in Incognito, click Copy Token and keep it safe.";
    $("startBtn").textContent = "Start 12h Secure Watch";
  } else {
    desc.textContent = "Saves your encrypted password to check in the background until your GPA is fetched. Highly reliable: no capacity limits, as we can simply re-login for you in the background.";
    desc.classList.remove("secure");
    $("pwDesc").textContent = "AES-256-GCM encrypted in D1 while waiting; wiped to NULL on fetch or stop.";
    $("privEncDesc").textContent = "In Password Mode, your password is stored in Cloudflare D1 as an AES-256-GCM ciphertext (with per-user HKDF subkeys) while waiting, and wiped to NULL on fetch or Stop & Wipe.";
    $("privPlatDesc").textContent = "Cloudflare D1 automated backups auto-delete after 7 days (platform-managed retention). Free-tier Workers are capped at 50 subrequests per 5-minute tick (max 11 active branch slots).";
    $("privTokDesc").textContent = "Saved automatically on this browser — just reopen this page anytime. To view your watcher or GPA on a different device (like your phone) or in Incognito, click Copy Token and keep it safe.";
    $("startBtn").textContent = "Start Watching";
  }
}

$("modePwBtn").addEventListener("click", () => setWatchMode("PASSWORD"));
$("modeSessBtn").addEventListener("click", () => setWatchMode("SESSION"));

$("watchForm").addEventListener("submit", e => { e.preventDefault(); startWatch(); });
$("checkFormBtn").addEventListener("click", () => checkStatus(false, false));
$("checkBtn").addEventListener("click", () => checkStatus(false, true));
$("logoutBtn").addEventListener("click", logoutLocal);
$("newWatchBtn").addEventListener("click", () => {
  $("formWrapper").classList.remove("hidden");
  $("watchForm").scrollIntoView({ behavior: "smooth" });
});
$("stopBtn").addEventListener("click", stopWatch);
$("deleteBtn").addEventListener("click", deleteRecord);

updateNotifyBtn();

(function initTheme() {
  const btn = $("themeBtn");
  if (!btn) return;
  const sysDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  let theme = safeGet("slcm_theme") || (sysDark ? "dark" : "light");
  function applyTheme(t) {
    theme = t;
    document.documentElement.setAttribute("data-theme", t);
    btn.textContent = t === "dark" ? "Light Mode" : "Dark Mode";
  }
  applyTheme(theme);
  btn.addEventListener("click", () => {
    const next = theme === "dark" ? "light" : "dark";
    safeSet("slcm_theme", next);
    applyTheme(next);
  });
})();

const savedUser = safeGet("slcm_username");
if (savedUser) {
  $("username").value = savedUser;
  if (getToken(savedUser)) {
    checkStatus(true);
  } else {
    setFormMsg("Saved username found — open on your original browser or re-enter password to recover.", "info");
  }
}
loadStats();

$("nextTick").textContent = nextTickText();

(async function loadConfig() {
  try {
    const res = await fetch("/api/config");
    const cfg = await res.json();
    if (cfg && cfg.activeBranches) {
      const active = cfg.activeBranches.split(",");
      const branchSelect = $("branch");
      if (branchSelect) {
        Array.from(branchSelect.options).forEach(opt => {
          if (!active.includes(opt.value)) opt.remove();
        });
      }
    }
    if (!cfg || cfg.isReleaseDay) return;

    const sessBtn = $("modeSessBtn");
    if (sessBtn) {
      sessBtn.disabled = true;
      const cta = sessBtn.querySelector(".path-cta");
      if (cta) cta.textContent = "Unlocks " + cfg.releaseDate;
    }
    setWatchMode("PASSWORD");

    let dismissed = false;
    try { dismissed = sessionStorage.getItem("slcm_standby_dismissed") === "1"; } catch {}
    if (dismissed || document.querySelector(".banner-warning")) return;

    const banner = document.createElement("div");
    banner.className = "banner-warning";
    const textWrap = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = "Standby Mode: ";
    textWrap.appendChild(strong);
    textWrap.appendChild(document.createTextNode(cfg.message || ("12-Hour Secure Mode is locked until " + cfg.releaseDate + ". Use Password Mode now, or come back on " + cfg.releaseDate + ".")));
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "banner-close";
    closeBtn.setAttribute("aria-label", "Dismiss standby notice");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", () => {
      try { sessionStorage.setItem("slcm_standby_dismissed", "1"); } catch {}
      banner.remove();
    });
    banner.appendChild(textWrap);
    banner.appendChild(closeBtn);
    const container = document.querySelector(".container");
    if (container) container.prepend(banner);
  } catch {}
})();

setInterval(() => {
  if (document.hidden) return;
  $("nextTick").textContent = nextTickText();
  const tl = $("timeLeftVal");
  if (tl && activeExpiresAt) tl.textContent = formatTimeLeft(activeExpiresAt);
}, 1000);

setInterval(() => {
  if (document.hidden) return;
  loadStats();
  if (activeStatus === "WAITING" || activeStatus === "RELEASED_QUEUED") {
    checkStatus(true);
  }
}, 60000);

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && (activeStatus === "WAITING" || activeStatus === "RELEASED_QUEUED")) {
    checkStatus(true);
  }
});

(function initTooltips() {
  const pop = $("tipPop");
  if (!pop) return;
  let activeEl = null;

  function hideTip() {
    activeEl = null;
    pop.classList.remove("show");
    pop.setAttribute("aria-hidden", "true");
  }

  function showTip(el) {
    const text = el?.getAttribute("data-tip");
    if (!text) return;
    activeEl = el;
    pop.textContent = text;
    pop.setAttribute("aria-hidden", "false");
    pop.classList.add("show");

    const r = el.getBoundingClientRect();
    const pr = pop.getBoundingClientRect();
    const pad = 10;
    const gap = 8;
    const pref = el.getAttribute("data-tip-pos") || "auto";
    let left, top;

    if (pref === "top" && r.top - gap - pr.height >= pad) {
      left = r.left + (r.width - pr.width) / 2;
      top = r.top - gap - pr.height;
    } else if (pref === "bottom" && r.bottom + gap + pr.height + pad <= window.innerHeight) {
      left = r.left + (r.width - pr.width) / 2;
      top = r.bottom + gap;
    } else if (pref === "left" && r.left - gap - pr.width >= pad) {
      left = r.left - gap - pr.width;
      top = r.top + (r.height - pr.height) / 2;
    } else if (r.right + gap + pr.width + pad <= window.innerWidth) {
      left = r.right + gap;
      top = r.top + (r.height - pr.height) / 2;
    } else if (r.left - gap - pr.width >= pad) {
      left = r.left - gap - pr.width;
      top = r.top + (r.height - pr.height) / 2;
    } else {
      left = r.left + (r.width - pr.width) / 2;
      top = r.top - gap - pr.height;
      if (top < pad) top = r.bottom + gap;
    }

    left = Math.max(pad, Math.min(left, window.innerWidth - pr.width - pad));
    top = Math.max(pad, Math.min(top, window.innerHeight - pr.height - pad));
    pop.style.left = Math.round(left) + "px";
    pop.style.top = Math.round(top) + "px";
  }

  document.addEventListener("mouseover", e => {
    const btn = e.target?.closest?.("[data-tip]");
    if (btn && btn !== activeEl) showTip(btn);
  });
  document.addEventListener("mouseout", e => {
    if (!activeEl) return;
    const toBtn = e.relatedTarget?.closest?.("[data-tip]");
    if (toBtn !== activeEl) hideTip();
  });
  document.addEventListener("focusin", e => {
    const btn = e.target?.closest?.("[data-tip]");
    if (btn) showTip(btn);
  });
  document.addEventListener("focusout", hideTip);
  document.addEventListener("pointerdown", hideTip);
  window.addEventListener("scroll", hideTip, { passive: true });
})();
`;
}

export function renderAdminHTML() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Admin - SLCMMonkey</title>
<link rel="stylesheet" href="/style.css">
<style>
  .admin-box { max-width: 640px; margin: 40px auto; background: var(--bg); padding: 24px; border-radius: 12px; border: 1px solid var(--border); }
  .admin-input { width: 100%; box-sizing: border-box; margin-bottom: 10px; padding: 10px; border: 1px solid var(--input-border); border-radius: 6px; background: var(--surface); color: var(--text); }
  .admin-btn { width: 100%; padding: 10px; background: var(--orange); color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; }
  .admin-btn.danger { background: var(--red); }
  .branch-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 15px 0; }
  .branch-grid label { display: flex; align-items: center; justify-content: flex-start; gap: 8px; font-size: 13px; cursor: pointer; }
  .branch-grid input[type="checkbox"] { width: auto; margin: 0; flex-shrink: 0; }
  #log { margin-top: 15px; font-family: monospace; font-size: 12px; white-space: pre-wrap; }
</style>
</head>
<body style="background: var(--surface);">
  <div class="admin-box">
    <h2 style="margin-top:0;">Admin Panel</h2>
    <div style="position: relative; margin-bottom: 10px;">
      <input type="password" id="secret" name="admin_secret_field" class="admin-input" style="margin-bottom: 0; padding-right: 60px;" placeholder="Enter ADMIN_SECRET" autocomplete="new-password" data-lpignore="true">
      <button id="toggleSecretBtn" type="button" style="position: absolute; right: 6px; top: 50%; transform: translateY(-50%); padding: 4px 8px; font-size: 11px; border-radius: 4px; cursor: pointer; background: var(--bg); color: var(--text); border: 1px solid var(--border);">Show</button>
    </div>
    <button id="unlockBtn" class="admin-btn" style="margin-bottom: 10px;">Unlock</button>
    <div id="authErr" style="font-family: monospace; font-size: 12px; color: var(--red); margin-top: 6px;"></div>

    <div id="dashboard" style="display:none; margin-top: 20px;">
      <hr style="border-color: var(--border); margin: 20px 0;">

      <h3>Branch Controls</h3>
      <div class="branch-grid" id="branchList"></div>
      <button id="saveBranches" class="admin-btn" style="margin-bottom: 20px;">Save Branches</button>

      <hr style="border-color: var(--border); margin: 20px 0;">

      <h3>Active Users &amp; Canaries</h3>
      <p style="font-size: 12px; color: var(--muted); margin: 4px 0 10px; line-height: 1.5;">
        <strong>Make Canary:</strong> Checks this user first for their group. &nbsp;·&nbsp;
        <strong>Remove:</strong> Deletes their watcher (can re-register). &nbsp;·&nbsp;
        <strong>Ban:</strong> Deletes &amp; blocks username from registering again.
      </p>
      <div id="userList" style="max-height: 300px; overflow-y: auto; border: 1px solid var(--border); border-radius: 5px; padding: 10px; margin-bottom: 20px;">
        <p style="color: var(--muted); font-size: 12px;">Loading users...</p>
      </div>

      <hr style="border-color: var(--border); margin: 20px 0;">

      <h3>Danger Zone</h3>
      <button id="wipeAll" class="admin-btn danger" style="margin-bottom: 10px;">Wipe All Open Watchers</button>
      <button id="adminLogoutBtn" class="admin-btn" style="background: var(--surface); color: var(--text); border: 1px solid var(--border);">Log Out</button>

      <div id="log"></div>
    </div>
  </div>
<script src="/admin.js"></script>
</body>
</html>`;
}

export function renderAdminJS() {
  return `const $ = id => document.getElementById(id);
  const branches = ["CSE", "IT", "CCE", "AIML", "DS", "CYBER", "ECE", "OTHER"];
  function esc(str) {
    return String(str).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  async function unlockAdmin() {
    const secret = $("secret").value;
    if (!secret) {
      $("dashboard").style.display = "none";
      $("authErr").textContent = "Enter ADMIN_SECRET.";
      return;
    }
    const res = await fetch("/api/admin/users", {
      headers: { "x-admin-secret": secret }
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      $("dashboard").style.display = "none";
      $("authErr").textContent = data.error || "Unauthorized";
      return;
    }
    $("authErr").textContent = "";
    $("dashboard").style.display = "block";
    renderUsers(data.users || []);
    await loadBranches();
  }
  $("unlockBtn").addEventListener("click", unlockAdmin);
  $("secret").addEventListener("keydown", (e) => { if (e.key === "Enter") unlockAdmin(); });
  $("toggleSecretBtn").addEventListener("click", () => {
    const inp = $("secret");
    const show = inp.type === "password";
    inp.type = show ? "text" : "password";
    $("toggleSecretBtn").textContent = show ? "Hide" : "Show";
  });

  function renderUsers(users) {
    if (users.length === 0) {
      $("userList").innerHTML = '<p style="color: var(--muted); font-size: 12px;">No active users.</p>';
      return;
    }

    const groups = new Map();
    for (const u of users) {
      if (!groups.has(u.bucket_key)) groups.set(u.bucket_key, []);
      groups.get(u.bucket_key).push(u);
    }

    let html = "";
    for (const [bucket, list] of groups.entries()) {
      html += \`<div class="bucket-group" data-bucket="\${esc(bucket)}" style="margin-bottom: 14px;">
        <div style="font-size: 12px; font-weight: 700; color: var(--orange); padding: 6px 8px; background: var(--surface); border-radius: 6px; margin-bottom: 6px;">\${esc(bucket)} (\${list.length}) · Drag rows to set sweep order</div>\`;
      let markedCanary = false;
      for (const u of list) {
        let badge = "";
        if (u.status === "WAITING" && !markedCanary) {
          markedCanary = true;
          badge = u.is_manual_canary
            ? '<span style="background: var(--green); color: white; font-size: 10px; padding: 2px 6px; border-radius: 4px; margin-left: 8px; white-space: nowrap;">MANUAL CANARY</span>'
            : '<span style="background: var(--orange); color: white; font-size: 10px; padding: 2px 6px; border-radius: 4px; margin-left: 8px; white-space: nowrap;">AUTO CANARY</span>';
        }
        html += \`
        <div class="user-row" draggable="true" data-username="\${esc(u.username)}" style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; padding: 8px 6px; border-bottom: 1px solid var(--border-soft); cursor: grab;">
          <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 4px;">
            <span style="color: var(--muted); font-size: 12px; margin-right: 4px; user-select: none;">⋮⋮</span>
            <span style="font-size: 11px; color: var(--muted);">(\${u.auth_mode === "SESSION" ? "12h" : "15d"})</span>
            <span style="font-size: 13px; margin-left: 6px;">\${esc(u.username)}</span>
            \${badge}
          </div>
          <div style="display:flex;gap:6px;flex-shrink:0;">
            \${!u.is_manual_canary ? \`<button data-canary-user="\${esc(u.username)}" data-canary-bucket="\${esc(u.bucket_key)}" style="padding: 5px 9px; font-size: 11px; border-radius: 4px; cursor: pointer; white-space: nowrap;">Make Canary</button>\` : ''}
            <button data-kick-user="\${esc(u.username)}" style="padding: 5px 9px; font-size: 11px; border-radius: 4px; cursor: pointer; white-space: nowrap;">Remove</button>
            <button data-ban-user="\${esc(u.username)}" style="padding: 5px 9px; font-size: 11px; border-radius: 4px; cursor: pointer; background: var(--red); color: #fff; border: none; white-space: nowrap;">Ban</button>
          </div>
        </div>\`;
      }
      html += \`</div>\`;
    }
    $("userList").innerHTML = html;
  }

  let draggedRow = null;
  $("userList").addEventListener("dragstart", (e) => {
    const row = e.target.closest(".user-row");
    if (!row) return;
    draggedRow = row;
    row.style.opacity = "0.4";
  });
  $("userList").addEventListener("dragend", () => {
    if (draggedRow) draggedRow.style.opacity = "1";
    draggedRow = null;
  });
  $("userList").addEventListener("dragover", (e) => {
    e.preventDefault();
    const target = e.target.closest(".user-row");
    if (!draggedRow || !target || draggedRow === target) return;
    if (draggedRow.parentElement !== target.parentElement) return;
    const rect = target.getBoundingClientRect();
    const after = (e.clientY - rect.top) > rect.height / 2;
    target.parentElement.insertBefore(draggedRow, after ? target.nextSibling : target);
  });
  $("userList").addEventListener("drop", async (e) => {
    e.preventDefault();
    if (!draggedRow) return;
    const group = draggedRow.closest(".bucket-group");
    if (!group) return;
    const order = Array.from(group.querySelectorAll(".user-row")).map(r => r.getAttribute("data-username"));
    const res = await fetch("/api/admin/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-secret": $("secret").value },
      body: JSON.stringify({ order })
    });
    const data = await res.json();
    $("log").textContent = data.message || data.error;
    $("log").style.color = data.ok ? "var(--green)" : "var(--red)";
  });

  $("userList").addEventListener("click", async (e) => {
    const kickBtn = e.target.closest("[data-kick-user]");
    if (kickBtn) {
      const username = kickBtn.getAttribute("data-kick-user");
      if (!confirm(\`Remove \${username}?\`)) return;
      const res = await fetch("/api/admin/kick", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-secret": $("secret").value },
        body: JSON.stringify({ username })
      });
      const data = await res.json();
      $("log").textContent = data.message || data.error;
      $("log").style.color = data.ok ? "var(--green)" : "var(--red)";
      await loadUsers();
      return;
    }

    const banBtn = e.target.closest("[data-ban-user]");
    if (banBtn) {
      const username = banBtn.getAttribute("data-ban-user");
      if (!confirm(\`Ban and remove \${username}? They will not be able to register again.\`)) return;
      const res = await fetch("/api/admin/ban", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-secret": $("secret").value },
        body: JSON.stringify({ username })
      });
      const data = await res.json();
      $("log").textContent = data.message || data.error;
      $("log").style.color = data.ok ? "var(--green)" : "var(--red)";
      await loadUsers();
      return;
    }

    const btn = e.target.closest("[data-canary-user]");
    if (!btn) return;
    const username = btn.getAttribute("data-canary-user");
    const bucket_key = btn.getAttribute("data-canary-bucket");
    const res = await fetch("/api/admin/set-canary", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-secret": $("secret").value },
      body: JSON.stringify({ username, bucket_key })
    });
    const data = await res.json();
    $("log").textContent = data.message || data.error;
    $("log").style.color = data.ok ? "var(--green)" : "var(--red)";
    await loadUsers();
  });

  async function loadUsers() {
    const res = await fetch("/api/admin/users", {
      headers: { "x-admin-secret": $("secret").value }
    });
    const data = await res.json();
    if (!data.ok) return;
    renderUsers(data.users || []);
  }

  window.setCanary = async (username, bucket_key) => {
    const res = await fetch("/api/admin/set-canary", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-secret": $("secret").value },
      body: JSON.stringify({ username, bucket_key })
    });
    const data = await res.json();
    $("log").textContent = data.message || data.error;
    $("log").style.color = data.ok ? "var(--green)" : "var(--red)";
    await loadUsers();
  };

  async function loadBranches() {
    const res = await fetch("/api/config");
    const data = await res.json();
    const active = data.activeBranches ? data.activeBranches.split(",") : branches;
    $("branchList").innerHTML = branches.map(b =>
      \`<label><input type="checkbox" value="\${b}" \${active.includes(b) ? "checked" : ""}> \${b}</label>\`
    ).join("");
  }

  $("saveBranches").addEventListener("click", async () => {
    const selected = Array.from(document.querySelectorAll("#branchList input:checked")).map(cb => cb.value);
    const res = await fetch("/api/admin/branches", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-secret": $("secret").value },
      body: JSON.stringify({ branches: selected })
    });
    const data = await res.json();
    $("log").textContent = data.message || data.error;
    $("log").style.color = data.ok ? "var(--green)" : "var(--red)";
  });

  $("adminLogoutBtn").addEventListener("click", () => {
    $("secret").value = "";
    $("dashboard").style.display = "none";
    $("userList").innerHTML = "";
    $("log").textContent = "";
    $("authErr").textContent = "";
  });

  $("wipeAll").addEventListener("click", async () => {
    if (!confirm("Are you SURE you want to wipe ALL open watchers? This will kick everyone out.")) return;
    const res = await fetch("/api/admin/wipe", {
      method: "POST",
      headers: { "x-admin-secret": $("secret").value }
    });
    const data = await res.json();
    $("log").textContent = data.message || data.error;
    $("log").style.color = data.ok ? "var(--green)" : "var(--red)";
  });`;
}


export function render404HTML() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>404 - SLCMMonkey</title>
<link rel="stylesheet" href="/style.css">
<style>
  .nf-wrap { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 24px; }
  .nf-brand { font-size: 14px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--orange); margin-bottom: 12px; }
  .nf-code { font-size: clamp(88px, 18vw, 150px); font-weight: 800; line-height: 1; letter-spacing: -0.04em; color: var(--text); margin: 0; }
  .nf-msg { font-size: 15px; color: var(--muted); margin: 14px 0 26px; }
  .nf-btn { display: inline-block; padding: 10px 20px; border-radius: 8px; background: var(--orange); color: #fff; font-weight: 600; font-size: 14px; text-decoration: none; }
</style>
</head>
<body style="background: var(--surface);">
  <div class="nf-wrap">
    <div class="nf-brand">SLCMMonkey</div>
    <h1 class="nf-code">404</h1>
    <p class="nf-msg">Page not found.</p>
    <a href="/" class="nf-btn">Back to Home</a>
  </div>
</body>
</html>`;
}
