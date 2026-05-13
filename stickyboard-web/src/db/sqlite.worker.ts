/**
 * StickyBoard SQLite WASM Web Worker
 * ─────────────────────────────────────────────────────────────────────────────
 * Runs SQLite entirely inside a Web Worker to keep the main thread non-blocking.
 * Uses OPFS (Origin Private File System) for persistent local storage.
 *
 * Communication: postMessage({ id, type, payload }) → response: { id, result/error }
 */

import sqlite3InitModule from '@sqlite.org/sqlite-wasm'

const DB_FILENAME = 'stickyboard.sqlite3'

let db: any = null

// ── Schema SQL ────────────────────────────────────────────────────────────────
const SCHEMA_SQL = `
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

CREATE TABLE IF NOT EXISTS _migrations (
  version INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL DEFAULT (datetime('now'))
);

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

CREATE INDEX IF NOT EXISTS idx_notes_board    ON notes(board_id, is_archived);
CREATE INDEX IF NOT EXISTS idx_notes_column   ON notes(column_id, is_archived, "order");
CREATE INDEX IF NOT EXISTS idx_notes_due      ON notes(due_date) WHERE due_date IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_labels_board   ON labels(board_id);
CREATE INDEX IF NOT EXISTS idx_checklist_note ON checklist_items(note_id, "order");
`

// ── Init ──────────────────────────────────────────────────────────────────────
async function initDb() {
    const sqlite3 = await sqlite3InitModule({
        print: console.log,
        printErr: console.error
    })

    // Use OPFS if available (persistent across browser sessions)
    if ('opfs' in sqlite3) {
        db = new sqlite3.oo1.OpfsDb(DB_FILENAME)
        console.log('[SQLite Worker] Using OPFS storage:', DB_FILENAME)
    } else {
        // Fallback: in-memory (data lost on page close — should not happen in modern browsers)
        db = new sqlite3.oo1.DB(DB_FILENAME, 'ct')
        console.warn('[SQLite Worker] OPFS not available — using in-memory fallback!')
    }

    // Apply schema
    db.exec(SCHEMA_SQL)

    // Run onboarding if first launch
    ensureOnboarding()

    self.postMessage({ type: 'READY' })
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function uuid(): string {
    return crypto.randomUUID()
}

function now(): string {
    return new Date().toISOString()
}

function isDoneColumn(columnId: string): boolean {
    const row = db.selectObject(`SELECT is_done FROM columns WHERE id = ?`, [columnId])
    return row ? Boolean(row.is_done) : false
}

// ── Onboarding ───────────────────────────────────────────────────────────────
function ensureOnboarding() {
    const count = db.selectObject(`SELECT COUNT(*) as n FROM boards`)?.n ?? 0
    if (count > 0) return

    const boardId = uuid()
    const colTodo = uuid()
    const colInProgress = uuid()
    const colDone = uuid()

    db.exec(`BEGIN`)
    db.exec(`INSERT INTO boards (id, name) VALUES ('${boardId}', 'Mi Tablero')`)
    db.exec(`INSERT INTO columns (id, board_id, name, "order", is_done, color_accent) VALUES
        ('${colTodo}', '${boardId}', 'To Do', 0, 0, 'yellow'),
        ('${colInProgress}', '${boardId}', 'En proceso', 1, 0, 'blue'),
        ('${colDone}', '${boardId}', 'Hecho', 2, 1, 'pink')`)

    const labels = [
        { name: 'Research', color: '#6366F1' },
        { name: 'Design', color: '#EC4899' },
        { name: 'Dev', color: '#10B981' },
        { name: 'Copy', color: '#F59E0B' },
        { name: 'Planning', color: '#8B5CF6' }
    ]
    for (const l of labels) {
        db.exec(`INSERT INTO labels (id, board_id, name, color) VALUES ('${uuid()}', '${boardId}', '${l.name}', '${l.color}')`)
    }

    // Example notes
    const notes = [
        { title: '👋 Bienvenido a StickyBoard', color: 'yellow', col: colTodo },
        { title: 'Arrastra esta nota a En proceso', color: 'blue', col: colTodo },
        { title: 'Edita las notas con doble clic', color: 'mint', col: colInProgress }
    ]
    notes.forEach((n, i) => {
        db.exec(`INSERT INTO notes (id, board_id, column_id, title, note_color, "order") VALUES ('${uuid()}', '${boardId}', '${n.col}', '${n.title}', '${n.color}', ${i})`)
    })
    db.exec(`COMMIT`)
}

// ── Query Helpers ─────────────────────────────────────────────────────────────
function allBoards() {
    return db.selectObjects(`SELECT id, name, created_at as createdAt, updated_at as updatedAt FROM boards ORDER BY updated_at DESC`)
}

function allColumns(boardId: string) {
    return db.selectObjects(
        `SELECT id, board_id as boardId, name, "order", wip_limit as wipLimit, color_accent as colorAccent, is_done as isDone FROM columns WHERE board_id = ? ORDER BY "order"`,
        [boardId]
    ).map((r: any) => ({ ...r, isDone: Boolean(r.isDone), wipLimit: r.wipLimit ?? null }))
}

function allNotes(boardId: string) {
    return db.selectObjects(
        `SELECT id, board_id as boardId, column_id as columnId, label_id as labelId,
         title, description, note_color as noteColor,
         is_pinned as isPinned, is_blocked as isBlocked, is_archived as isArchived,
         due_date as dueDate, assignee_name as assigneeName,
         checklist_total as checklistTotal, checklist_done as checklistDone,
         "order", created_at as createdAt, updated_at as updatedAt,
         completed_at as completedAt, archived_at as archivedAt
         FROM notes WHERE board_id = ? AND is_archived = 0
         ORDER BY column_id, is_pinned DESC, "order"`,
        [boardId]
    ).map((r: any) => ({ ...r, isPinned: Boolean(r.isPinned), isBlocked: Boolean(r.isBlocked), isArchived: Boolean(r.isArchived) }))
}

function allLabels(boardId: string) {
    return db.selectObjects(
        `SELECT id, board_id as boardId, name, color, created_at as createdAt FROM labels WHERE board_id = ? ORDER BY created_at`,
        [boardId]
    )
}

// ── Message Handler ───────────────────────────────────────────────────────────
self.addEventListener('message', (e: MessageEvent) => {
    const { id, type, payload } = e.data

    try {
        let result: unknown = null

        switch (type) {
            // ── BOARDS ──
            case 'boards:getAll':
                result = allBoards()
                break

            case 'boards:create': {
                const { name } = payload
                const boardId = uuid()
                const colIds = [uuid(), uuid(), uuid()]
                db.exec(`BEGIN`)
                db.exec(`INSERT INTO boards (id, name) VALUES (?, ?)`, { bind: [boardId, name] })
                const cols = [
                    { name: 'To Do', order: 0, isDone: 0, color: 'yellow' },
                    { name: 'En proceso', order: 1, isDone: 0, color: 'blue' },
                    { name: 'Hecho', order: 2, isDone: 1, color: 'pink' }
                ]
                cols.forEach((c, i) => db.exec(
                    `INSERT INTO columns (id, board_id, name, "order", is_done, color_accent) VALUES (?,?,?,?,?,?)`,
                    { bind: [colIds[i], boardId, c.name, c.order, c.isDone, c.color] }
                ))
                const defaultLabels = [
                    { name: 'Research', color: '#6366F1' }, { name: 'Design', color: '#EC4899' },
                    { name: 'Dev', color: '#10B981' }, { name: 'Copy', color: '#F59E0B' }, { name: 'Planning', color: '#8B5CF6' }
                ]
                defaultLabels.forEach(l => db.exec(`INSERT INTO labels (id, board_id, name, color) VALUES (?,?,?,?)`, { bind: [uuid(), boardId, l.name, l.color] }))
                db.exec(`COMMIT`)
                result = db.selectObject(`SELECT id, name, created_at as createdAt, updated_at as updatedAt FROM boards WHERE id = ?`, [boardId])
                break
            }

            case 'boards:rename': {
                const { id: bid, name } = payload
                db.exec(`UPDATE boards SET name = ?, updated_at = datetime('now') WHERE id = ?`, { bind: [name, bid] })
                break
            }

            case 'boards:delete': {
                db.exec(`DELETE FROM boards WHERE id = ?`, { bind: [payload.id] })
                break
            }

            // ── COLUMNS ──
            case 'columns:getByBoard':
                result = allColumns(payload.boardId)
                break

            case 'columns:create': {
                const { boardId, name, colorAccent } = payload
                const maxOrder = db.selectObject(`SELECT COALESCE(MAX("order"), -1) as m FROM columns WHERE board_id = ?`, [boardId])?.m + 1
                const cid = uuid()
                db.exec(`INSERT INTO columns (id, board_id, name, "order", color_accent) VALUES (?,?,?,?,?)`,
                    { bind: [cid, boardId, name, maxOrder, colorAccent] })
                result = db.selectObject(`SELECT id, board_id as boardId, name, "order", wip_limit as wipLimit, color_accent as colorAccent, is_done as isDone FROM columns WHERE id = ?`, [cid])
                break
            }

            case 'columns:update': {
                const { id: cid, name, colorAccent } = payload
                db.exec(`UPDATE columns SET name = ?, color_accent = ? WHERE id = ?`, { bind: [name, colorAccent, cid] })
                break
            }

            case 'columns:delete':
                db.exec(`DELETE FROM columns WHERE id = ?`, { bind: [payload.id] })
                break

            case 'columns:setWipLimit':
                db.exec(`UPDATE columns SET wip_limit = ? WHERE id = ?`, { bind: [payload.limit, payload.id] })
                break

            case 'columns:reorder': {
                db.exec(`BEGIN`)
                payload.orderedIds.forEach((cid: string, idx: number) => {
                    db.exec(`UPDATE columns SET "order" = ? WHERE id = ? AND board_id = ?`, { bind: [idx, cid, payload.boardId] })
                })
                db.exec(`COMMIT`)
                break
            }

            // ── NOTES ──
            case 'notes:getByBoard':
                result = allNotes(payload.boardId)
                break

            case 'notes:create': {
                const { boardId, columnId, title, labelId, noteColor, dueDate, assigneeName } = payload
                const nid = uuid()
                const maxOrder = db.selectObject(`SELECT COALESCE(MAX("order"), -1) as m FROM notes WHERE column_id = ?`, [columnId])?.m + 1
                const completedAt = isDoneColumn(columnId) ? now() : null
                db.exec(
                    `INSERT INTO notes (id, board_id, column_id, label_id, title, note_color, due_date, assignee_name, "order", completed_at) VALUES (?,?,?,?,?,?,?,?,?,?)`,
                    { bind: [nid, boardId, columnId, labelId ?? null, title, noteColor ?? 'yellow', dueDate ?? null, assigneeName ?? null, maxOrder, completedAt] }
                )
                result = db.selectObjects(
                    `SELECT id, board_id as boardId, column_id as columnId, label_id as labelId, title, description, note_color as noteColor, is_pinned as isPinned, is_blocked as isBlocked, is_archived as isArchived, due_date as dueDate, assignee_name as assigneeName, checklist_total as checklistTotal, checklist_done as checklistDone, "order", created_at as createdAt, updated_at as updatedAt, completed_at as completedAt, archived_at as archivedAt FROM notes WHERE id = ?`,
                    [nid]
                ).map((r: any) => ({ ...r, isPinned: Boolean(r.isPinned), isBlocked: Boolean(r.isBlocked), isArchived: Boolean(r.isArchived) }))[0]
                break
            }

            case 'notes:update': {
                const { id: nid, data } = payload
                const entries = Object.entries(data)
                if (entries.length) {
                    const cols = entries.map(([k]) => `${k.replace(/([A-Z])/g, '_$1').toLowerCase()} = ?`).join(', ')
                    db.exec(`UPDATE notes SET ${cols}, updated_at = datetime('now') WHERE id = ?`,
                        { bind: [...entries.map(([, v]) => v), nid] })
                }
                result = db.selectObjects(
                    `SELECT id, board_id as boardId, column_id as columnId, label_id as labelId, title, description, note_color as noteColor, is_pinned as isPinned, is_blocked as isBlocked, is_archived as isArchived, due_date as dueDate, assignee_name as assigneeName, checklist_total as checklistTotal, checklist_done as checklistDone, "order", created_at as createdAt, updated_at as updatedAt, completed_at as completedAt, archived_at as archivedAt FROM notes WHERE id = ?`,
                    [nid]
                ).map((r: any) => ({ ...r, isPinned: Boolean(r.isPinned), isBlocked: Boolean(r.isBlocked), isArchived: Boolean(r.isArchived) }))[0]
                break
            }

            case 'notes:move': {
                const { id: nid, columnId, order } = payload
                const completedAt = isDoneColumn(columnId) ? now() : null
                db.exec(`UPDATE notes SET column_id = ?, "order" = ?, completed_at = ?, updated_at = datetime('now') WHERE id = ?`,
                    { bind: [columnId, order, completedAt, nid] })
                result = db.selectObjects(
                    `SELECT id, board_id as boardId, column_id as columnId, label_id as labelId, title, description, note_color as noteColor, is_pinned as isPinned, is_blocked as isBlocked, is_archived as isArchived, due_date as dueDate, assignee_name as assigneeName, checklist_total as checklistTotal, checklist_done as checklistDone, "order", created_at as createdAt, updated_at as updatedAt, completed_at as completedAt, archived_at as archivedAt FROM notes WHERE id = ?`,
                    [nid]
                ).map((r: any) => ({ ...r, isPinned: Boolean(r.isPinned), isBlocked: Boolean(r.isBlocked), isArchived: Boolean(r.isArchived) }))[0]
                break
            }

            case 'notes:reorder': {
                db.exec(`BEGIN`)
                payload.orderedIds.forEach((nid: string, idx: number) => {
                    db.exec(`UPDATE notes SET "order" = ? WHERE id = ? AND column_id = ?`, { bind: [idx, nid, payload.columnId] })
                })
                db.exec(`COMMIT`)
                break
            }

            case 'notes:delete':
                db.exec(`DELETE FROM notes WHERE id = ?`, { bind: [payload.id] })
                break

            case 'notes:archive':
                db.exec(`UPDATE notes SET is_archived = 1, archived_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`, { bind: [payload.id] })
                break

            case 'notes:restore': {
                const note = db.selectObject(`SELECT board_id FROM notes WHERE id = ?`, [payload.id])
                const todoCol = db.selectObject(`SELECT id FROM columns WHERE board_id = ? AND is_done = 0 ORDER BY "order" LIMIT 1`, [note?.board_id])
                db.exec(`UPDATE notes SET is_archived = 0, archived_at = NULL, column_id = ?, completed_at = NULL, updated_at = datetime('now') WHERE id = ?`,
                    { bind: [todoCol?.id ?? payload.id, payload.id] })
                break
            }

            case 'notes:getArchived':
                result = db.selectObjects(
                    `SELECT id, board_id as boardId, column_id as columnId, label_id as labelId, title, description, note_color as noteColor, is_pinned as isPinned, is_blocked as isBlocked, is_archived as isArchived, due_date as dueDate, assignee_name as assigneeName, checklist_total as checklistTotal, checklist_done as checklistDone, "order", created_at as createdAt, updated_at as updatedAt, completed_at as completedAt, archived_at as archivedAt FROM notes WHERE board_id = ? AND is_archived = 1 ORDER BY archived_at DESC`,
                    [payload.boardId]
                ).map((r: any) => ({ ...r, isPinned: Boolean(r.isPinned), isBlocked: Boolean(r.isBlocked), isArchived: Boolean(r.isArchived) }))
                break

            case 'notes:search': {
                const q = `%${payload.query}%`
                result = db.selectObjects(
                    `SELECT id, board_id as boardId, column_id as columnId, label_id as labelId, title, description, note_color as noteColor, is_pinned as isPinned, is_blocked as isBlocked, is_archived as isArchived, due_date as dueDate, assignee_name as assigneeName, checklist_total as checklistTotal, checklist_done as checklistDone, "order", created_at as createdAt, updated_at as updatedAt, completed_at as completedAt, archived_at as archivedAt FROM notes WHERE board_id = ? AND is_archived = 0 AND (title LIKE ? OR description LIKE ?) ORDER BY updated_at DESC`,
                    [payload.boardId, q, q]
                ).map((r: any) => ({ ...r, isPinned: Boolean(r.isPinned), isBlocked: Boolean(r.isBlocked), isArchived: Boolean(r.isArchived) }))
                break
            }

            case 'notes:searchAll': {
                const q = `%${payload.query}%`
                result = db.selectObjects(
                    `SELECT id, board_id as boardId, column_id as columnId, label_id as labelId, title, description, note_color as noteColor, is_pinned as isPinned, is_blocked as isBlocked, is_archived as isArchived, due_date as dueDate, assignee_name as assigneeName, checklist_total as checklistTotal, checklist_done as checklistDone, "order", created_at as createdAt, updated_at as updatedAt, completed_at as completedAt, archived_at as archivedAt FROM notes WHERE is_archived = 0 AND (title LIKE ? OR description LIKE ?) ORDER BY updated_at DESC LIMIT 20`,
                    [q, q]
                ).map((r: any) => ({ ...r, isPinned: Boolean(r.isPinned), isBlocked: Boolean(r.isBlocked), isArchived: Boolean(r.isArchived) }))
                break
            }

            case 'notes:quickCreate': {
                const { title, columnId } = payload
                const col = db.selectObject(`SELECT board_id FROM columns WHERE id = ?`, [columnId])
                if (!col) throw new Error(`Column ${columnId} not found`)
                const nid = uuid()
                const maxOrder = db.selectObject(`SELECT COALESCE(MAX("order"), -1) as m FROM notes WHERE column_id = ?`, [columnId])?.m + 1
                const completedAt = isDoneColumn(columnId) ? now() : null
                db.exec(`INSERT INTO notes (id, board_id, column_id, title, note_color, "order", completed_at) VALUES (?,?,?,?,?,?,?)`,
                    { bind: [nid, col.board_id, columnId, title, 'yellow', maxOrder, completedAt] })
                result = db.selectObjects(
                    `SELECT id, board_id as boardId, column_id as columnId, label_id as labelId, title, description, note_color as noteColor, is_pinned as isPinned, is_blocked as isBlocked, is_archived as isArchived, due_date as dueDate, assignee_name as assigneeName, checklist_total as checklistTotal, checklist_done as checklistDone, "order", created_at as createdAt, updated_at as updatedAt, completed_at as completedAt, archived_at as archivedAt FROM notes WHERE id = ?`,
                    [nid]
                ).map((r: any) => ({ ...r, isPinned: Boolean(r.isPinned), isBlocked: Boolean(r.isBlocked), isArchived: Boolean(r.isArchived) }))[0]
                break
            }

            // ── LABELS ──
            case 'labels:getByBoard':
                result = allLabels(payload.boardId)
                break

            case 'labels:create': {
                const lid = uuid()
                db.exec(`INSERT INTO labels (id, board_id, name, color) VALUES (?,?,?,?)`,
                    { bind: [lid, payload.boardId, payload.name, payload.color] })
                result = db.selectObject(`SELECT id, board_id as boardId, name, color, created_at as createdAt FROM labels WHERE id = ?`, [lid])
                break
            }

            case 'labels:update':
                db.exec(`UPDATE labels SET name = ?, color = ? WHERE id = ?`, { bind: [payload.name, payload.color, payload.id] })
                break

            case 'labels:delete':
                db.exec(`DELETE FROM labels WHERE id = ?`, { bind: [payload.id] })
                break

            // ── CHECKLIST ──
            case 'checklist:getByNote':
                result = db.selectObjects(
                    `SELECT id, note_id as noteId, text, is_done as isDone, "order" FROM checklist_items WHERE note_id = ? ORDER BY "order"`,
                    [payload.noteId]
                ).map((r: any) => ({ ...r, isDone: Boolean(r.isDone) }))
                break

            case 'checklist:create': {
                const cid = uuid()
                const maxOrder = db.selectObject(`SELECT COALESCE(MAX("order"), -1) as m FROM checklist_items WHERE note_id = ?`, [payload.noteId])?.m + 1
                db.exec(`INSERT INTO checklist_items (id, note_id, text, "order") VALUES (?,?,?,?)`,
                    { bind: [cid, payload.noteId, payload.text, maxOrder] })
                db.exec(`UPDATE notes SET checklist_total = (SELECT COUNT(*) FROM checklist_items WHERE note_id = ?), checklist_done = (SELECT COUNT(*) FROM checklist_items WHERE note_id = ? AND is_done = 1), updated_at = datetime('now') WHERE id = ?`,
                    { bind: [payload.noteId, payload.noteId, payload.noteId] })
                result = db.selectObjects(`SELECT id, note_id as noteId, text, is_done as isDone, "order" FROM checklist_items WHERE id = ?`, [cid])
                    .map((r: any) => ({ ...r, isDone: Boolean(r.isDone) }))[0]
                break
            }

            case 'checklist:update': {
                const item = db.selectObject(`SELECT note_id FROM checklist_items WHERE id = ?`, [payload.id])
                db.exec(`UPDATE checklist_items SET text = ?, is_done = ? WHERE id = ?`,
                    { bind: [payload.text, payload.isDone ? 1 : 0, payload.id] })
                if (item) {
                    db.exec(`UPDATE notes SET checklist_done = (SELECT COUNT(*) FROM checklist_items WHERE note_id = ? AND is_done = 1), updated_at = datetime('now') WHERE id = ?`,
                        { bind: [item.note_id, item.note_id] })
                }
                break
            }

            case 'checklist:delete': {
                const item = db.selectObject(`SELECT note_id FROM checklist_items WHERE id = ?`, [payload.id])
                db.exec(`DELETE FROM checklist_items WHERE id = ?`, { bind: [payload.id] })
                if (item) {
                    db.exec(`UPDATE notes SET checklist_total = (SELECT COUNT(*) FROM checklist_items WHERE note_id = ?), checklist_done = (SELECT COUNT(*) FROM checklist_items WHERE note_id = ? AND is_done = 1), updated_at = datetime('now') WHERE id = ?`,
                        { bind: [item.note_id, item.note_id, item.note_id] })
                }
                break
            }

            case 'checklist:reorder': {
                db.exec(`BEGIN`)
                payload.orderedIds.forEach((iid: string, idx: number) => {
                    db.exec(`UPDATE checklist_items SET "order" = ? WHERE id = ? AND note_id = ?`, { bind: [idx, iid, payload.noteId] })
                })
                db.exec(`COMMIT`)
                break
            }

            // ── INBOX ── (new: notes without a board — pure capture)
            case 'inbox:create': {
                const nid = uuid()
                db.exec(`INSERT INTO notes (id, board_id, column_id, title, note_color, "order") VALUES (?,?,?,?,?,?)`,
                    { bind: [nid, '__inbox__', '__inbox__', payload.title, 'yellow', 0] })
                result = { id: nid, title: payload.title }
                break
            }

            case 'inbox:getAll':
                result = db.selectObjects(
                    `SELECT id, title, note_color as noteColor, created_at as createdAt FROM notes WHERE board_id = '__inbox__' ORDER BY created_at DESC`
                )
                break

            case 'inbox:move': {
                // Move from inbox to a real board column
                const { noteId, boardId, columnId } = payload
                db.exec(`UPDATE notes SET board_id = ?, column_id = ?, updated_at = datetime('now') WHERE id = ?`,
                    { bind: [boardId, columnId, noteId] })
                break
            }

            // ── DB EXPORT (for backup via File System Access API) ──
            case 'db:export': {
                const data = db.export()
                self.postMessage({ id, result: data }, [data.buffer])
                return
            }

            default:
                throw new Error(`Unknown message type: ${type}`)
        }

        self.postMessage({ id, result })
    } catch (err: any) {
        console.error('[SQLite Worker] Error:', err)
        self.postMessage({ id, error: err.message ?? String(err) })
    }
})

// Start
initDb().catch(err => {
    console.error('[SQLite Worker] Fatal init error:', err)
    self.postMessage({ type: 'ERROR', error: String(err) })
})
