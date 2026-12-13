-- backend-contract.md migration 0001_renders: one row per paid cloud render.
-- Rows older than 24h are deleted by the same lifecycle job that removes the
-- PHOTOS objects (backend/api.mjs cleanupRenders, Worker hourly cron).
CREATE TABLE IF NOT EXISTS renders (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  mode TEXT NOT NULL,
  style TEXT NOT NULL,
  intensity INTEGER NOT NULL,
  result_r2_key TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_renders_account_created ON renders (account_id, created_at);
