# SLCMMonkey

An automated, serverless MUJ SLCM GPA poller running on Cloudflare Workers and Cloudflare D1. Every 5 minutes, it checks a single "canary" student per branch/semester bucket; once that student's GPA is released, it sweeps the remaining queued students in the same bucket, encrypts their results, and immediately wipes their credentials.

## Option 1: Use the Hosted Site

If you don't want to host it yourself, you can use the hosted instance directly:

- **Live Site:** https://slcm-gpa-watcher.mujfish.workers.dev

## Option 2: Self-Host Your Own

### Security Model & Trust

Because this is a server-side tool, the operator technically has the ability to decrypt your password while it is waiting in the database. We mitigate this by wiping the password the exact second your GPA is fetched, and we offer a 12-hour Session Mode that never stores your password. If you do not trust the person hosting this, self-host it.

- **Password Mode:** Your SLCM password is encrypted with AES-GCM using the worker's `ENCRYPTION_KEY` before being stored in D1. Credentials are wiped automatically as soon as your GPA is fetched, after 3 consecutive auth failures, after 24 hours of continuous portal/parse errors, or after the **15-day maximum wait** (`expires_at`).
- **Session Mode:** Instead of storing your password, you provide an active SLCM session cookie (`ASP.NET_SessionId`), which is encrypted in D1 and used for up to **12 hours** (`SESSION_EXPIRED` thereafter).
- **Zero-Retention on Completion:** Once a check succeeds (`DONE`) or terminates (`FAILED`, `AUTH_FAILED`, `EXPIRED`, `STOPPED`), `enc_password`, `iv`, and `session_cookie` are set to `NULL` in D1.


### Setup Instructions

1. **Install dependencies and configure `wrangler.toml`:**

   ```bash
   npm install
   cp wrangler.toml.example wrangler.toml
   ```

2. **Create the D1 database and apply the schema:**

   ```bash
   npx wrangler d1 create slcm_watcher_db
   # Paste the returned database_id into wrangler.toml
   npx wrangler d1 execute slcm_watcher_db --remote --file=./schema.sql
   ```

3. **Set the `ENCRYPTION_KEY` and `ADMIN_SECRET` secrets:**

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))" | npx wrangler secret put ENCRYPTION_KEY
   npx wrangler secret put ADMIN_SECRET
   ```

4. **Deploy:**

   ```bash
   npm run deploy
   ```

### Local Development

`local-dev.mjs` expects `certs/slcm-intermediate.pem` to trust SLCM's intermediate certificate locally (export the intermediate certificate from `https://mujslcm.jaipur.manipal.edu` in your browser and save it as `certs/slcm-intermediate.pem`).

```bash
npm run dev:local
# Trigger one manual cron tick locally:
curl -X POST http://127.0.0.1:8787/__dev/cron
```

## Legal Disclaimer

This project is an independent, open-source tool and is **not affiliated with, endorsed by, or connected to Manipal University Jaipur (MUJ)** or its official SLCM portal. Use it at your own risk.
