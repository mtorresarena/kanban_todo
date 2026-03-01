import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'

let db: Database.Database

export function getDb(): Database.Database {
    if (!db) throw new Error('Database not initialized. Call initDatabase() first.')
    return db
}

export function initDatabase(): void {
    const dbPath = join(app.getPath('userData'), 'stickyboard.db')
    db = new Database(dbPath)

    // Performance & safety settings
    db.pragma('journal_mode = WAL')
    db.pragma('synchronous = NORMAL')
    db.pragma('foreign_keys = ON')
    db.pragma('cache_size = -64000') // 64MB cache

    runMigrations()
}

// SQL inlined to avoid filesystem path issues in packaged Electron app
const MIGRATION_001 = `
CREATE TABLE IF NOT EXISTS boards (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS columns (
  id           TEXT PRIMARY KEY,
  board_id     TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  "order"      INTEGER NOT NULL DEFAULT 0,
  wip_limit    INTEGER,
  color_accent TEXT,
  is_done      INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS labels (
  id          TEXT PRIMARY KEY,
  board_id    TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  color       TEXT NOT NULL DEFAULT '#94A3B8',
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notes (
  id               TEXT PRIMARY KEY,
  board_id         TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
  column_id        TEXT NOT NULL REFERENCES columns(id) ON DELETE CASCADE,
  label_id         TEXT REFERENCES labels(id) ON DELETE SET NULL,
  title            TEXT NOT NULL,
  description      TEXT,
  note_color       TEXT NOT NULL DEFAULT 'yellow'
                    CHECK(note_color IN ('yellow','pink','blue','lilac','mint','peach')),
  is_pinned        INTEGER NOT NULL DEFAULT 0,
  is_blocked       INTEGER NOT NULL DEFAULT 0,
  is_archived      INTEGER NOT NULL DEFAULT 0,
  due_date         TEXT,
  assignee_name    TEXT,
  checklist_total  INTEGER NOT NULL DEFAULT 0,
  checklist_done   INTEGER NOT NULL DEFAULT 0,
  "order"          INTEGER NOT NULL DEFAULT 0,
  created_at       TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at       TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at     TEXT,
  archived_at      TEXT
);

CREATE TABLE IF NOT EXISTS checklist_items (
  id       TEXT PRIMARY KEY,
  note_id  TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  text     TEXT NOT NULL,
  is_done  INTEGER NOT NULL DEFAULT 0,
  "order"  INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_notes_board   ON notes(board_id, is_archived);
CREATE INDEX IF NOT EXISTS idx_notes_column  ON notes(column_id, is_archived, "order");
CREATE INDEX IF NOT EXISTS idx_labels_board  ON labels(board_id);
CREATE INDEX IF NOT EXISTS idx_checklist_note ON checklist_items(note_id, "order");
`

function runMigrations(): void {
    db.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id      INTEGER PRIMARY KEY AUTOINCREMENT,
      name    TEXT NOT NULL UNIQUE,
      run_at  TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `)

    // Backfill color_accent for columns that have none:
    // - is_done=1 → pink, order=0 → yellow, rest → blue
    const MIGRATION_002 = `
UPDATE columns SET color_accent = 'pink'  WHERE color_accent IS NULL AND is_done = 1;
UPDATE columns SET color_accent = 'yellow' WHERE color_accent IS NULL AND "order" = 0;
UPDATE columns SET color_accent = 'blue'   WHERE color_accent IS NULL;
`

    const migrations = [
        { name: '001_initial', sql: MIGRATION_001 },
        { name: '002_column_colors', sql: MIGRATION_002 }
    ]

    const runMigration = db.transaction((name: string, sql: string) => {
        const already = db.prepare('SELECT 1 FROM _migrations WHERE name = ?').get(name)
        if (!already) {
            db.exec(sql)
            db.prepare('INSERT INTO _migrations (name) VALUES (?)').run(name)
            console.log(`[DB] Migration ${name} applied`)
        }
    })

    for (const m of migrations) {
        runMigration(m.name, m.sql)
    }
}

/** Generic transaction wrapper */
export function transaction<T>(fn: () => T): T {
    const t = db.transaction(fn)
    return t()
}
