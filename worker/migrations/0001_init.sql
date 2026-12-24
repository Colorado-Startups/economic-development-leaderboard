-- Reference template D1 schema (coloradostartups.org hosts the live database).
CREATE TABLE IF NOT EXISTS verified_ratings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  target_id TEXT NOT NULL,
  rater_hash TEXT NOT NULL,
  weighted_score REAL NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (target_id, rater_hash)
);

CREATE TABLE IF NOT EXISTS proof_vault_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  target_id TEXT NOT NULL,
  cycle_year INTEGER NOT NULL,
  capital_facilitated_usd REAL NOT NULL,
  businesses_assisted_count INTEGER,
  created_at TEXT NOT NULL,
  purge_after TEXT
);
