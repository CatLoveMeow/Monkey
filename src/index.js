import { validateMasterKey, encryptBlob, decryptBlobWithFallback, generateToken, sha256Hex, hashesMatch } from "./crypto.js";
import { verifyAndFetchSLCM, checkStudentSLCM, fetchGpaWithCookie, keepSessionAlive } from "./slcm.js";
import { renderHTML, renderCSS, renderJS, renderAdminHTML, renderAdminJS, render404HTML } from "./ui.js";

const MAX_ACTIVE_BUCKETS = 11; // 11 buckets * 4 subrequests = 44/50 subrequest hard limit
const MAX_SUBREQUESTS_PER_TICK = 44;
const SUBREQUESTS_PER_CHECK = 5;
const MAX_CANARIES_WHEN_SWEEP_PENDING = 3; // 3 canaries * 4 = 12, leaving >= 32 subrequests for sweep
const CHUNK_SIZE = 6;
const D1_BATCH_CHUNK_SIZE = 5;
const MAX_CONSECUTIVE_FAILS = 10;
const ERROR_WIPE_MS = 24 * 60 * 60 * 1000; // 24h continuous errors
const MAX_WAIT_DAYS = 15; // 15-day max safety wipe for Password mode
const SESSION_MAX_HOURS = 12; // 12-hour max for Auto-Session mode
const CLEANUP_DAYS = 7;

const VALID_SEMESTERS = new Set(["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"]);
const VALID_BRANCHES = new Set(["CSE", "IT", "CCE", "AIML", "DS", "CYBER", "ECE", "OTHER"]);
const USERNAME_RE = /^[A-Za-z0-9._-]{2,50}$/;

const IP_RATE_WINDOW_MS = 10 * 60 * 1000;
const IP_RATE_MAX = 60;
const START_FAIL_IP_WINDOW_MS = 30 * 60 * 1000;
const START_FAIL_IP_MAX = 3;
const USER_FAIL_WINDOW_MS = 60 * 60 * 1000;
const USER_FAIL_MAX = 11;

const ICON_B64 = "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";
let ICON_BYTES = null;
let HTML_CACHE = null;
let JS_CACHE = null;
let CSS_CACHE = null;

const HTML_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "no-cache",
  "x-frame-options": "DENY",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  // ADD 'unsafe-inline' TO style-src
  "content-security-policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
};

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);

      if (request.method === "GET" && url.pathname === "/") {
        if (!HTML_CACHE) HTML_CACHE = renderHTML();
        return new Response(HTML_CACHE, { headers: HTML_HEADERS });
      }

      if (request.method === "GET" && url.pathname === "/style.css") {
        if (!CSS_CACHE) CSS_CACHE = renderCSS();
        return new Response(CSS_CACHE, {
          headers: {
            "content-type": "text/css; charset=utf-8",
            "cache-control": "no-cache",
            "x-content-type-options": "nosniff"
          }
        });
      }

      if (request.method === "GET" && url.pathname === "/app.js") {
        if (!JS_CACHE) JS_CACHE = renderJS();
        return new Response(JS_CACHE, {
          headers: {
            "content-type": "application/javascript; charset=utf-8",
            "cache-control": "no-cache",
            "x-content-type-options": "nosniff"
          }
        });
      }

      if (request.method === "GET" && (url.pathname === "/icon.png" || url.pathname === "/favicon.ico")) {
        if (!ICON_BYTES) ICON_BYTES = Uint8Array.from(atob(ICON_B64), c => c.charCodeAt(0));
        return new Response(ICON_BYTES, {
          headers: {
            "content-type": "image/png",
            "cache-control": "public, max-age=86400",
            "x-content-type-options": "nosniff"
          }
        });
      }

      if (request.method === "GET" && url.pathname === "/api/stats") {
        return await handleStats(request, env);
      }

      if (request.method === "GET" && url.pathname === "/api/config") {
        return json(await getReleaseConfig(env.DB));
      }
      if (request.method === "GET" && url.pathname === "/admin") {
        return new Response(renderAdminHTML(), { headers: HTML_HEADERS });
      }
      if (request.method === "GET" && url.pathname === "/admin.js") {
        return new Response(renderAdminJS(), {
          headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-cache" }
        });
      }
      if (request.method === "POST" && url.pathname === "/api/admin/wipe") {
        return await handleAdminWipe(request, env);
      }
      if (request.method === "POST" && url.pathname === "/api/admin/branches") {
        return await handleAdminBranches(request, env);
      }
      if (request.method === "GET" && url.pathname === "/api/admin/users") {
        return await handleAdminUsers(request, env);
      }
      if (request.method === "POST" && url.pathname === "/api/admin/set-canary") {
        return await handleAdminSetCanary(request, env);
      }
      if (request.method === "POST" && url.pathname === "/api/admin/kick") {
        return await handleAdminKick(request, env);
      }
      if (request.method === "POST" && url.pathname === "/api/admin/ban") {
        return await handleAdminBan(request, env);
      }
      if (request.method === "POST" && url.pathname === "/api/admin/reorder") {
        return await handleAdminReorder(request, env);
      }

      if (request.method === "POST" && url.pathname === "/api/start") {
        return await handleStart(request, env);
      }

      if (request.method === "POST" && url.pathname === "/api/start-session") {
        return await handleStartSession(request, env);
      }

      if (request.method === "POST" && url.pathname === "/api/stop") {
        return await handleStop(request, env);
      }

      if (request.method === "POST" && url.pathname === "/api/status") {
        return await handleUserStatus(request, env);
      }

      if (request.method === "POST" && url.pathname === "/api/delete") {
        return await handleDelete(request, env);
      }

      if (request.method === "GET" && !url.pathname.startsWith("/api/")) {
        return new Response(render404HTML(), { status: 404, headers: HTML_HEADERS });
      }
      return json({ ok: false, error: "Not Found" }, 404);
    } catch (err) {
      console.error("Worker Error:", err); // Add this line
      return json({ ok: false, error: "Internal server error." }, 500);
    }
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(runCronTick(env));
  }
};

// ---------------- HELPERS & D1 RATE LIMIT ----------------

function cleanLoginUsername(raw) {
  return String(raw || "").trim().split("@")[0];
}

async function bumpRateLimit(db, key, windowMs) {
  const now = Date.now();
  const row = await db.prepare(`
    INSERT INTO rate_limits (key, count, window_start) VALUES (?, 1, ?)
    ON CONFLICT(key) DO UPDATE SET
      count = CASE WHEN ? - window_start >= ? THEN 1 ELSE count + 1 END,
      window_start = CASE WHEN ? - window_start >= ? THEN ? ELSE window_start END
    RETURNING count
  `).bind(key, now, now, windowMs, now, windowMs, now).first();
  return row?.count || 1;
}

async function checkWindowRate(db, key, windowMs, maxAllowed) {
  const now = Date.now();
  const row = await db.prepare(
    "SELECT count, window_start FROM rate_limits WHERE key = ?"
  ).bind(key).first();
  if (!row || now - row.window_start >= windowMs) {
    return { allowed: true, count: 0, remainingMs: 0 };
  }
  const remainingMs = Math.max(0, windowMs - (now - row.window_start));
  return { allowed: row.count < maxAllowed, count: row.count, remainingMs };
}

async function checkUserFailRate(db, username) {
  return checkWindowRate(db, `ufail:${username}`, USER_FAIL_WINDOW_MS, USER_FAIL_MAX);
}

async function checkIpFailRate(db, ip) {
  return checkWindowRate(db, `ipfail:${ip}`, START_FAIL_IP_WINDOW_MS, START_FAIL_IP_MAX);
}

async function recordUserFail(db, username) {
  return bumpRateLimit(db, `ufail:${username}`, USER_FAIL_WINDOW_MS);
}

async function recordIpFail(db, ip) {
  return bumpRateLimit(db, `ipfail:${ip}`, START_FAIL_IP_WINDOW_MS);
}

async function refundAttempt(db, ip, username) {
  await db.prepare("UPDATE rate_limits SET count = MAX(count - 1, 0) WHERE key IN (?, ?)").bind(`ipfail:${ip}`, `ufail:${username}`).run();
}

async function clearFails(db, username) {
  await db.prepare("DELETE FROM rate_limits WHERE key = ?").bind(`ufail:${username}`).run();
}

function formatLockTime(ms) {
  const totalMins = Math.max(1, Math.ceil(ms / 60000));
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
}

let cachedHmacKey = null;

async function getHashedIp(request, env) {
  const ip = request.headers.get("cf-connecting-ip") || "local";

  if (!cachedHmacKey) {
    const secret = env.ENCRYPTION_KEY;
    if (!secret) {
      throw new Error("ENCRYPTION_KEY secret is missing, cannot hash IPs securely.");
    }
    const rawKey = Uint8Array.from(atob(secret), c => c.charCodeAt(0));
    const master = await crypto.subtle.importKey("raw", rawKey, "HKDF", false, ["deriveKey"]);
    cachedHmacKey = await crypto.subtle.deriveKey(
      { name: "HKDF", hash: "SHA-256", salt: new Uint8Array(0), info: new TextEncoder().encode("slcm-ip-hash-v1") },
      master,
      { name: "HMAC", hash: "SHA-256", length: 256 },
      false,
      ["sign"]
    );
  }

  const signature = await crypto.subtle.sign("HMAC", cachedHmacKey, new TextEncoder().encode(ip));
  return Array.from(new Uint8Array(signature)).map(b => b.toString(16).padStart(2, "0")).join("");
}

async function checkIpRate(request, env, max = IP_RATE_MAX) {
  const ipHash = await getHashedIp(request, env);
  const key = `ip:${ipHash}`;
  const state = await checkWindowRate(env.DB, key, IP_RATE_WINDOW_MS, max);
  if (!state.allowed) return { allowed: false, remainingMs: state.remainingMs };
  await bumpRateLimit(env.DB, key, IP_RATE_WINDOW_MS);
  return { allowed: true, remainingMs: 0 };
}

async function parseJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function extractToken(request, body) {
  const auth = request.headers.get("authorization") || "";
  if (auth.toLowerCase().startsWith("bearer ")) return auth.slice(7).trim();
  return typeof body?.token === "string" ? body.token.trim() : "";
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...extraHeaders
    }
  });
}

// ---------------- API HANDLERS ----------------

async function getReleaseConfig(db) {
  let releaseDateStr = null;
  try {
    const setting = await db.prepare("SELECT value FROM settings WHERE key = 'release_date'").first();
    releaseDateStr = setting?.value ? String(setting.value).trim() : null;
  } catch {
    releaseDateStr = null;
  }
  let isReleaseDay = true;
  let message = "Both modes are available.";
  if (releaseDateStr && /^\d{4}-\d{2}-\d{2}$/.test(releaseDateStr)) {
    const releaseMs = Date.parse(`${releaseDateStr}T00:00:00Z`);
    const unlockMs = releaseMs - 3 * 60 * 60 * 1000;

    // Check if release is > 15 days away
    const daysUntilRelease = (releaseMs - Date.now()) / (1000 * 60 * 60 * 24);

    if (Number.isFinite(unlockMs) && Date.now() < unlockMs) {
      isReleaseDay = false;
      let extraWarning = "";
      if (daysUntilRelease > 15) {
        extraWarning = " ⚠️ NOTE: The release date is more than 15 days away. Password Mode will expire after 15 days for security. You will need to re-enter your password closer to the release date.";
      }
      message = `Results are expected on ${releaseDateStr}. 12-Hour Secure Mode unlocks 3h before.${extraWarning}`;
    }
  }
  let activeBranches = null;
  try {
    const bSetting = await db.prepare("SELECT value FROM settings WHERE key = 'active_branches'").first();
    activeBranches = bSetting?.value || null;
  } catch { }
  return { releaseDate: releaseDateStr, isReleaseDay, message, activeBranches };
}

async function handleStats(request, env) {
  const db = env.DB;
  const ipRate = await checkIpRate(request, env, IP_RATE_MAX);
  if (!ipRate.allowed) {
    return json({ ok: false, error: `Too many requests. Try again in ${formatLockTime(ipRate.remainingMs)}.` }, 429);
  }

  const cacheKey = new Request("https://slcm-stats.internal/api/stats");
  const edgeCache = typeof caches !== "undefined" && caches?.default ? caches.default : null;
  if (edgeCache) {
    try {
      const hit = await edgeCache.match(cacheKey);
      if (hit) return hit;
    } catch {
      // Ignore cache read failures
    }
  }

  const activeRes = await db.prepare(
    "SELECT COUNT(DISTINCT bucket_key) AS active_buckets FROM users WHERE status IN ('WAITING', 'RELEASED_QUEUED')"
  ).first();
  const doneCount = await db.prepare(
    "SELECT COUNT(*) AS cnt FROM users WHERE status = 'DONE'"
  ).first();

  const res = json({
    active_buckets: activeRes?.active_buckets || 0,
    max_buckets: MAX_ACTIVE_BUCKETS,
    completed_users: doneCount?.cnt || 0
  }, 200, { "cache-control": "public, max-age=30" });

  if (edgeCache) {
    try {
      await edgeCache.put(cacheKey, res.clone());
    } catch {
      // Ignore cache write failures (e.g. local dev or transient Cache API errors)
    }
  }
  return res;
}

async function handleStart(request, env) {
  const ip = await getHashedIp(request, env);
  const ipFail = await checkIpFailRate(env.DB, ip);
  if (!ipFail.allowed) {
    return json({
      ok: false,
      error: `Too many failed attempts from your IP (${ipFail.count}/${START_FAIL_IP_MAX}). Blocked for ${formatLockTime(ipFail.remainingMs)}.`
    }, 429);
  }
  const ipRate = await checkIpRate(request, env, IP_RATE_MAX);
  if (!ipRate.allowed) {
    return json({ ok: false, error: `Too many requests from this IP. Try again in ${formatLockTime(ipRate.remainingMs)}.` }, 429);
  }

  const body = await parseJsonBody(request);
  if (!body) return json({ ok: false, error: "Invalid JSON body." }, 400);

  const loginUsername = cleanLoginUsername(body.username);
  const username = loginUsername.toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const semester = String(body.semester || "").trim().toUpperCase();
  const branch = String(body.branch || "").trim().toUpperCase();

  if (!username || !password || !semester || !branch) {
    return json({ ok: false, error: "All fields (Username, Password, Semester, Branch) are required." }, 400);
  }
  if (!USERNAME_RE.test(loginUsername)) {
    return json({ ok: false, error: "Username may only contain letters, numbers, '.', '_', '-' (2–50 chars)." }, 400);
  }
  const bannedSetting = await env.DB.prepare("SELECT value FROM settings WHERE key = 'banned_users'").first();
  const bannedList = bannedSetting?.value ? bannedSetting.value.split(",").filter(Boolean) : [];
  if (bannedList.includes(username)) {
    return json({ ok: false, error: "This account is restricted from using this service." }, 403);
  }
  if (password.length > 256) {
    return json({ ok: false, error: "Password exceeds maximum allowed length." }, 400);
  }
  if (!VALID_SEMESTERS.has(semester)) {
    return json({ ok: false, error: "Invalid semester selected." }, 400);
  }
  const branchesSetting = await env.DB.prepare("SELECT value FROM settings WHERE key = 'active_branches'").first();
  const allowedBranches = branchesSetting?.value ? branchesSetting.value.split(",") : Array.from(VALID_BRANCHES);
  if (!allowedBranches.includes(branch)) {
    return json({ ok: false, error: "This branch is currently not accepting new watchers." }, 400);
  }
  const cnt = await env.DB.prepare(
    "SELECT COUNT(*) AS c FROM users WHERE auth_mode='SESSION' AND status IN ('WAITING','RELEASED_QUEUED') AND username != ?"
  ).bind(username).first();
  if ((cnt?.c || 0) >= 40) {
    return json({ ok: false, error: "Session Mode is full right now. Please use Password Mode." }, 503);
  }
  if (!env.ENCRYPTION_KEY) {
    return json({ ok: false, error: "Server missing ENCRYPTION_KEY secret." }, 500);
  }

  try {
    await validateMasterKey(env.ENCRYPTION_KEY);
  } catch {
    return json({ ok: false, error: "Server ENCRYPTION_KEY is invalid." }, 500);
  }

  const failState = await checkUserFailRate(env.DB, username);
  if (!failState.allowed) {
    return json({
      ok: false,
      error: `Too many failed password attempts (${failState.count}/${USER_FAIL_MAX}) for this ID. Locked for ${formatLockTime(failState.remainingMs)}.`
    }, 429);
  }

  const bucketKey = `${semester}:${branch}`;

  async function hasCapacity() {
    const existingBucket = await env.DB.prepare(
      "SELECT 1 FROM users WHERE bucket_key = ? AND status IN ('WAITING', 'RELEASED_QUEUED') LIMIT 1"
    ).bind(bucketKey).first();
    if (existingBucket) return true;
    const activeBuckets = await env.DB.prepare(
      "SELECT COUNT(DISTINCT bucket_key) AS cnt FROM users WHERE status IN ('WAITING', 'RELEASED_QUEUED')"
    ).first();
    return (activeBuckets?.cnt || 0) < MAX_ACTIVE_BUCKETS;
  }

  if (!(await hasCapacity())) {
    return json({
      ok: false,
      error: `CAPACITY FULL: ${MAX_ACTIVE_BUCKETS}/${MAX_ACTIVE_BUCKETS} unique (Semester, Branch) slots are currently active.`
    }, 429);
  }

  const nowMs = Date.now();
  const now = new Date(nowMs).toISOString();

  const expiresMs = nowMs + MAX_WAIT_DAYS * 86400 * 1000;
  const expiresAt = new Date(expiresMs).toISOString();
  // Atomically reserve an attempt BEFORE calling SLCM (bump is a single upsert, so parallel requests can't slip past the limit)
  const [ipFailCount, userFailCount] = await Promise.all([
    recordIpFail(env.DB, ip),
    recordUserFail(env.DB, username)
  ]);
  if (ipFailCount > START_FAIL_IP_MAX || userFailCount > USER_FAIL_MAX) {
    return json({ ok: false, error: "Too many login attempts. Please wait before trying again." }, 429);
  }

  const outcome = await verifyAndFetchSLCM(loginUsername, password, semester);
  if (!outcome.authFailed) await refundAttempt(env.DB, ip, username);

  if (outcome.authFailed) {
    const left = Math.max(0, START_FAIL_IP_MAX - ipFailCount);
    const lockMsg = left > 0
      ? `Attempt ${ipFailCount}/${START_FAIL_IP_MAX} — ${left} attempt${left === 1 ? "" : "s"} left from this IP before a 30-min block.`
      : `Attempt ${START_FAIL_IP_MAX}/${START_FAIL_IP_MAX} — this IP is now blocked for 30 minutes.`;
    return json({
      ok: false,
      error: `Invalid SLCM credentials for "${loginUsername}". ${lockMsg}`
    }, 401);
  }

  if (outcome.portalError || outcome.parseFailed) {
    return json({
      ok: false,
      error: `SLCM is currently unreachable (${outcome.rawStatus || "Error"}). Nothing was saved — try again in a minute.`
    }, 503);
  }

  await clearFails(env.DB, username);

  if (!(await hasCapacity())) {
    return json({
      ok: false,
      error: `CAPACITY FULL: ${MAX_ACTIVE_BUCKETS}/${MAX_ACTIVE_BUCKETS} unique (Semester, Branch) slots are currently active.`
    }, 429);
  }

  const existingUser = await env.DB.prepare(
    "SELECT token_hash FROM users WHERE username = ?"
  ).bind(username).first();

  const providedToken = extractToken(request, body);
  const reuseToken = existingUser?.token_hash && providedToken &&
    hashesMatch(await sha256Hex(providedToken), existingUser.token_hash);
  const token = reuseToken ? providedToken : generateToken();
  const tokenHash = reuseToken ? existingUser.token_hash : await sha256Hex(token);

  if (outcome.released) {
    const payload = JSON.stringify({ text: outcome.gpaText, data: outcome.gpaData });
    const encGpa = await encryptBlob(payload, env.ENCRYPTION_KEY, username, "gpa");
    await env.DB.prepare(`
      INSERT INTO users (username, login_username, token_hash, enc_password, iv, session_cookie, semester, branch, bucket_key, auth_mode, status, gpa_result, fail_count, first_error_at, last_checked_at, finished_at, expires_at, status_note, created_at)
      VALUES (?, ?, ?, NULL, NULL, NULL, ?, ?, ?, 'PASSWORD', 'DONE', ?, 0, NULL, ?, ?, NULL, 'Verified & fetched immediately. Password not stored.', ?)
      ON CONFLICT(username) DO UPDATE SET
        login_username = excluded.login_username,
        token_hash = excluded.token_hash,
        enc_password = NULL,
        iv = NULL,
        session_cookie = NULL,
        semester = excluded.semester,
        branch = excluded.branch,
        bucket_key = excluded.bucket_key,
        auth_mode = 'PASSWORD',
        status = 'DONE',
        gpa_result = excluded.gpa_result,
        fail_count = 0,
        auth_fail_count = 0,
        first_error_at = NULL,
        last_checked_at = excluded.last_checked_at,
        next_check_at = NULL,
        last_ping_at = NULL,
        finished_at = excluded.finished_at,
        expires_at = NULL,
        status_note = excluded.status_note,
        created_at = excluded.created_at
    `).bind(username, loginUsername, tokenHash, semester, branch, bucketKey, encGpa.blob, now, now, now).run();

    return json({ ok: true, token, message: `Verified! Sem ${semester} GPA is already out — saved & password not stored.` });
  }

  const [encPw, encSess] = await Promise.all([
    encryptBlob(password, env.ENCRYPTION_KEY, username, "pw"),
    outcome.sessionCookie
      ? encryptBlob(outcome.sessionCookie, env.ENCRYPTION_KEY, username, "sess")
      : Promise.resolve(null)
  ]);
  const note = `Verified & queued (${outcome.rawStatus || "Waiting"})`;

  await env.DB.prepare(`
    INSERT INTO users (username, login_username, token_hash, enc_password, iv, session_cookie, semester, branch, bucket_key, auth_mode, status, gpa_result, fail_count, first_error_at, last_checked_at, finished_at, expires_at, status_note, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PASSWORD', 'WAITING', NULL, 0, NULL, ?, NULL, ?, ?, ?)
    ON CONFLICT(username) DO UPDATE SET
      login_username = excluded.login_username,
      token_hash = excluded.token_hash,
      enc_password = excluded.enc_password,
      iv = excluded.iv,
      session_cookie = excluded.session_cookie,
      semester = excluded.semester,
      branch = excluded.branch,
      bucket_key = excluded.bucket_key,
      auth_mode = 'PASSWORD',
      status = 'WAITING',
      gpa_result = NULL,
      fail_count = 0,
      auth_fail_count = 0,
      first_error_at = NULL,
      last_checked_at = excluded.last_checked_at,
      next_check_at = NULL,
      last_ping_at = NULL,
      finished_at = NULL,
      expires_at = excluded.expires_at,
      status_note = excluded.status_note,
      created_at = excluded.created_at
  `).bind(username, loginUsername, tokenHash, encPw.blob, encPw.ivB64, encSess?.blob || null, semester, branch, bucketKey, now, expiresAt, note, now).run();

  return json({ ok: true, token, message: `Password saved. Watching ${bucketKey} in the background.` });
}

async function handleStartSession(request, env) {
  const ip = await getHashedIp(request, env);
  const ipFail = await checkIpFailRate(env.DB, ip);
  if (!ipFail.allowed) {
    return json({
      ok: false,
      error: `Too many failed attempts from your IP (${ipFail.count}/${START_FAIL_IP_MAX}). Blocked for ${formatLockTime(ipFail.remainingMs)}.`
    }, 429);
  }
  const ipRate = await checkIpRate(request, env, IP_RATE_MAX);
  if (!ipRate.allowed) {
    return json({ ok: false, error: `Too many requests from this IP. Try again in ${formatLockTime(ipRate.remainingMs)}.` }, 429);
  }

  const cfg = await getReleaseConfig(env.DB);
  if (!cfg.isReleaseDay) {
    return json({
      ok: false,
      error: `12-Hour Secure Mode is locked until ${cfg.releaseDate}. Please use Password Mode now, or come back on ${cfg.releaseDate}.`
    }, 403);
  }

  const body = await parseJsonBody(request);
  if (!body) return json({ ok: false, error: "Invalid JSON body." }, 400);

  const loginUsername = cleanLoginUsername(body.username);
  const username = loginUsername.toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const semester = String(body.semester || "").trim().toUpperCase();
  const branch = String(body.branch || "").trim().toUpperCase();

  if (!username || !password || !semester || !branch) {
    return json({ ok: false, error: "All fields (Username, Password, Semester, Branch) are required." }, 400);
  }
  if (!USERNAME_RE.test(loginUsername)) {
    return json({ ok: false, error: "Username may only contain letters, numbers, '.', '_', '-' (2–50 chars)." }, 400);
  }
  const bannedSetting = await env.DB.prepare("SELECT value FROM settings WHERE key = 'banned_users'").first();
  const bannedList = bannedSetting?.value ? bannedSetting.value.split(",").filter(Boolean) : [];
  if (bannedList.includes(username)) {
    return json({ ok: false, error: "This account is restricted from using this service." }, 403);
  }
  if (password.length > 256) {
    return json({ ok: false, error: "Password exceeds maximum allowed length." }, 400);
  }
  if (!VALID_SEMESTERS.has(semester)) {
    return json({ ok: false, error: "Invalid semester selected." }, 400);
  }
  const branchesSetting = await env.DB.prepare("SELECT value FROM settings WHERE key = 'active_branches'").first();
  const allowedBranches = branchesSetting?.value ? branchesSetting.value.split(",") : Array.from(VALID_BRANCHES);
  if (!allowedBranches.includes(branch)) {
    return json({ ok: false, error: "This branch is currently not accepting new watchers." }, 400);
  }
  const cnt = await env.DB.prepare(
    "SELECT COUNT(*) AS c FROM users WHERE auth_mode='SESSION' AND status IN ('WAITING','RELEASED_QUEUED') AND username != ?"
  ).bind(username).first();
  if ((cnt?.c || 0) >= 40) {
    return json({ ok: false, error: "Session Mode is full right now. Please use Password Mode." }, 503);
  }
  if (!env.ENCRYPTION_KEY) {
    return json({ ok: false, error: "Server missing ENCRYPTION_KEY secret." }, 500);
  }
  try {
    await validateMasterKey(env.ENCRYPTION_KEY);
  } catch {
    return json({ ok: false, error: "Server ENCRYPTION_KEY is invalid." }, 500);
  }

  const failState = await checkUserFailRate(env.DB, username);
  if (!failState.allowed) {
    return json({
      ok: false,
      error: `Too many failed password attempts (${failState.count}/${USER_FAIL_MAX}) for this ID. Locked for ${formatLockTime(failState.remainingMs)}.`
    }, 429);
  }

  const bucketKey = `${semester}:${branch}`;
  const existingBucket = await env.DB.prepare(
    "SELECT 1 FROM users WHERE bucket_key = ? AND status IN ('WAITING', 'RELEASED_QUEUED') LIMIT 1"
  ).bind(bucketKey).first();
  if (!existingBucket) {
    const activeBuckets = await env.DB.prepare(
      "SELECT COUNT(DISTINCT bucket_key) AS cnt FROM users WHERE status IN ('WAITING', 'RELEASED_QUEUED')"
    ).first();
    if ((activeBuckets?.cnt || 0) >= MAX_ACTIVE_BUCKETS) {
      return json({
        ok: false,
        error: `CAPACITY FULL: ${MAX_ACTIVE_BUCKETS}/${MAX_ACTIVE_BUCKETS} unique (Semester, Branch) slots are currently active.`
      }, 429);
    }
  }

  // Atomically reserve an attempt BEFORE calling SLCM (bump is a single upsert, so parallel requests can't slip past the limit)
  const [ipFailCount, userFailCount] = await Promise.all([
    recordIpFail(env.DB, ip),
    recordUserFail(env.DB, username)
  ]);
  if (ipFailCount > START_FAIL_IP_MAX || userFailCount > USER_FAIL_MAX) {
    return json({ ok: false, error: "Too many login attempts. Please wait before trying again." }, 429);
  }

  const outcome = await verifyAndFetchSLCM(loginUsername, password, semester);
  if (!outcome.authFailed) await refundAttempt(env.DB, ip, username);
  if (outcome.authFailed) {
    const left = Math.max(0, START_FAIL_IP_MAX - ipFailCount);
    const lockMsg = left > 0
      ? `Attempt ${ipFailCount}/${START_FAIL_IP_MAX} — ${left} attempt${left === 1 ? "" : "s"} left from this IP before a 30-min block.`
      : `Attempt ${START_FAIL_IP_MAX}/${START_FAIL_IP_MAX} — this IP is now blocked for 30 minutes.`;
    return json({ ok: false, error: `Invalid SLCM credentials for "${loginUsername}". ${lockMsg}` }, 401);
  }
  if (outcome.portalError || outcome.parseFailed) {
    return json({
      ok: false,
      error: `SLCM is currently unreachable (${outcome.rawStatus || "Error"}). Nothing was saved — try again in a minute.`
    }, 503);
  }

  await clearFails(env.DB, username);

  const nowMs = Date.now();
  const now = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + SESSION_MAX_HOURS * 60 * 60 * 1000).toISOString();

  const existingUser = await env.DB.prepare(
    "SELECT token_hash FROM users WHERE username = ?"
  ).bind(username).first();

  const providedToken = extractToken(request, body);
  const reuseToken = existingUser?.token_hash && providedToken &&
    hashesMatch(await sha256Hex(providedToken), existingUser.token_hash);
  const token = reuseToken ? providedToken : generateToken();
  const tokenHash = reuseToken ? existingUser.token_hash : await sha256Hex(token);

  if (outcome.released) {
    const payload = JSON.stringify({ text: outcome.gpaText, data: outcome.gpaData });
    const encGpa = await encryptBlob(payload, env.ENCRYPTION_KEY, username, "gpa");
    await env.DB.prepare(`
      INSERT INTO users (username, login_username, token_hash, enc_password, iv, session_cookie, semester, branch, bucket_key, auth_mode, status, gpa_result, fail_count, first_error_at, last_checked_at, finished_at, expires_at, status_note, created_at)
      VALUES (?, ?, ?, NULL, NULL, NULL, ?, ?, ?, 'SESSION', 'DONE', ?, 0, NULL, ?, ?, NULL, 'Verified & fetched immediately. Password not stored.', ?)
      ON CONFLICT(username) DO UPDATE SET
        login_username = excluded.login_username,
        token_hash = excluded.token_hash,
        enc_password = NULL,
        iv = NULL,
        session_cookie = NULL,
        semester = excluded.semester,
        branch = excluded.branch,
        bucket_key = excluded.bucket_key,
        auth_mode = 'SESSION',
        status = 'DONE',
        gpa_result = excluded.gpa_result,
        fail_count = 0,
        auth_fail_count = 0,
        first_error_at = NULL,
        last_checked_at = excluded.last_checked_at,
        next_check_at = NULL,
        last_ping_at = NULL,
        finished_at = excluded.finished_at,
        expires_at = NULL,
        status_note = excluded.status_note,
        created_at = excluded.created_at
    `).bind(username, loginUsername, tokenHash, semester, branch, bucketKey, encGpa.blob, now, now, now).run();

    return json({ ok: true, token, message: `Verified! Sem ${semester} GPA is already out — saved & password not stored.` });
  }

  if (!outcome.sessionCookie) {
    return json({ ok: false, error: "SLCM did not return a session cookie. Try again." }, 500);
  }

  const encSess = await encryptBlob(outcome.sessionCookie, env.ENCRYPTION_KEY, username, "sess");
  const note = `Auto-Session active (${SESSION_MAX_HOURS}h max). Password wiped.`;

  await env.DB.prepare(`
    INSERT INTO users (username, login_username, token_hash, enc_password, iv, session_cookie, semester, branch, bucket_key, auth_mode, status, gpa_result, fail_count, first_error_at, last_checked_at, finished_at, expires_at, status_note, created_at)
    VALUES (?, ?, ?, NULL, NULL, ?, ?, ?, ?, 'SESSION', 'WAITING', NULL, 0, NULL, ?, NULL, ?, ?, ?)
    ON CONFLICT(username) DO UPDATE SET
      login_username = excluded.login_username,
      token_hash = excluded.token_hash,
      enc_password = NULL,
      iv = NULL,
      session_cookie = excluded.session_cookie,
      semester = excluded.semester,
      branch = excluded.branch,
      bucket_key = excluded.bucket_key,
      auth_mode = 'SESSION',
      status = 'WAITING',
      gpa_result = NULL,
      fail_count = 0,
      auth_fail_count = 0,
      first_error_at = NULL,
      last_checked_at = excluded.last_checked_at,
      next_check_at = NULL,
      last_ping_at = NULL,
      finished_at = NULL,
      expires_at = excluded.expires_at,
      status_note = excluded.status_note,
      created_at = excluded.created_at
  `).bind(username, loginUsername, tokenHash, encSess.blob, semester, branch, bucketKey, now, expiresAt, note, now).run();

  return json({ ok: true, token, message: `Password wiped! Watching ${bucketKey} via secure session for ${SESSION_MAX_HOURS} hours.` });
}

async function authenticateUser(request, env, body) {
  const ipRate = await checkIpRate(request, env, IP_RATE_MAX);
  if (!ipRate.allowed) {
    return { error: json({ ok: false, error: `Too many requests. Try again in ${formatLockTime(ipRate.remainingMs)}.` }, 429) };
  }
  const username = cleanLoginUsername(body?.username).toLowerCase();
  const token = extractToken(request, body);
  if (!username || !token) {
    return { error: json({ ok: false, error: "Invalid username or access token." }, 401) };
  }

  const user = await env.DB.prepare(
    "SELECT username, login_username, token_hash, semester, branch, bucket_key, auth_mode, status, gpa_result, last_checked_at, finished_at, expires_at, status_note FROM users WHERE username = ?"
  ).bind(username).first();

  const tokenHash = await sha256Hex(token);
  if (!user || !hashesMatch(tokenHash, user.token_hash)) {
    return { error: json({ ok: false, error: "Invalid username or access token." }, 401) };
  }
  return { user };
}

async function handleStop(request, env) {
  const body = await parseJsonBody(request);
  if (!body) return json({ ok: false, error: "Invalid JSON body." }, 400);

  const auth = await authenticateUser(request, env, body);
  if (auth.error) return auth.error;

  if (auth.user.status !== "WAITING" && auth.user.status !== "RELEASED_QUEUED") {
    return json({ ok: true, noop: true, message: `Watcher is already ${auth.user.status}; no active password stored.` });
  }

  const now = new Date().toISOString();
  await env.DB.prepare(`
    UPDATE users
    SET status = 'STOPPED', enc_password = NULL, iv = NULL, session_cookie = NULL, finished_at = ?, status_note = 'Stopped by user. Password wiped.'
    WHERE username = ? AND status IN ('WAITING', 'RELEASED_QUEUED')
  `).bind(now, auth.user.username).run();

  return json({ ok: true, message: `Stopped watcher and wiped encrypted password for ${auth.user.login_username}.` });
}

async function handleDelete(request, env) {
  const body = await parseJsonBody(request);
  if (!body) return json({ ok: false, error: "Invalid JSON body." }, 400);

  const auth = await authenticateUser(request, env, body);
  if (auth.error) return auth.error;

  await env.DB.prepare("DELETE FROM users WHERE username = ?").bind(auth.user.username).run();
  return json({ ok: true, message: `Deleted record for ${auth.user.login_username} from D1.` });
}

async function handleUserStatus(request, env) {
  const body = await parseJsonBody(request);
  if (!body) return json({ ok: false, error: "Invalid JSON body." }, 400);

  const auth = await authenticateUser(request, env, body);
  if (auth.error) return auth.error;

  const u = auth.user;
  let queueInfo = null;
  if (u.status === "RELEASED_QUEUED") {
    const ahead = await env.DB.prepare(
      "SELECT COUNT(*) AS cnt FROM users WHERE bucket_key = ? AND status = 'RELEASED_QUEUED' AND COALESCE(last_checked_at, '') <= COALESCE(?, '') AND username != ?"
    ).bind(u.bucket_key, u.last_checked_at, u.username).first();
    const pos = (ahead?.cnt || 0) + 1;
    queueInfo = `Position #${pos} in release sweep (usually within a few 5-min ticks)`;
  }

  let gpaText = u.gpa_result;
  let gpaData = null;
  if (gpaText && (gpaText.startsWith("v2:") || gpaText.startsWith("v1:") || gpaText.startsWith("enc:"))) {
    try {
      const decrypted = await decryptBlobWithFallback(gpaText, env.ENCRYPTION_KEY, env.ENCRYPTION_KEY_OLD, u.username, "gpa");
      if (decrypted.startsWith("{")) {
        const parsed = JSON.parse(decrypted);
        gpaText = parsed.text || decrypted;
        gpaData = parsed.data || null;
      } else {
        gpaText = decrypted;
      }
    } catch {
      gpaText = "Result saved but decryption failed — contact admin.";
    }
  }

  return json({
    ok: true,
    user: {
      username: u.login_username,
      semester: u.semester,
      branch: u.branch,
      bucket_key: u.bucket_key,
      auth_mode: u.auth_mode || "PASSWORD",
      status: u.status,
      gpa_result: gpaText,
      gpa_data: gpaData,
      last_checked_at: u.last_checked_at,
      finished_at: u.finished_at,
      expires_at: u.expires_at,
      status_note: u.status_note
    },
    queueInfo
  });
}

// ---------------- 5-MIN CRON WORKER ----------------

async function runInChunks(items, size, fn) {
  const results = [];
  for (let i = 0; i < items.length; i += size) {
    const chunk = items.slice(i, i + size);
    const settled = await Promise.allSettled(chunk.map(fn));
    for (let j = 0; j < settled.length; j++) {
      results.push({ item: chunk[j], settled: settled[j] });
    }
    if (i + size < items.length) {
      await new Promise(r => setTimeout(r, 50 + Math.random() * 150));
    }
  }
  return results;
}

function shouldWipeOnPortalError(user, nowMs) {
  const nextFails = (user.fail_count || 0) + 1;
  const firstErrMs = user.first_error_at ? Date.parse(user.first_error_at) : nowMs;
  const elapsedMs = nowMs - firstErrMs;
  return {
    nextFails,
    firstErrorAt: user.first_error_at || new Date(nowMs).toISOString(),
    shouldWipe: nextFails >= MAX_CONSECUTIVE_FAILS && elapsedMs >= ERROR_WIPE_MS
  };
}

async function buildOutcomeStatement(db, user, outcome, isCanary, allPortalErrors, now, nowMs, masterKey) {
  const guardSql = "WHERE username = ? AND status IN ('WAITING', 'RELEASED_QUEUED') AND iv IS ?";

  if (outcome.sessionExpired) {
    const note = isCanary
      ? "Session expired (12h max). Start again. Next user promoted to canary."
      : "Session expired (12h max). Start again.";
    return [db.prepare(
      `UPDATE users SET status = 'SESSION_EXPIRED', session_cookie = NULL, enc_password = NULL, iv = NULL, finished_at = ?, last_checked_at = ?, status_note = ? ${guardSql}`
    ).bind(now, now, note, user.username, user.iv)];
  }

  if (outcome.decryptFailed) {
    return [db.prepare(
      `UPDATE users SET status = 'FAILED', enc_password = NULL, iv = NULL, session_cookie = NULL, finished_at = ?, last_checked_at = ?, status_note = 'Encryption key mismatch — password wiped. Re-register.' ${guardSql}`
    ).bind(now, now, user.username, user.iv)];
  }

  if (outcome.authFailed) {
    const currentFails = (user.auth_fail_count || 0) + 1;

    if (currentFails >= 3) {
      const note = isCanary
        ? "Invalid SLCM credentials (3x) — password wiped. Next user promoted to canary."
        : "Invalid SLCM credentials (3x) — password wiped.";
      return [db.prepare(
        `UPDATE users SET status = 'AUTH_FAILED', enc_password = NULL, iv = NULL, session_cookie = NULL, next_check_at = NULL, finished_at = ?, last_checked_at = ?, status_note = ? ${guardSql}`
      ).bind(now, now, note, user.username, user.iv)];
    } else {
      const nextCheckAt = new Date(nowMs + 60 * 60 * 1000).toISOString();
      return [db.prepare(
        `UPDATE users SET auth_fail_count = ?, last_checked_at = ?, next_check_at = ?, status_note = ? ${guardSql}`
      ).bind(currentFails, now, nextCheckAt, `Auth failed. Retrying in 1 hour (${currentFails}/3)`, user.username, user.iv)];
    }
  }

  if (outcome.released) {
    const payload = JSON.stringify({ text: outcome.gpaText, data: outcome.gpaData });
    const encGpa = await encryptBlob(payload, masterKey, user.username, "gpa");
    const note = isCanary ? "Fetched (Canary). Password wiped." : "Fetched & saved. Password wiped.";
    const stmts = [db.prepare(
      `UPDATE users SET status = 'DONE', gpa_result = ?, enc_password = NULL, iv = NULL, session_cookie = NULL, fail_count = 0, first_error_at = NULL, finished_at = ?, last_checked_at = ?, status_note = ? ${guardSql}`
    ).bind(encGpa.blob, now, now, note, user.username, user.iv)];

    if (isCanary) {
      stmts.push(db.prepare(
        "UPDATE users SET status = 'RELEASED_QUEUED', status_note = 'Branch GPA released! Queued for sweep.' WHERE bucket_key = ? AND status = 'WAITING' AND username != ?"
      ).bind(user.bucket_key, user.username));
    }
    return stmts;
  }

  if (outcome.parseFailed) {
    const errState = shouldWipeOnPortalError(user, nowMs);
    if (errState.shouldWipe) {
      return [db.prepare(
        `UPDATE users SET status = 'FAILED', enc_password = NULL, iv = NULL, session_cookie = NULL, fail_count = ?, finished_at = ?, last_checked_at = ?, status_note = 'Stopped after 24h of SLCM response format errors. Password wiped.' ${guardSql}`
      ).bind(errState.nextFails, now, now, user.username, user.iv)];
    }
    return [db.prepare(
      `UPDATE users SET fail_count = ?, first_error_at = ?, last_checked_at = ?, status_note = ? ${guardSql}`
    ).bind(errState.nextFails, errState.firstErrorAt, now, `${isCanary ? "Canary" : "Sweep"} parse error (${outcome.rawStatus || "Unexpected format"})`, user.username, user.iv)];
  }

  if (outcome.portalError) {
    if (allPortalErrors) {
      const nextCheck = new Date(nowMs + 15 * 60 * 1000).toISOString();
      return [db.prepare(
        `UPDATE users SET last_checked_at = ?, next_check_at = ?, status_note = ? ${guardSql}`
      ).bind(now, nextCheck, `SLCM outage/unreachable (${outcome.rawStatus || "Error"}) — retrying in 15m`, user.username, user.iv)];
    }
    const errState = shouldWipeOnPortalError(user, nowMs);
    if (errState.shouldWipe) {
      return [db.prepare(
        `UPDATE users SET status = 'FAILED', enc_password = NULL, iv = NULL, session_cookie = NULL, fail_count = ?, finished_at = ?, last_checked_at = ?, status_note = 'Stopped after 24h of continuous SLCM errors. Password wiped.' ${guardSql}`
      ).bind(errState.nextFails, now, now, user.username, user.iv)];
    }
    return [db.prepare(
      `UPDATE users SET fail_count = ?, first_error_at = ?, last_checked_at = ?, status_note = ? ${guardSql}`
    ).bind(errState.nextFails, errState.firstErrorAt, now, `${isCanary ? "Canary" : "Sweep"} error (${outcome.rawStatus || "Error"})`, user.username, user.iv)];
  }

  const sessBlob = outcome.sessionCookie
    ? (await encryptBlob(outcome.sessionCookie, masterKey, user.username, "sess")).blob
    : user.session_cookie;
  const tag = outcome.usedCachedSession ? "1-req session" : "fresh login";
  const healthyNote = isCanary
    ? `Checked as canary [${tag}] (${outcome.rawStatus || "Not out yet"})`
    : `Branch released, pending [${tag}] (${outcome.rawStatus || "Pending"})`;
  return [db.prepare(
    `UPDATE users SET session_cookie = ?, fail_count = 0, auth_fail_count = 0, first_error_at = NULL, last_checked_at = ?, status_note = ? ${guardSql}`
  ).bind(sessBlob || null, now, healthyNote, user.username, user.iv)];
}

async function execChunkedBatch(db, stmts) {
  for (let i = 0; i < stmts.length; i += D1_BATCH_CHUNK_SIZE) {
    const chunk = stmts.slice(i, i + D1_BATCH_CHUNK_SIZE);
    try {
      await db.batch(chunk);
    } catch (err) {
      console.error("D1 batch chunk failed, falling back to per-statement:", err);
      for (const stmt of chunk) {
        try {
          await stmt.run();
        } catch (innerErr) {
          console.error("D1 single statement failed:", innerErr);
        }
      }
    }
  }
}

async function runCronTick(env) {
  const nowMs = Date.now();
  const now = new Date(nowMs).toISOString();
  const stmts = [];

  stmts.push(env.DB.prepare(
    "UPDATE users SET status = 'EXPIRED', enc_password = NULL, iv = NULL, session_cookie = NULL, finished_at = ?, status_note = 'Expired after 15-day max wait. Password wiped.' WHERE status IN ('WAITING', 'RELEASED_QUEUED') AND expires_at IS NOT NULL AND expires_at < ?"
  ).bind(now, now));

  const [queuedBatchRes, canariesBatchRes] = await env.DB.batch([
    env.DB.prepare(
      "SELECT COUNT(*) AS cnt FROM users WHERE status = 'RELEASED_QUEUED' AND ((auth_mode = 'PASSWORD' AND enc_password IS NOT NULL AND iv IS NOT NULL) OR (auth_mode = 'SESSION' AND session_cookie IS NOT NULL))"
    ),
    env.DB.prepare(`
      SELECT u.username, u.login_username, u.enc_password, u.iv, u.session_cookie, u.semester, u.bucket_key, u.auth_mode, u.fail_count, u.auth_fail_count, u.first_error_at
      FROM users u
      WHERE u.status = 'WAITING'
        AND ((u.auth_mode = 'PASSWORD' AND u.enc_password IS NOT NULL AND u.iv IS NOT NULL) OR (u.auth_mode = 'SESSION' AND u.session_cookie IS NOT NULL))
        AND (u.expires_at IS NULL OR u.expires_at >= ?)
        AND (u.next_check_at IS NULL OR u.next_check_at <= ?)
        AND u.username = (
          SELECT u2.username FROM users u2
          WHERE u2.bucket_key = u.bucket_key
            AND u2.status = 'WAITING'
            AND ((u2.auth_mode = 'PASSWORD' AND u2.enc_password IS NOT NULL AND u2.iv IS NOT NULL) OR (u2.auth_mode = 'SESSION' AND u2.session_cookie IS NOT NULL))
            AND (u2.next_check_at IS NULL OR u2.next_check_at <= ?)
          ORDER BY u2.is_manual_canary DESC, COALESCE(u2.last_checked_at, '') ASC, u2.created_at ASC
          LIMIT 1
        )
      ORDER BY COALESCE(u.last_checked_at, '') ASC, u.created_at ASC
      LIMIT ?
    `).bind(now, now, now, MAX_ACTIVE_BUCKETS)
  ]);

  const hasQueued = (queuedBatchRes?.results?.[0]?.cnt || 0) > 0;
  const maxCanarySlots = hasQueued
    ? MAX_CANARIES_WHEN_SWEEP_PENDING
    : Math.floor(MAX_SUBREQUESTS_PER_TICK / SUBREQUESTS_PER_CHECK);
  const canariesToCheck = (canariesBatchRes?.results || []).slice(0, maxCanarySlots);

  // Sweep gets budget first; pings only use what is left
  const canaryBudget = canariesToCheck.length * SUBREQUESTS_PER_CHECK;
  const remainingSlots = Math.max(0, Math.floor((MAX_SUBREQUESTS_PER_TICK - canaryBudget) / SUBREQUESTS_PER_CHECK));

  let queuedToCheck = [];
  if (remainingSlots > 0) {
    const queuedRes = await env.DB.prepare(`
      SELECT username, login_username, enc_password, iv, session_cookie, semester, bucket_key, auth_mode, fail_count, auth_fail_count, first_error_at
      FROM users
      WHERE status = 'RELEASED_QUEUED'
        AND ((auth_mode = 'PASSWORD' AND enc_password IS NOT NULL AND iv IS NOT NULL) OR (auth_mode = 'SESSION' AND session_cookie IS NOT NULL))
        AND (expires_at IS NULL OR expires_at >= ?)
        AND (next_check_at IS NULL OR next_check_at <= ?)
      ORDER BY sweep_order ASC, COALESCE(last_checked_at, '') ASC, created_at ASC
      LIMIT ?
    `).bind(now, now, remainingSlots).all();
    queuedToCheck = queuedRes.results || [];
  }

  // Keep-alive pings: use leftover budget after canaries and sweep; never ping a canary
  let pingRows = [];
  const pingLimit = Math.min(25, Math.max(0, MAX_SUBREQUESTS_PER_TICK - canaryBudget - queuedToCheck.length * SUBREQUESTS_PER_CHECK));
  if (pingLimit > 0) {
    const busy = new Set(canariesToCheck.map(c => c.username));
    const idle = await env.DB.prepare(`
      SELECT username, session_cookie FROM users
      WHERE auth_mode = 'SESSION'
        AND status = 'WAITING'
        AND session_cookie IS NOT NULL
        AND (expires_at IS NULL OR expires_at >= ?)
        AND MAX(COALESCE(last_ping_at, ''), COALESCE(last_checked_at, '')) < ?
      ORDER BY MAX(COALESCE(last_ping_at, ''), COALESCE(last_checked_at, '')) ASC
      LIMIT ?
    `).bind(now, new Date(nowMs - 10 * 60 * 1000).toISOString(), pingLimit + busy.size).all();
    pingRows = (idle.results || []).filter(r => !busy.has(r.username)).slice(0, pingLimit);
  }

  const [canaryOutcomes, queuedOutcomes, pingOutcomes] = await Promise.all([
    runInChunks(canariesToCheck, CHUNK_SIZE, c => checkStudentSLCM(c, env.ENCRYPTION_KEY, env.ENCRYPTION_KEY_OLD)),
    runInChunks(queuedToCheck, CHUNK_SIZE, u => checkStudentSLCM(u, env.ENCRYPTION_KEY, env.ENCRYPTION_KEY_OLD)),
    runInChunks(pingRows, CHUNK_SIZE, async r => {
      const cookie = await decryptBlobWithFallback(r.session_cookie, env.ENCRYPTION_KEY, env.ENCRYPTION_KEY_OLD, r.username, "sess");
      return keepSessionAlive(cookie);
    })
  ]);

  for (const { item, settled } of pingOutcomes) {
    const verdict = settled.status === "fulfilled" ? settled.value : "unknown";
    if (verdict === "alive") {
      stmts.push(env.DB.prepare("UPDATE users SET last_ping_at = ? WHERE username = ? AND status = 'WAITING'").bind(now, item.username));
    } else if (verdict === "dead") {
      stmts.push(env.DB.prepare(
        "UPDATE users SET status = 'SESSION_EXPIRED', session_cookie = NULL, iv = NULL, finished_at = ?, status_note = ? WHERE username = ? AND status = 'WAITING'"
      ).bind(now, "SLCM session expired while idle. Start again (Password Mode is more reliable).", item.username));
    }
    // "unknown" (network error / 5xx): leave the session alone, try again next tick
  }

  const allOutcomes = [...canaryOutcomes, ...queuedOutcomes];
  const allPortalErrors = allOutcomes.length >= 2 && allOutcomes.every(({ settled }) => {
    const o = settled.status === "fulfilled" ? settled.value : { portalError: true };
    return Boolean(o.portalError);
  });

  const buildTasks = [
    ...canaryOutcomes.map(({ item, settled }) => ({ item, settled, isCanary: true })),
    ...queuedOutcomes.map(({ item, settled }) => ({ item, settled, isCanary: false }))
  ];

  const built = await Promise.all(buildTasks.map(async ({ item, settled, isCanary }) => {
    try {
      const outcome = settled.status === "fulfilled"
        ? settled.value
        : { authFailed: false, portalError: true, released: false, rawStatus: "Worker check error" };
      return await buildOutcomeStatement(env.DB, item, outcome, isCanary, allPortalErrors, now, nowMs, env.ENCRYPTION_KEY);
    } catch (err) {
      console.error("Failed building outcome statement for", item.username, err);
      return [];
    }
  }));

  for (const list of built) {
    stmts.push(...list);
  }

  const cutoff = new Date(nowMs - CLEANUP_DAYS * 86400 * 1000).toISOString();
  stmts.push(env.DB.prepare(
    "DELETE FROM users WHERE status IN ('DONE', 'STOPPED', 'AUTH_FAILED', 'SESSION_EXPIRED', 'FAILED', 'EXPIRED') AND finished_at IS NOT NULL AND finished_at < ?"
  ).bind(cutoff));
  stmts.push(env.DB.prepare(
    "DELETE FROM rate_limits WHERE window_start < ?"
  ).bind(nowMs - USER_FAIL_WINDOW_MS));

  if (stmts.length > 0) {
    await execChunkedBatch(env.DB, stmts);
  }
}

function checkAdminAuth(request, env) {
  const authHeader = request.headers.get("x-admin-secret") || "";
  const adminSecret = env.ADMIN_SECRET || "";
  if (!adminSecret || authHeader.length !== adminSecret.length) return false;
  let diff = 0;
  for (let i = 0; i < authHeader.length; i++) {
    diff |= authHeader.charCodeAt(i) ^ adminSecret.charCodeAt(i);
  }
  return diff === 0;
}

async function clearAdminIpRate(request, env) {
  const ipHash = await getHashedIp(request, env);
  await env.DB.prepare("DELETE FROM rate_limits WHERE key = ?").bind(`ip:${ipHash}`).run();
}

async function handleAdminWipe(request, env) {
  const ipRate = await checkIpRate(request, env, 5);
  if (!ipRate.allowed) {
    return json({ ok: false, error: "Too many attempts. Admin access blocked temporarily." }, 429);
  }
  if (!checkAdminAuth(request, env)) {
    return json({ ok: false, error: "Unauthorized" }, 401);
  }

  const now = new Date().toISOString();
  const res = await env.DB.prepare(`
    UPDATE users
    SET status = 'STOPPED', enc_password = NULL, session_cookie = NULL, iv = NULL, finished_at = ?, status_note = 'Stopped by Admin.'
    WHERE status IN ('WAITING', 'RELEASED_QUEUED')
  `).bind(now).run();

  return json({ ok: true, message: `Successfully wiped ${res.meta.changes} active watchers.` });
}

async function handleAdminBranches(request, env) {
  const ipRate = await checkIpRate(request, env, 10);
  if (!ipRate.allowed) {
    return json({ ok: false, error: "Too many attempts. Admin access blocked temporarily." }, 429);
  }
  if (!checkAdminAuth(request, env)) {
    return json({ ok: false, error: "Unauthorized" }, 401);
  }

  const body = await parseJsonBody(request);
  if (!body || !Array.isArray(body.branches)) {
    return json({ ok: false, error: "Invalid branches payload." }, 400);
  }
  const branches = body.branches.filter(b => VALID_BRANCHES.has(b)).join(",");

  await env.DB.prepare(`
    INSERT INTO settings (key, value) VALUES ('active_branches', ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).bind(branches).run();

  return json({ ok: true, message: `Branches updated to: ${branches || "(none)"}` });
}

async function handleAdminUsers(request, env) {
  const ipRate = await checkIpRate(request, env, 20);
  if (!ipRate.allowed) {
    return json({ ok: false, error: "Too many attempts. Admin access blocked temporarily." }, 429);
  }
  if (!checkAdminAuth(request, env)) {
    return json({ ok: false, error: "Unauthorized" }, 401);
  }
  await clearAdminIpRate(request, env);

  const users = await env.DB.prepare(`
    SELECT username, login_username, bucket_key, auth_mode, status, is_manual_canary, sweep_order
    FROM users
    WHERE status IN ('WAITING', 'RELEASED_QUEUED')
    ORDER BY bucket_key ASC, is_manual_canary DESC, sweep_order ASC, COALESCE(last_checked_at, '') ASC, created_at ASC
  `).all();

  return json({ ok: true, users: users.results || [] });
}

async function handleAdminSetCanary(request, env) {
  const ipRate = await checkIpRate(request, env, 20);
  if (!ipRate.allowed) {
    return json({ ok: false, error: "Too many attempts. Admin access blocked temporarily." }, 429);
  }
  if (!checkAdminAuth(request, env)) {
    return json({ ok: false, error: "Unauthorized" }, 401);
  }

  const body = await parseJsonBody(request);
  const username = body?.username;
  const bucket_key = body?.bucket_key;
  if (!username || !bucket_key) {
    return json({ ok: false, error: "Missing username or bucket_key." }, 400);
  }

  await env.DB.prepare("UPDATE users SET is_manual_canary = 0 WHERE bucket_key = ?").bind(bucket_key).run();
  await env.DB.prepare("UPDATE users SET is_manual_canary = 1 WHERE username = ?").bind(username).run();

  return json({ ok: true, message: `Successfully set ${username} as the canary for ${bucket_key}.` });
}

async function handleAdminKick(request, env) {
  const ipRate = await checkIpRate(request, env, 20);
  if (!ipRate.allowed) {
    return json({ ok: false, error: "Too many attempts. Admin access blocked temporarily." }, 429);
  }
  if (!checkAdminAuth(request, env)) {
    return json({ ok: false, error: "Unauthorized" }, 401);
  }

  const body = await parseJsonBody(request);
  const username = String(body?.username || "").trim().toLowerCase();
  if (!username) {
    return json({ ok: false, error: "Missing username." }, 400);
  }

  const res = await env.DB.prepare("DELETE FROM users WHERE username = ?").bind(username).run();
  return json({ ok: true, message: `Removed ${username} (${res.meta.changes} row deleted).` });
}

async function handleAdminBan(request, env) {
  const ipRate = await checkIpRate(request, env, 20);
  if (!ipRate.allowed) {
    return json({ ok: false, error: "Too many attempts. Admin access blocked temporarily." }, 429);
  }
  if (!checkAdminAuth(request, env)) {
    return json({ ok: false, error: "Unauthorized" }, 401);
  }

  const body = await parseJsonBody(request);
  const username = String(body?.username || "").trim().toLowerCase();
  if (!username) {
    return json({ ok: false, error: "Missing username." }, 400);
  }

  const existing = await env.DB.prepare("SELECT value FROM settings WHERE key = 'banned_users'").first();
  const list = existing?.value ? existing.value.split(",").filter(Boolean) : [];
  if (!list.includes(username)) list.push(username);

  await env.DB.batch([
    env.DB.prepare("INSERT INTO settings (key, value) VALUES ('banned_users', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(list.join(",")),
    env.DB.prepare("DELETE FROM users WHERE username = ?").bind(username)
  ]);

  return json({ ok: true, message: `Banned and removed ${username}.` });
}

async function handleAdminReorder(request, env) {
  const ipRate = await checkIpRate(request, env, 30);
  if (!ipRate.allowed) {
    return json({ ok: false, error: "Too many attempts. Admin access blocked temporarily." }, 429);
  }
  if (!checkAdminAuth(request, env)) {
    return json({ ok: false, error: "Unauthorized" }, 401);
  }

  const body = await parseJsonBody(request);
  const order = Array.isArray(body?.order) ? body.order.map(u => String(u).trim().toLowerCase()).filter(Boolean) : [];
  if (order.length === 0) {
    return json({ ok: false, error: "Missing order array." }, 400);
  }

  const stmts = order.map((username, idx) =>
    env.DB.prepare("UPDATE users SET sweep_order = ? WHERE username = ?").bind(idx, username)
  );
  await execChunkedBatch(env.DB, stmts);

  return json({ ok: true, message: `Updated sweep order for ${order.length} user(s).` });
}
