CREATE TABLE players (
  id TEXT PRIMARY KEY,
  device_hash TEXT NOT NULL UNIQUE,
  nickname TEXT NOT NULL,
  score REAL NOT NULL DEFAULT 100,
  alive INTEGER NOT NULL DEFAULT 1,
  last_played_at INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX players_top ON players (alive, score DESC);
