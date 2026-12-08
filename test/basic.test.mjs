import test from "node:test";
import assert from "node:assert/strict";
import { parseSemesterJSON } from "../src/parse.js";
import { validateMasterKey, encryptBlob, decryptBlob, decryptBlobWithFallback, generateToken, sha256Hex, hashesMatch } from "../src/crypto.js";
import worker from "../src/index.js";

const TEST_MASTER_KEY = Buffer.from(Uint8Array.from({ length: 32 }, (_, i) => i + 1)).toString("base64");
const TEST_OLD_KEY = Buffer.from(Uint8Array.from({ length: 32 }, (_, i) => i + 9)).toString("base64");

function createMockDB() {
  const rateLimits = new Map();
  return {
    prepare(sql) {
      let args = [];
      const stmt = {
        bind(...b) {
          args = b;
          return stmt;
        },
        async first() {
          if (sql.includes("FROM rate_limits WHERE key = ?")) {
            return rateLimits.get(args[0]) || null;
          }
          if (sql.includes("INSERT INTO rate_limits")) {
            const key = args[0];
            const now = args[1];
            const windowMs = args[3];
            const prev = rateLimits.get(key);
            let next;
            if (!prev || now - prev.window_start >= windowMs) {
              next = { key, count: 1, window_start: now };
            } else {
              next = { key, count: prev.count + 1, window_start: prev.window_start };
            }
            rateLimits.set(key, next);
            return { count: next.count };
          }
          if (sql.includes("COUNT(DISTINCT bucket_key)")) {
            return { active_buckets: 2 };
          }
          if (sql.includes("COUNT(*) AS cnt FROM users WHERE status = 'DONE'")) {
            return { cnt: 5 };
          }
          if (sql.includes("FROM users WHERE username = ?")) {
            return null;
          }
          return null;
        },
        async all() {
          return { results: [] };
        },
        async run() {
          return { success: true };
        }
      };
      return stmt;
    },
    async batch(stmts) {
      return Promise.all(stmts.map(s => s.run()));
    }
  };
}

test("parseSemesterJSON detects empty, waiting, wrong-semester hint, and released GPA", () => {
  const emptyRes = parseSemesterJSON({ IsSuccessfull: false }, "IV");
  assert.equal(emptyRes.released, false);
  assert.equal(emptyRes.rawStatus, "Record not found yet");

  const waitingRes = parseSemesterJSON({
    IsSuccessfull: true,
    InternalMarksList: [{ GPASemesterIII: "8.40", GPASemesterIV: "0.00", CGPA: "8.25" }]
  }, "IV");
  assert.equal(waitingRes.portalError, false);
  assert.equal(waitingRes.released, false);
  assert.match(waitingRes.rawStatus, /Latest: Sem III/);

  const wrongSemRes = parseSemesterJSON({
    IsSuccessfull: true,
    InternalMarksList: [{ GPASemesterII: "8.10", CGPA: "8.05" }]
  }, "IV");
  assert.equal(wrongSemRes.released, false);
  assert.match(wrongSemRes.rawStatus, /Wrong semester\?/);

  const releasedRes = parseSemesterJSON({
    IsSuccessfull: true,
    InternalMarksList: [{
      GPASemesterIII: "8.40",
      GPASemesterIV: "9.12",
      CreditsSemesterIV: "24",
      CGPA: "8.55",
      TotalCredits: "92"
    }]
  }, "IV");
  assert.equal(releasedRes.released, true);
  assert.equal(releasedRes.gpaData.gpa, "9.12");
  assert.equal(releasedRes.gpaData.cgpa, "8.55");
  assert.equal(releasedRes.gpaData.credits, "24");
  assert.equal(releasedRes.gpaData.totalCredits, "92");
});

test("crypto v2 encrypt/decrypt enforces user & purpose domain separation", async () => {
  await validateMasterKey(TEST_MASTER_KEY);
  const { ivB64, blob } = await encryptBlob("s3cr3t-pass", TEST_MASTER_KEY, "name.2400000000", "pw");
  assert.ok(ivB64.length > 0);
  assert.ok(blob.startsWith("v2:"));

  const plain = await decryptBlob(blob, TEST_MASTER_KEY, "name.2400000000", "pw");
  assert.equal(plain, "s3cr3t-pass");

  await assert.rejects(() => decryptBlob(blob, TEST_MASTER_KEY, "other.2400000000", "pw"));
  await assert.rejects(() => decryptBlob(blob, TEST_MASTER_KEY, "name.2400000000", "gpa"));

  const { blob: oldBlob } = await encryptBlob("rotated-gpa", TEST_OLD_KEY, "name.2400000000", "gpa");
  const rotatedPlain = await decryptBlobWithFallback(oldBlob, TEST_MASTER_KEY, TEST_OLD_KEY, "name.2400000000", "gpa");
  assert.equal(rotatedPlain, "rotated-gpa");
  await assert.rejects(() => decryptBlobWithFallback(oldBlob, TEST_MASTER_KEY, null, "name.2400000000", "gpa"));
});

test("sha256Hex, generateToken, and hashesMatch work", async () => {
  const tok = generateToken();
  assert.ok(tok.length >= 40);
  const h1 = await sha256Hex("hello");
  const h2 = await sha256Hex("hello");
  const h3 = await sha256Hex("world");
  assert.equal(hashesMatch(h1, h2), true);
  assert.equal(hashesMatch(h1, h3), false);
  assert.equal(hashesMatch("", h1), false);
});

test("Worker routes serve static assets, stats, and 401 on invalid status token", async () => {
  const env = { DB: createMockDB(), ENCRYPTION_KEY: TEST_MASTER_KEY };

  const homeRes = await worker.fetch(new Request("https://example.com/"), env);
  assert.equal(homeRes.status, 200);
  assert.match(homeRes.headers.get("content-type") || "", /text\/html/);
  const html = await homeRes.text();
  assert.ok(html.includes("SLCMMonkey"));

  const cssRes = await worker.fetch(new Request("https://example.com/style.css"), env);
  assert.equal(cssRes.status, 200);
  assert.match(cssRes.headers.get("content-type") || "", /text\/css/);

  const jsRes = await worker.fetch(new Request("https://example.com/app.js"), env);
  assert.equal(jsRes.status, 200);
  assert.match(jsRes.headers.get("content-type") || "", /application\/javascript/);

  const iconRes = await worker.fetch(new Request("https://example.com/icon.png"), env);
  assert.equal(iconRes.status, 200);
  assert.equal(iconRes.headers.get("content-type"), "image/png");

  const statsRes = await worker.fetch(new Request("https://example.com/api/stats"), env);
  assert.equal(statsRes.status, 200);
  const stats = await statsRes.json();
  assert.equal(stats.active_buckets, 2);
  assert.equal(stats.max_buckets, 11);
  assert.equal(stats.completed_users, 5);

  const statusRes = await worker.fetch(new Request("https://example.com/api/status", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: "name.2400000000", token: "bad-token" })
  }), env);
  assert.equal(statusRes.status, 401);
  const statusJson = await statusRes.json();
  assert.equal(statusJson.ok, false);
});
