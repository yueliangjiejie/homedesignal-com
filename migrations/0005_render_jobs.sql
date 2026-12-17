-- No photos or user instructions in this ledger.
CREATE TABLE IF NOT EXISTS render_jobs (
  user_id TEXT NOT NULL,
  request_id TEXT NOT NULL,
  period_start TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('pending','complete','failed')),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, request_id)
);
CREATE INDEX IF NOT EXISTS render_pending ON render_jobs(user_id, period_start, state, created_at);
