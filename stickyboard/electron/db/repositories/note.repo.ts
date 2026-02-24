import { getDb } from '@electron/db/database'
import { v4 as uuidv4 } from 'uuid'

export interface Note {
    id: string
    boardId: string
    columnId: string
    labelId: string | null
    title: string
    description: string | null
    noteColor: string
    isPinned: boolean
    isBlocked: boolean
    isArchived: boolean
    dueDate: string | null
    assigneeName: string | null
    checklistTotal: number
    checklistDone: number
    order: number
    createdAt: string
    updatedAt: string
    completedAt: string | null
    archivedAt: string | null
}

export interface NoteCreateInput {
    boardId: string
    columnId: string
    title: string
    labelId?: string
    noteColor?: string
    dueDate?: string
    assigneeName?: string
}

const NOTE_SELECT = `
  SELECT id, board_id as boardId, column_id as columnId, label_id as labelId,
         title, description, note_color as noteColor,
         is_pinned as isPinned, is_blocked as isBlocked, is_archived as isArchived,
         due_date as dueDate, assignee_name as assigneeName,
         checklist_total as checklistTotal, checklist_done as checklistDone,
         "order", created_at as createdAt, updated_at as updatedAt,
         completed_at as completedAt, archived_at as archivedAt
  FROM notes
`

function mapNote(row: any): Note {
    return {
        ...row,
        isPinned: Boolean(row.isPinned),
        isBlocked: Boolean(row.isBlocked),
        isArchived: Boolean(row.isArchived)
    }
}

/** Determines if a column is the "done" column */
function isDoneColumn(columnId: string): boolean {
    const col = getDb()
        .prepare(`SELECT is_done FROM columns WHERE id = ?`)
        .get(columnId) as any
    return col ? Boolean(col.is_done) : false
}

export const noteRepo = {
    getByBoard(boardId: string): Note[] {
        const rows = getDb()
            .prepare(
                `${NOTE_SELECT}
         WHERE board_id = ? AND is_archived = 0
         ORDER BY column_id, is_pinned DESC, "order"`
            )
            .all(boardId) as any[]
        return rows.map(mapNote)
    },

    getArchived(boardId: string): Note[] {
        const rows = getDb()
            .prepare(
                `${NOTE_SELECT}
         WHERE board_id = ? AND is_archived = 1
         ORDER BY archived_at DESC`
            )
            .all(boardId) as any[]
        return rows.map(mapNote)
    },

    create(input: NoteCreateInput): Note {
        const db = getDb()
        const id = uuidv4()

        const maxOrder = (db
            .prepare(`SELECT COALESCE(MAX("order"), -1) as m FROM notes WHERE column_id = ?`)
            .get(input.columnId) as any).m + 1

        const completedAt = isDoneColumn(input.columnId) ? new Date().toISOString() : null

        db.prepare(
            `INSERT INTO notes (id, board_id, column_id, label_id, title, note_color, due_date, assignee_name, "order", completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
            id,
            input.boardId,
            input.columnId,
            input.labelId ?? null,
            input.title,
            input.noteColor ?? 'yellow',
            input.dueDate ?? null,
            input.assigneeName ?? null,
            maxOrder,
            completedAt
        )

        return this.getById(id)!
    },

    getById(id: string): Note | null {
        const row = getDb()
            .prepare(`${NOTE_SELECT} WHERE id = ?`)
            .get(id) as any
        return row ? mapNote(row) : null
    },

    update(id: string, data: Partial<Record<string, any>>): Note | null {
        const db = getDb()
        const fields = Object.entries(data)
            .map(([k, _]) => {
                // camelCase → snake_case mapping
                const col = k.replace(/([A-Z])/g, '_$1').toLowerCase()
                return `${col} = ?`
            })
            .join(', ')

        if (!fields) return this.getById(id)

        db.prepare(
            `UPDATE notes SET ${fields}, updated_at = datetime('now') WHERE id = ?`
        ).run(...Object.values(data), id)

        return this.getById(id)
    },

    /**
     * ⚠️ Critical: Moves note to a new column and updates completedAt per PRD §3.2
     * - Moving to "done" column → completedAt = now()
     * - Moving away from "done" column → completedAt = NULL
     */
    move(id: string, columnId: string, order: number): Note | null {
        const db = getDb()
        const done = isDoneColumn(columnId)
        const completedAt = done ? new Date().toISOString() : null

        db.prepare(
            `UPDATE notes
       SET column_id = ?, "order" = ?, completed_at = ?, updated_at = datetime('now')
       WHERE id = ?`
        ).run(columnId, order, completedAt, id)

        return this.getById(id)
    },

    reorder(columnId: string, orderedIds: string[]): void {
        const db = getDb()
        const update = db.prepare(
            `UPDATE notes SET "order" = ? WHERE id = ? AND column_id = ?`
        )
        const t = db.transaction(() => {
            orderedIds.forEach((nId, idx) => update.run(idx, nId, columnId))
        })
        t()
    },

    delete(id: string): void {
        getDb().prepare(`DELETE FROM notes WHERE id = ?`).run(id)
    },

    archive(id: string): void {
        getDb()
            .prepare(
                `UPDATE notes SET is_archived = 1, archived_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`
            )
            .run(id)
    },

    restore(id: string): void {
        // Restore to To Do column (first non-done column of the board)
        const db = getDb()
        const note = this.getById(id)
        if (!note) return
        const todoCols = db
            .prepare(`SELECT id FROM columns WHERE board_id = ? AND is_done = 0 ORDER BY "order" LIMIT 1`)
            .get(note.boardId) as any

        db.prepare(
            `UPDATE notes SET is_archived = 0, archived_at = NULL,
       column_id = ?, completed_at = NULL, updated_at = datetime('now') WHERE id = ?`
        ).run(todoCols?.id ?? note.columnId, id)
    },

    search(boardId: string, query: string): Note[] {
        const q = `%${query}%`
        const rows = getDb()
            .prepare(
                `${NOTE_SELECT}
         WHERE board_id = ? AND is_archived = 0
         AND (title LIKE ? OR description LIKE ?)
         ORDER BY updated_at DESC`
            )
            .all(boardId, q, q) as any[]
        return rows.map(mapNote)
    },

    searchAll(query: string): Note[] {
        const q = `%${query}%`
        const rows = getDb()
            .prepare(
                `${NOTE_SELECT}
         WHERE is_archived = 0
         AND (title LIKE ? OR description LIKE ?)
         ORDER BY updated_at DESC
         LIMIT 20`
            )
            .all(q, q) as any[]
        return rows.map(mapNote)
    },

    quickCreate(title: string, columnId: string): Note | null {
        const db = getDb()
        const col = db.prepare(`SELECT board_id FROM columns WHERE id = ?`).get(columnId) as any
        if (!col) return null
        return this.create({ boardId: col.board_id, columnId, title })
    }
}
