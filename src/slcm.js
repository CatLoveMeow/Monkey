import { parseSemesterJSON } from "./parse.js";
import { decryptBlobWithFallback } from "./crypto.js";

const SLCM_BASE = "https://mujslcm.jaipur.manipal.edu";
const BROWSER_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const CGPA_PAGE_PATH = "/Student/Academic/CGPAGPAForStudent";
const CGPA_DATA_PATH = "/Student/Academic/GetCGPAGPAForFaculty";

function extractAntiForgeryToken(html) {
  const m1 = html.match(/name=["']__RequestVerificationToken["'][^>]*value=["']([^"']+)["']/i);
  if (m1) return m1[1];
  const m2 = html.match(/value=["']([^"']+)["'][^>]*name=["']__RequestVerificationToken["']/i);
  return m2 ? m2[1] : null;
}

function extractCookies(headers) {
  let setCookie = [];
  if (typeof headers.getSetCookie === "function") {
    setCookie = headers.getSetCookie();
  } else if (typeof headers.getAll === "function") {
    setCookie = headers.getAll("set-cookie");
  } else {
    const single = headers.get("set-cookie");
    if (single) setCookie = [single];
  }
  return setCookie
    .map(c => c.split(";")[0])
    .filter(c => c && !c.endsWith("=")) // Filter out empty/deleted cookies
    .join("; ");
}

function mergeCookies(oldC, newC) {
  const map = new Map();
  for (const part of `${oldC}; ${newC}`.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) map.set(k, v);
  }
  return Array.from(map.entries()).map(([k, v]) => `${k}=${v}`).join("; ");
}

export async function fetchGpaWithCookie(authCookies, targetSem) {
  const cgpaBody = new URLSearchParams({
    Enrollment: "",
    AcademicYear: "",
    ProgramCode: ""
  }).toString();

  const cgpaRes = await fetch(`${SLCM_BASE}${CGPA_DATA_PATH}`, {
    method: "POST",
    headers: {
      "user-agent": BROWSER_UA,
      "accept": "application/json, text/javascript, */*; q=0.01",
      "content-type": "application/x-www-form-urlencoded; charset=UTF-8",
      "cookie": authCookies,
      "x-requested-with": "XMLHttpRequest",
      "origin": SLCM_BASE,
      "referer": `${SLCM_BASE}${CGPA_PAGE_PATH}`,
      "sec-fetch-dest": "empty",
      "sec-fetch-mode": "cors",
      "sec-fetch-site": "same-origin"
    },
    body: cgpaBody,
    redirect: "manual",
    signal: AbortSignal.timeout(10000)
  });

  const updatedCookies = mergeCookies(authCookies, extractCookies(cgpaRes.headers));

  if (cgpaRes.status === 302 || cgpaRes.status === 401 || cgpaRes.status === 403) {
    await cgpaRes.body?.cancel();
    return { sessionExpired: true, portalError: false, authFailed: false, released: false, subrequests: 1 };
  }
  if (cgpaRes.status >= 400) {
    await cgpaRes.body?.cancel();
    return { authFailed: false, portalError: true, released: false, subrequests: 1, rawStatus: `GPA endpoint HTTP ${cgpaRes.status}` };
  }

  const contentType = (cgpaRes.headers.get("content-type") || "").toLowerCase();
  if (!contentType.includes("application/json")) {
    await cgpaRes.body?.cancel();
    return { sessionExpired: true, portalError: false, authFailed: false, released: false, subrequests: 1 };
  }

  try {
    const data = await cgpaRes.json();
    return { ...parseSemesterJSON(data, targetSem), sessionCookie: updatedCookies, subrequests: 1 };
  } catch {
    return { authFailed: false, portalError: true, parseFailed: true, released: false, subrequests: 1, rawStatus: "Malformed JSON from SLCM" };
  }
}

export async function verifyAndFetchSLCM(loginUsername, password, targetSem) {
  let subrequests = 0;
  try {
    // Subrequest 1: GET login page for __RequestVerificationToken & cookie
    subrequests++;
    const loginPageRes = await fetch(`${SLCM_BASE}/`, {
      headers: {
        "user-agent": BROWSER_UA,
        "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
      },
      redirect: "manual",
      signal: AbortSignal.timeout(10000)
    });
    if (loginPageRes.status >= 400) {
      await loginPageRes.body?.cancel();
      return { authFailed: false, portalError: true, released: false, subrequests, rawStatus: `Portal HTTP ${loginPageRes.status}` };
    }
    const loginHtml = await loginPageRes.text();
    const initialCookies = extractCookies(loginPageRes.headers);

    const token = extractAntiForgeryToken(loginHtml);
    if (!token) return { authFailed: false, portalError: true, released: false, subrequests, rawStatus: "Portal unreachable" };

    // Subrequest 2: POST credentials (Student login: LoginFor = 2, EmailFor = @muj.manipal.edu)
    subrequests++;
    const form = new URLSearchParams({
      __RequestVerificationToken: token,
      UserName: loginUsername,
      Password: password,
      EmailFor: "@muj.manipal.edu",
      LoginFor: "2"
    });

    const loginPostRes = await fetch(`${SLCM_BASE}/`, {
      method: "POST",
      headers: {
        "user-agent": BROWSER_UA,
        "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "cache-control": "max-age=0",
        "content-type": "application/x-www-form-urlencoded",
        "cookie": initialCookies,
        "origin": SLCM_BASE,
        "referer": `${SLCM_BASE}/`,
        "sec-fetch-dest": "document",
        "sec-fetch-mode": "navigate",
        "sec-fetch-site": "same-origin",
        "sec-fetch-user": "?1",
        "upgrade-insecure-requests": "1"
      },
      body: form.toString(),
      redirect: "manual",
      signal: AbortSignal.timeout(10000)
    });

    let authCookies = mergeCookies(initialCookies, extractCookies(loginPostRes.headers));

    if (loginPostRes.status === 200) {
      const postBody = await loginPostRes.text();
      const errMatch = postBody.match(/field-validation-error[^>]*>([^<]+)</i);
      const errText = errMatch ? errMatch[1].trim() : "";
      if (/invalid\s+credentials|invalid\s+user|invalid\s+password/i.test(postBody) ||
        /invalid\s+(credentials|user|password)/i.test(errText)) {
        return { authFailed: true, portalError: false, subrequests };
      }
      return { authFailed: false, portalError: true, released: false, subrequests, rawStatus: errText || "Login page returned 200 without redirect" };
    }

    if (loginPostRes.status >= 400) {
      await loginPostRes.body?.cancel();
      return { authFailed: false, portalError: true, released: false, subrequests, rawStatus: `Login HTTP ${loginPostRes.status}` };
    }

    await loginPostRes.body?.cancel();

    if (loginPostRes.status >= 300 && loginPostRes.status < 400) {
      const loc = loginPostRes.headers.get("location") || "";
      let pathLower = "";
      try {
        pathLower = new URL(loc, SLCM_BASE).pathname.toLowerCase();
      } catch {
        pathLower = loc.toLowerCase();
      }
      if (pathLower === "/" || pathLower.endsWith("/login") || pathLower.includes("/home/logout")) {
        return { authFailed: true, portalError: false, subrequests };
      }
      if (!pathLower.includes("/home/dashboard") && !pathLower.includes("/home/index")) {
        return { authFailed: false, portalError: true, released: false, subrequests, rawStatus: `Unexpected login redirect: ${pathLower || loc}` };
      }
    }

    // Subrequest 3: Visit CGPA page so ASP.NET MVC initializes controller/menu session permissions
    subrequests++;
    const pageRes = await fetch(`${SLCM_BASE}${CGPA_PAGE_PATH}`, {
      headers: {
        "user-agent": BROWSER_UA,
        "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "cookie": authCookies,
        "referer": `${SLCM_BASE}/Home/Dashboard`
      },
      redirect: "manual",
      signal: AbortSignal.timeout(10000)
    });
    authCookies = mergeCookies(authCookies, extractCookies(pageRes.headers));
    await pageRes.body?.cancel();

    // Subrequest 4: POST AJAX JSON endpoint
    const gpaOutcome = await fetchGpaWithCookie(authCookies, targetSem);
    subrequests += gpaOutcome.subrequests || 1;
    if (gpaOutcome.sessionExpired) {
      return { authFailed: false, portalError: true, released: false, subrequests, rawStatus: "GPA endpoint rejected session" };
    }
    return { ...gpaOutcome, subrequests };
  } catch (err) {
    const reason = err?.name === "TimeoutError"
      ? "Network timeout"
      : `Fetch error: ${err?.cause?.code || err?.message || "unknown"}`;
    return { authFailed: false, portalError: true, released: false, subrequests, rawStatus: reason };
  }
}

export async function checkStudentSLCM(userRow, masterKeyB64, fallbackKeyB64 = null) {
  if (userRow.auth_mode === "SESSION") {
    if (!userRow.session_cookie) {
      return { authFailed: true, sessionExpired: true, portalError: false, released: false, subrequests: 0 };
    }
    try {
      const savedCookie = await decryptBlobWithFallback(userRow.session_cookie, masterKeyB64, fallbackKeyB64, userRow.username, "sess");
      const fastRes = await fetchGpaWithCookie(savedCookie, userRow.semester);
      const spent = fastRes.subrequests || 1;
      if (fastRes.sessionExpired) {
        return { authFailed: false, sessionExpired: true, portalError: false, released: false, subrequests: spent };
      }
      return { ...fastRes, usedCachedSession: true, subrequests: spent };
    } catch {
      return { authFailed: false, decryptFailed: true, portalError: false, released: false, subrequests: 0 };
    }
  }

  let password;
  try {
    password = await decryptBlobWithFallback(userRow.enc_password, masterKeyB64, fallbackKeyB64, userRow.username, "pw");
  } catch {
    return { authFailed: false, decryptFailed: true, portalError: false, released: false, subrequests: 0 };
  }

  let spent = 0;
  if (userRow.session_cookie) {
    try {
      const savedCookie = await decryptBlobWithFallback(userRow.session_cookie, masterKeyB64, fallbackKeyB64, userRow.username, "sess");
      const fastRes = await fetchGpaWithCookie(savedCookie, userRow.semester);
      spent += fastRes.subrequests || 1;
      if (!fastRes.sessionExpired) {
        return { ...fastRes, usedCachedSession: true, subrequests: spent };
      }
    } catch {
      // Fall through to full login
    }
  }

  const fullRes = await verifyAndFetchSLCM(userRow.login_username, password, userRow.semester);
  return { ...fullRes, subrequests: spent + (fullRes.subrequests || 0) };
}

export async function keepSessionAlive(authCookies) {
  try {
    const res = await fetch(`${SLCM_BASE}/Home/Dashboard`, {
      method: "GET",
      headers: {
        "user-agent": BROWSER_UA,
        "cookie": authCookies,
        "referer": `${SLCM_BASE}/Home/Index`
      },
      redirect: "manual",
      signal: AbortSignal.timeout(5000)
    });
    await res.body?.cancel();

    if (res.status === 200) return "alive";
    if (res.status === 401 || res.status === 403) return "dead";
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location") || "";
      let path = loc.toLowerCase();
      try { path = new URL(loc, SLCM_BASE).pathname.toLowerCase(); } catch { }
      // Redirect to login/logout/root = session is gone
      if (path === "/" || path.includes("login") || path.includes("logout")) return "dead";
      return "alive";
    }
    return "unknown"; // 5xx etc: do not punish the user
  } catch {
    return "unknown"; // timeout / network error
  }
}
