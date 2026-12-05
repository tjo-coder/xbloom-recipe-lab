-- xBloom Recipe Lab
-- Long-term D1 store for the Grok Bot team.
-- The public demo does not bind this database. Sample recipes ship in
-- lib/seed.ts and visitor edits stay in the browser. Apply this migration
-- when a shared lab notebook is ready, then construct the repository in
-- lib/d1-repository.ts with the Worker D1 binding.
--
-- Local sketch, once a binding named DB exists:
--   npx wrangler d1 execute xbloom-recipe-lab --local --file=db/d1/0001_recipes.sql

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
