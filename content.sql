-- News and gallery live in their own database so they never use up space for members.
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  published_on TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  cover_id TEXT,
  status TEXT NOT NULL DEFAULT 'draft'
);

CREATE TABLE IF NOT EXISTS photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  src TEXT NOT NULL UNIQUE,
  caption TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY,
  content_type TEXT NOT NULL,
  data BLOB NOT NULL
);

-- The five photos already on the website. Run this file once, when creating the database.
INSERT OR IGNORE INTO photos (id, src) VALUES
  (5, '/assets/img/gallery-52.27-pm.jpeg'),
  (4, '/assets/img/gallery-52.26-pm-2.jpeg'),
  (3, '/assets/img/gallery-52.26-pm.jpeg'),
  (2, '/assets/img/gallery-52.26-pm-1.jpeg'),
  (1, '/assets/img/gallery-52.25-pm.jpeg');
