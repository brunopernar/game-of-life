CREATE TABLE players (
  id TEXT PRIMARY KEY,
  device_hash TEXT NOT NULL,
  nickname TEXT NOT NULL,
  score REAL NOT NULL DEFAULT 100,
  alive INTEGER NOT NULL DEFAULT 1,
  last_played_at INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX players_device ON players (device_hash, alive);

CREATE INDEX players_top ON players (alive, score DESC);
