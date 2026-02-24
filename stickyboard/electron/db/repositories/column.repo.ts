import { getDb } from '@electron/db/database'
import { v4 as uuidv4 } from 'uuid'

export interface Column {
    id: string
    boardId: string
    name: string
    order: number
    wipLimit: number | null
    colorAccent: string | null
    isDone: boolean
}

export const columnRepo = {
    getByBoard(boardId: string): Column[] {
        return (
            getDb()
                .prepare(
                    `SELECT id, board_id as boardId, name, "order", wip_limit as wipLimit,
                  color_accent as colorAccent, is_done as isDone
           FROM columns WHERE board_id = ? ORDER BY "order"`
                )
                .all(boardId) as any[]
        ).map((r) => ({ ...r, isDone: Boolean(r.isDone) }))
    },

    setWipLimit(id: string, limit: number | null): void {
        getDb()
            .prepare(`UPDATE columns SET wip_limit = ? WHERE id = ?`)
            .run(limit, id)
    },

    create(boardId: string, name: string, colorAccent: string): Column {
        const db = getDb()
        const id = uuidv4()
        const maxOrder = (db
            .prepare(`SELECT COALESCE(MAX("order"), -1) as m FROM columns WHERE board_id = ?`)
            .get(boardId) as any).m + 1

        db.prepare(
            `INSERT INTO columns (id, board_id, name, "order", color_accent, is_done)
             VALUES (?, ?, ?, ?, ?, 0)`
        ).run(id, boardId, name, maxOrder, colorAccent)

        return this.getByBoard(boardId).find(c => c.id === id)!
    },

    update(id: string, name: string, colorAccent: string): void {
        getDb()
            .prepare(`UPDATE columns SET name = ?, color_accent = ? WHERE id = ?`)
            .run(name, colorAccent, id)
    },

    delete(id: string): void {
        const db = getDb()
        // First delete notes in this column or move them. For simplicity in Kanban, usually delete.
        // Or we block deletion if not empty. Let's delete cascade (notes)
        db.transaction(() => {
            db.prepare(`DELETE FROM notes WHERE column_id = ?`).run(id)
            db.prepare(`DELETE FROM columns WHERE id = ?`).run(id)
        })()
    },

    reorder(boardId: string, orderedIds: string[]): void {
        const db = getDb()
        const update = db.prepare(`UPDATE columns SET "order" = ? WHERE id = ? AND board_id = ?`)
        db.transaction(() => {
            orderedIds.forEach((cId, idx) => update.run(idx, cId, boardId))
        })()
    }
}
