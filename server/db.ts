import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_DIR = path.join(process.cwd(), 'data');
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const DB_PATH = process.env.DB_PATH || path.join(DB_DIR, 'worktime.db');

export const db = new Database(DB_PATH);

// Enable WAL mode for better concurrency
db.pragma('journal_mode = WAL');

export function initDb() {
  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      password_hash TEXT,
      is_admin INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    )
  `);

  // Work records table (with nullable level3 for Leave type)
  db.exec(`
    CREATE TABLE IF NOT EXISTS work_records (
      id TEXT PRIMARY KEY,
      engineer TEXT NOT NULL,
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      level1 TEXT NOT NULL,
      level2 TEXT NOT NULL,
      level3 TEXT,
      note TEXT,
      is_overtime INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    )
  `);

  // Migrate old table if level3 is still NOT NULL
  try {
    const colInfo = db.prepare("PRAGMA table_info(work_records)").all() as Array<{ name: string; notnull: number }>;
    const level3Col = colInfo.find((c) => c.name === 'level3');
    if (level3Col && level3Col.notnull === 1) {
      db.exec(`
        CREATE TABLE work_records_new (
          id TEXT PRIMARY KEY,
          engineer TEXT NOT NULL,
          date TEXT NOT NULL,
          start_time TEXT NOT NULL,
          end_time TEXT NOT NULL,
          duration_minutes INTEGER NOT NULL,
          level1 TEXT NOT NULL,
          level2 TEXT NOT NULL,
          level3 TEXT,
          note TEXT,
          is_overtime INTEGER NOT NULL DEFAULT 0,
          created_at INTEGER NOT NULL DEFAULT (unixepoch())
        );
        INSERT INTO work_records_new SELECT * FROM work_records;
        DROP TABLE work_records;
        ALTER TABLE work_records_new RENAME TO work_records;
      `);
    }
  } catch {
    // Ignore migration errors
  }
  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      password_hash TEXT,
      is_admin INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    )
  `);

  // Work records table
  db.exec(`
    CREATE TABLE IF NOT EXISTS work_records (
      id TEXT PRIMARY KEY,
      engineer TEXT NOT NULL,
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      level1 TEXT NOT NULL,
      level2 TEXT NOT NULL,
      level3 TEXT NOT NULL,
      note TEXT,
      is_overtime INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    )
  `);

  // Create indexes
  db.exec(`CREATE INDEX IF NOT EXISTS idx_records_date ON work_records(date)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_records_engineer ON work_records(engineer)`);

  // Insert default admin if not exists
  const adminExists = db.prepare('SELECT 1 FROM users WHERE name = ?').get('Admin');
  if (!adminExists) {
    // Admin password will be set via bcrypt in user route init
    db.prepare(`
      INSERT INTO users (name, password_hash, is_admin)
      VALUES ('Admin', NULL, 1)
    `).run();
  }

  // Insert engineers if not exists
  const engineers = [
    'Jack Xiao', 'Terry Nie', 'Jonathan Li', 'Penghui Li',
    'Will Xu', 'Jeton Zhou', 'Ricky Zhang', 'Aaron Yao'
  ];
  const insertEng = db.prepare(`
    INSERT OR IGNORE INTO users (name, password_hash, is_admin)
    VALUES (?, NULL, 0)
  `);
  for (const eng of engineers) {
    insertEng.run(eng);
  }
}
