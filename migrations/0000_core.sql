-- Core tables: Google sign-in accounts and sessions, cloud usage counters,
-- Waffo orders/plans and contact messages. Applied with
-- `npx wrangler d1 migrations apply DB --env preview --remote` and again
-- with `--env production`.

CREATE TABLE IF NOT EXISTS users_sessions (
  id TEXT PRIMARY KEY,            -- session cookie value
  google_sub TEXT,                -- the Google account's subject id
  email TEXT NOT NULL,
  name TEXT,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_users_sessions_google ON users_sessions(google_sub);

CREATE TABLE IF NOT EXISTS usage_counters (
  user_id TEXT NOT NULL,          -- google_sub
  period_start TEXT NOT NULL,     -- 'YYYY-MM' for subscriptions, 'pack' for one-off packs
  used INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, period_start)
);

CREATE TABLE IF NOT EXISTS orders_plans (
  id TEXT PRIMARY KEY,            -- our order id
  user_id TEXT NOT NULL,
  tier_id TEXT NOT NULL,          -- pro | pro-annual | pack
  kind TEXT NOT NULL,             -- subscription | one_off
  status TEXT NOT NULL,           -- pending | paid | canceled | refunded
  provider TEXT NOT NULL,         -- waffo
  provider_order_id TEXT UNIQUE,  -- Waffo's order id (idempotency)
  amount_usd REAL,
  credits_per_period INTEGER NOT NULL DEFAULT 0,
  period_start TEXT NOT NULL,     -- 'YYYY-MM' month the subscription credits renew in, 'pack' for one-off
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_plans_user ON orders_plans(user_id, status);

CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  ip_hash TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_contact_created ON shipsite_contact_messages(created_at);
