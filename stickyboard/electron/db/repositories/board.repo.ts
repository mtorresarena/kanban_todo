import { getDb } from '@electron/db/database'
import { v4 as uuidv4 } from 'uuid'

export interface Board {
    id: string
    name: string
    createdAt: string
    updatedAt: string
}

const DEFAULT_LABELS = [
    { name: 'Research', color: '#6366F1' },
    { name: 'Design', color: '#EC4899' },
    { name: 'Dev', color: '#10B981' },
    { name: 'Copy', color: '#F59E0B' },
    { name: 'Planning', color: '#8B5CF6' }
]

const DEFAULT_COLUMNS = [
    { name: 'To Do', order: 0, isDone: 0, colorAccent: 'yellow' },
    { name: 'En proceso', order: 1, isDone: 0, colorAccent: 'blue' },
    { name: 'Hecho', order: 2, isDone: 1, colorAccent: 'pink' }
]

export const boardRepo = {
    getAll(): Board[] {
        return getDb()
            .prepare(
                `SELECT id, name, created_at as createdAt, updated_at as updatedAt
         FROM boards ORDER BY updated_at DESC`
            )
            .all() as Board[]
    },

    getById(id: string): Board | null {
        return (
            (getDb()
                .prepare(
                    `SELECT id, name, created_at as createdAt, updated_at as updatedAt
           FROM boards WHERE id = ?`
                )
                .get(id) as Board | undefined) ?? null
        )
    },

    create(name: string): Board {
        const db = getDb()
        const boardId = uuidv4()

        const insertBoard = db.transaction(() => {
            db.prepare(
                `INSERT INTO boards (id, name) VALUES (?, ?)`
            ).run(boardId, name)

            // Create default columns
            const insertColumn = db.prepare(
                `INSERT INTO columns (id, board_id, name, "order", is_done, color_accent) VALUES (?, ?, ?, ?, ?, ?)`
            )
            for (const col of DEFAULT_COLUMNS) {
                insertColumn.run(uuidv4(), boardId, col.name, col.order, col.isDone, col.colorAccent)
            }

            // Create default labels
            const insertLabel = db.prepare(
                `INSERT INTO labels (id, board_id, name, color) VALUES (?, ?, ?, ?)`
            )
            for (const lbl of DEFAULT_LABELS) {
                insertLabel.run(uuidv4(), boardId, lbl.name, lbl.color)
            }
        })

        insertBoard()
        return this.getById(boardId)!
    },

    rename(id: string, name: string): void {
        getDb()
            .prepare(`UPDATE boards SET name = ?, updated_at = datetime('now') WHERE id = ?`)
            .run(name, id)
    },

    delete(id: string): void {
        getDb().prepare(`DELETE FROM boards WHERE id = ?`).run(id)
    }
}
