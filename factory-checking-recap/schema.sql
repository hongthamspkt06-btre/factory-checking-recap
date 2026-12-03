-- Factory Checking Recap - D1 schema (run once in the D1 console)
CREATE TABLE IF NOT EXISTS days (
  day  TEXT PRIMARY KEY,      -- yyyy-mm-dd
  json TEXT NOT NULL          -- {tabs:[...], rows:[...]} of that day
);
CREATE TABLE IF NOT EXISTS meta (
  key   TEXT PRIMARY KEY,
  value TEXT
);
INSERT OR IGNORE INTO meta (key, value) VALUES ('ver', '0');
