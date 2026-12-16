-- Number the repeated names that already exist: Bruno, Bruno 2, Bruno 3...
UPDATE players SET nickname = rtrim(substr(nickname, 1, 15)) || ' ' || d.n
FROM (SELECT id, row_number() OVER (PARTITION BY nickname COLLATE NOCASE ORDER BY rowid) AS n FROM players) AS d
WHERE d.id = players.id AND d.n > 1;

CREATE UNIQUE INDEX players_nickname ON players (nickname COLLATE NOCASE);
