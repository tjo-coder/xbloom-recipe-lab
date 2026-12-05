-- xBloom Recipe Lab
-- Shared recipe notebook. The public demo does not bind this database:
-- samples ship in lib/seed.ts and visitor edits stay in the browser.
-- lib/d1-repository.ts is the adapter. It stores recipe documents only.
-- Model credentials are not a column and are rejected if attached to a document.
--
-- Apply with the repo's Cloudflare CLI once a database exists. See the README.
--   npx cf d1 migrations apply <database-uuid> --dir db/d1 --local
--   npx cf d1 migrations apply <database-uuid> --dir db/d1

CREATE TABLE IF NOT EXISTS recipes (
  id TEXT PRIMARY KEY,
  schema_version TEXT NOT NULL,
  sample INTEGER NOT NULL DEFAULT 0,
  name_zh TEXT NOT NULL,
  name_en TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  document TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS recipes_updated_at ON recipes (updated_at DESC);
