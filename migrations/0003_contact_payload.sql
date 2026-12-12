-- Contact rows carry the page they were sent from and the visitor's fields
-- as one JSON payload (id "msg_" + 16 hex, path, payload, created_at);
-- email/message stay in their own columns for the per-address rate limit.
ALTER TABLE shipsite_contact_messages ADD COLUMN path TEXT;
ALTER TABLE shipsite_contact_messages ADD COLUMN payload TEXT;
