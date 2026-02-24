import { ipcMain } from 'electron'
import { noteRepo, NoteCreateInput } from '../db/repositories/note.repo'

export function registerNoteHandlers(): void {
    ipcMain.handle('notes:getByBoard', (_, boardId: string) =>
        noteRepo.getByBoard(boardId)
    )
    ipcMain.handle('notes:create', (_, data: NoteCreateInput) => noteRepo.create(data))
    ipcMain.handle('notes:update', (_, id: string, data: Record<string, any>) =>
        noteRepo.update(id, data)
    )
    ipcMain.handle('notes:move', (_, id: string, columnId: string, order: number) =>
        noteRepo.move(id, columnId, order)
    )
    ipcMain.handle('notes:delete', (_, id: string) => noteRepo.delete(id))
    ipcMain.handle('notes:archive', (_, id: string) => noteRepo.archive(id))
    ipcMain.handle('notes:restore', (_, id: string) => noteRepo.restore(id))
    ipcMain.handle('notes:getArchived', (_, boardId: string) =>
        noteRepo.getArchived(boardId)
    )
    ipcMain.handle('notes:search', (_, boardId: string, query: string) =>
        noteRepo.search(boardId, query)
    )
    ipcMain.handle('notes:searchAll', (_, query: string) =>
        noteRepo.searchAll(query)
    )
    ipcMain.handle('notes:reorder', (_, columnId: string, orderedIds: string[]) =>
        noteRepo.reorder(columnId, orderedIds)
    )
    ipcMain.handle('notes:quickCreate', (_, title: string, columnId: string) =>
        noteRepo.quickCreate(title, columnId)
    )
}
