import { getDb } from '@electron/db/database'
import { v4 as uuidv4 } from 'uuid'

export interface ChecklistItem {
    id: string
    noteId: string
    text: string
    isDone: boolean
    order: number
}

function mapItem(row: any): ChecklistItem {
    return { ...row, isDone: Boolean(row.isDone) }
}

export const checklistRepo = {
    getByNote(noteId: string): ChecklistItem[] {
        const rows = getDb()
            .prepare(
                `SELECT id, note_id as noteId, text, is_done as isDone, "order"
         FROM checklist_items WHERE note_id = ? ORDER BY "order"`
            )
            .all(noteId) as any[]
        return rows.map(mapItem)
    },

    create(noteId: string, text: string): ChecklistItem {
        const db = getDb()
        const id = uuidv4()
        const maxOrder = (
            db
                .prepare(`SELECT COALESCE(MAX("order"), -1) as m FROM checklist_items WHERE note_id = ?`)
                .get(noteId) as any
        ).m + 1

        db.prepare(
            `INSERT INTO checklist_items (id, note_id, text, "order") VALUES (?, ?, ?, ?)`
        ).run(id, noteId, text, maxOrder)

        // Update note checklist counters
        db.prepare(
            `UPDATE notes SET
         checklist_total = (SELECT COUNT(*) FROM checklist_items WHERE note_id = ?),
         checklist_done  = (SELECT COUNT(*) FROM checklist_items WHERE note_id = ? AND is_done = 1),
         updated_at = datetime('now')
       WHERE id = ?`
        ).run(noteId, noteId, noteId)

        return this.getById(id)!
    },

    getById(id: string): ChecklistItem | null {
        const row = getDb()
            .prepare(
                `SELECT id, note_id as noteId, text, is_done as isDone, "order"
         FROM checklist_items WHERE id = ?`
            )
            .get(id) as any
        return row ? mapItem(row) : null
    },

    update(id: string, text: string, isDone: boolean): void {
        const db = getDb()
        const item = this.getById(id)
        if (!item) return

        db.prepare(
            `UPDATE checklist_items SET text = ?, is_done = ? WHERE id = ?`
        ).run(text, isDone ? 1 : 0, id)

        // Sync note counters
        db.prepare(
            `UPDATE notes SET
         checklist_done = (SELECT COUNT(*) FROM checklist_items WHERE note_id = ? AND is_done = 1),
         updated_at = datetime('now')
       WHERE id = ?`
        ).run(item.noteId, item.noteId)
    },

    delete(id: string): void {
        const db = getDb()
        const item = this.getById(id)
        if (!item) return
        db.prepare(`DELETE FROM checklist_items WHERE id = ?`).run(id)
        db.prepare(
            `UPDATE notes SET
         checklist_total = (SELECT COUNT(*) FROM checklist_items WHERE note_id = ?),
         checklist_done  = (SELECT COUNT(*) FROM checklist_items WHERE note_id = ? AND is_done = 1),
         updated_at = datetime('now')
       WHERE id = ?`
        ).run(item.noteId, item.noteId, item.noteId)
    },

    reorder(noteId: string, orderedIds: string[]): void {
        const db = getDb()
        const update = db.prepare(
            `UPDATE checklist_items SET "order" = ? WHERE id = ? AND note_id = ?`
        )
        const t = db.transaction(() => {
            orderedIds.forEach((itemId, idx) => update.run(idx, itemId, noteId))
        })
        t()
    }
}
