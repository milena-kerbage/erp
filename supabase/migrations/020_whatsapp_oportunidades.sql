BEGIN;
SET LOCAL search_path TO erp_whatsapp;

CREATE TABLE IF NOT EXISTS lead_ingress (
  message_id TEXT PRIMARY KEY REFERENCES messages(id) ON DELETE CASCADE,
  created BIGINT NOT NULL,
  origin_json TEXT
);
CREATE INDEX IF NOT EXISTS lead_ingress_order ON lead_ingress(created, message_id);
ALTER TABLE lead_ingress ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON lead_ingress FROM PUBLIC, anon, authenticated;
COMMIT;
