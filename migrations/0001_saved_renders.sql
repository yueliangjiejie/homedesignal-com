CREATE TABLE IF NOT EXISTS saved_renders (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, capability TEXT NOT NULL, style TEXT NOT NULL, strength INTEGER, result_ref TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_saved_renders_user ON saved_renders(user_id, created_at);
