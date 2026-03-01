-- StickyBoard — Initial Schema (Migration 001)
-- Based on PRD v2.0 §7 Data Model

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
  is_done      INTEGER NOT NULL DEFAULT 0   -- 1 = this column triggers completedAt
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

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_notes_board   ON notes(board_id, is_archived);
CREATE INDEX IF NOT EXISTS idx_notes_column  ON notes(column_id, is_archived, "order");
CREATE INDEX IF NOT EXISTS idx_notes_due     ON notes(due_date) WHERE due_date IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_labels_board  ON labels(board_id);
CREATE INDEX IF NOT EXISTS idx_checklist_note ON checklist_items(note_id, "order");
