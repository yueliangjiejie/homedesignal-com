-- 0000_core.sql was edited after it had been applied, so users_sessions,
-- usage_counters and orders_plans never reached the remote databases.
-- Recreate them here (idempotent).

CREATE TABLE IF NOT EXISTS users_sessions (
  id TEXT PRIMARY KEY,
  google_sub TEXT,
  email TEXT NOT NULL,
  name TEXT,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_users_sessions_google ON users_sessions(google_sub);

CREATE TABLE IF NOT EXISTS usage_counters (
  user_id TEXT NOT NULL,
  period_start TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, period_start)
);

CREATE TABLE IF NOT EXISTS orders_plans (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  tier_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  status TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_order_id TEXT UNIQUE,
  amount_usd REAL,
  credits_per_period INTEGER NOT NULL DEFAULT 0,
  period_start TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_plans_user ON orders_plans(user_id, status);
