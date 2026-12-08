import http from "node:http";
import fs from "node:fs";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import worker from "./src/index.js";

const PORT = Number(process.env.PORT || 8787);
const HOST = "127.0.0.1";

const certPath = new URL("./certs/slcm-intermediate.pem", import.meta.url);
if (!fs.existsSync(certPath)) {
  console.warn("⚠ Missing certs/slcm-intermediate.pem — SLCM fetches may fail with TLS error");
}

const DEV_KEY = crypto.randomBytes(32).toString("base64");
const sqlite = new DatabaseSync(":memory:");
sqlite.exec(fs.readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));

function wrapStatement(sql, stmt, params = []) {
  return {
    sql, // Keep track of the SQL query
    bind(...bound) { return wrapStatement(sql, stmt, bound); },
    async first() { return stmt.get(...params) ?? null; },
    async all() { return { results: stmt.all(...params), success: true }; },
    async run() {
      const info = stmt.run(...params);
      return { success: true, meta: { changes: info.changes } };
    }
  };
}

const env = {
  ENCRYPTION_KEY: DEV_KEY,
  DB: {
    prepare(sql) {
      return wrapStatement(sql, sqlite.prepare(sql));
    },
    async batch(stmts) {
      const results = [];
      for (const s of stmts) {
        // If it's a SELECT, use .all(), otherwise use .run()
        if (s.sql.trim().toUpperCase().startsWith("SELECT")) {
          results.push(await s.all());
        } else {
          results.push(await s.run());
        }
      }
      return results;
    }
  }
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${HOST}:${PORT}`);

    if (req.method === "POST" && url.pathname === "/__dev/cron") {
      const tasks = [];
      await worker.scheduled({}, env, { waitUntil: p => tasks.push(p) });
      await Promise.all(tasks);
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true, message: "Cron tick executed." }));
      return;
    }

    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;

    const webReq = new Request(url.toString(), {
      method: req.method,
      headers: req.headers,
      body: req.method === "GET" || req.method === "HEAD" ? undefined : body
    });

    const webRes = await worker.fetch(webReq, env);
    res.statusCode = webRes.status;
    for (const [k, v] of webRes.headers.entries()) {
      if (k.toLowerCase() !== "set-cookie") res.setHeader(k, v);
    }
    if (typeof webRes.headers.getSetCookie === "function") {
      const cookies = webRes.headers.getSetCookie();
      if (cookies.length) res.setHeader("set-cookie", cookies);
    }
    const buf = Buffer.from(await webRes.arrayBuffer());
    res.end(buf);
  } catch (err) {
    res.writeHead(500, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: false, error: err?.message || "Internal error" }));
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Local UI preview running at http://${HOST}:${PORT}`);
});

process.on("SIGINT", () => {
  try { sqlite.close(); } catch { }
  server.close(() => process.exit(0));
});
