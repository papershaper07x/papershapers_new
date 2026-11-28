CREATE TABLE IF NOT EXISTS study_gemini_credentials (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  version TEXT NOT NULL,
  ciphertext TEXT NOT NULL
);
INSERT INTO schema_migrations(version, applied_at) VALUES ('0014_study_gemini_credentials', CURRENT_TIMESTAMP::TEXT) ON CONFLICT DO NOTHING;
