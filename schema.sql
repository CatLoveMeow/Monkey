CREATE TABLE IF NOT EXISTS users (
  username TEXT PRIMARY KEY,
  login_username TEXT NOT NULL,
  token_hash TEXT,
  enc_password TEXT,
  iv TEXT,
  session_cookie TEXT,
  semester TEXT NOT NULL,
  branch TEXT NOT NULL,
  bucket_key TEXT NOT NULL,
  auth_mode TEXT NOT NULL DEFAULT 'PASSWORD', -- PASSWORD | SESSION
  status TEXT NOT NULL DEFAULT 'WAITING', -- WAITING | RELEASED_QUEUED | DONE | STOPPED | AUTH_FAILED | FAILED | EXPIRED
  gpa_result TEXT,
  fail_count INTEGER NOT NULL DEFAULT 0,
  auth_fail_count INTEGER NOT NULL DEFAULT 0,
  first_error_at TEXT,
  last_checked_at TEXT,
  next_check_at TEXT,
  last_ping_at TEXT,
  is_manual_canary INTEGER NOT NULL DEFAULT 0,
  sweep_order INTEGER NOT NULL DEFAULT 999999,
  finished_at TEXT,
  expires_at TEXT,
  status_note TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_bucket_status ON users(bucket_key, status, last_checked_at, created_at);
CREATE INDEX IF NOT EXISTS idx_cleanup ON users(finished_at) WHERE finished_at IS NOT NULL;

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 1,
  window_start INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
