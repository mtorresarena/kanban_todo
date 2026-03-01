import { getDb } from '@electron/db/database'
import { v4 as uuidv4 } from 'uuid'

export interface Label {
    id: string
    boardId: string
    name: string
    color: string
    createdAt: string
}

export const labelRepo = {
    getByBoard(boardId: string): Label[] {
        return getDb()
            .prepare(
                `SELECT id, board_id as boardId, name, color, created_at as createdAt
         FROM labels WHERE board_id = ? ORDER BY name`
            )
            .all(boardId) as Label[]
    },

    create(boardId: string, name: string, color: string): Label {
        const id = uuidv4()
        getDb()
            .prepare(`INSERT INTO labels (id, board_id, name, color) VALUES (?, ?, ?, ?)`)
            .run(id, boardId, name, color)
        return this.getById(id)!
    },

    getById(id: string): Label | null {
        return (
            (getDb()
                .prepare(
                    `SELECT id, board_id as boardId, name, color, created_at as createdAt
           FROM labels WHERE id = ?`
                )
                .get(id) as Label | undefined) ?? null
        )
    },

    update(id: string, name: string, color: string): void {
        getDb()
            .prepare(`UPDATE labels SET name = ?, color = ? WHERE id = ?`)
            .run(name, color, id)
    },

    delete(id: string): void {
        getDb().prepare(`DELETE FROM labels WHERE id = ?`).run(id)
    }
}
