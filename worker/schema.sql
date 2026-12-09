CREATE TABLE IF NOT EXISTS vote_cooldowns (
  ip_hash TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  world TEXT NOT NULL CHECK (world IN ('red', 'blue', 'eden', 'vigridr')),
  last_vote_at INTEGER NOT NULL,
  next_vote_at INTEGER NOT NULL,
  total_votes INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS vote_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip_hash TEXT NOT NULL,
  username TEXT NOT NULL,
  world TEXT NOT NULL CHECK (world IN ('red', 'blue', 'eden', 'vigridr')),
  voted_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS vote_events_voted_at_idx
  ON vote_events(voted_at);

CREATE TRIGGER IF NOT EXISTS log_vote_insert
AFTER INSERT ON vote_cooldowns
BEGIN
  INSERT INTO vote_events (ip_hash, username, world, voted_at)
  VALUES (NEW.ip_hash, NEW.username, NEW.world, NEW.last_vote_at);
END;

CREATE TRIGGER IF NOT EXISTS log_vote_update
AFTER UPDATE ON vote_cooldowns
BEGIN
  INSERT INTO vote_events (ip_hash, username, world, voted_at)
  VALUES (NEW.ip_hash, NEW.username, NEW.world, NEW.last_vote_at);
END;
