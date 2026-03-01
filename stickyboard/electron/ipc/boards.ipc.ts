import { ipcMain } from 'electron'
import { boardRepo } from '../db/repositories/board.repo'
import { noteRepo } from '../db/repositories/note.repo'
import { labelRepo } from '../db/repositories/label.repo'
import { getDb } from '../db/database'
import { v4 as uuidv4 } from 'uuid'

const ONBOARDING_BOARD_NAME = 'Mi Tablero'

/** Creates onboarding board with 3 example notes if no boards exist */
export function ensureOnboarding(): void {
    const boards = boardRepo.getAll()
    if (boards.length > 0) return

    const board = boardRepo.create(ONBOARDING_BOARD_NAME)

    // Get the columns just created
    const db = getDb()
    const cols = db
        .prepare(`SELECT id, is_done FROM columns WHERE board_id = ? ORDER BY "order"`)
        .all(board.id) as any[]

    const labels = labelRepo.getByBoard(board.id)
    const designLabel = labels.find((l: any) => l.name === 'Design')
    const devLabel = labels.find((l: any) => l.name === 'Dev')
    const planLabel = labels.find((l: any) => l.name === 'Planning')

    // Example notes: one per column
    const exampleNotes = [
        {
            columnId: cols[0]?.id,
            title: 'Arrastra esta nota a En proceso para empezar 👋',
            labelId: planLabel?.id,
            noteColor: 'yellow'
        },
        {
            columnId: cols[1]?.id,
            title: 'Diseñar la pantalla principal',
            labelId: designLabel?.id,
            noteColor: 'pink',
            dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        },
        {
            columnId: cols[2]?.id,
            title: 'Configurar proyecto Electron + Vite',
            labelId: devLabel?.id,
            noteColor: 'mint'
        }
    ]

    for (const n of exampleNotes) {
        if (!n.columnId) continue
        noteRepo.create({ boardId: board.id, ...n })
    }

    // Mark onboarding done
    db.prepare(`INSERT INTO _migrations (name) VALUES (?)`)
        .run('onboarding_done')
}

export function registerBoardHandlers(): void {
    ipcMain.handle('boards:getAll', () => boardRepo.getAll())
    ipcMain.handle('boards:create', (_, name: string) => boardRepo.create(name))
    ipcMain.handle('boards:rename', (_, id: string, name: string) => boardRepo.rename(id, name))
    ipcMain.handle('boards:delete', (_, id: string) => boardRepo.delete(id))
    ipcMain.handle('boards:ensureOnboarding', () => ensureOnboarding())
}
