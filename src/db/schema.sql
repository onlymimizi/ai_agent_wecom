PRAGMA foreign_keys=ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  timezone TEXT,
  preferences TEXT,
  plan_type TEXT,
  city TEXT,
  lat REAL,
  lon REAL,
  wecom_webhook TEXT,
  wecom_userid TEXT
);

CREATE TABLE IF NOT EXISTS context_memory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  timestamp INTEGER,
  role TEXT,
  message TEXT,
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER DEFAULT 1,
  notion_id TEXT UNIQUE,
  title TEXT,
  due_time TEXT,
  status TEXT DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS reminders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER DEFAULT 1,
  event_type TEXT,
  trigger_time INTEGER,
  message TEXT,
  status TEXT,
  sent_at INTEGER
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  plan TEXT,
  payment_status TEXT,
  start_date TEXT,
  end_date TEXT
);