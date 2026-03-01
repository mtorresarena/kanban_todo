import { ipcMain } from 'electron'
import { labelRepo } from '../db/repositories/label.repo'
import { checklistRepo } from '../db/repositories/checklist.repo'

export function registerLabelHandlers(): void {
    ipcMain.handle('labels:getByBoard', (_, boardId: string) =>
        labelRepo.getByBoard(boardId)
    )
    ipcMain.handle('labels:create', (_, boardId: string, name: string, color: string) =>
        labelRepo.create(boardId, name, color)
    )
    ipcMain.handle('labels:update', (_, id: string, name: string, color: string) =>
        labelRepo.update(id, name, color)
    )
    ipcMain.handle('labels:delete', (_, id: string) => labelRepo.delete(id))

    // Checklist handlers (grouped here for simplicity)
    ipcMain.handle('checklist:getByNote', (_, noteId: string) =>
        checklistRepo.getByNote(noteId)
    )
    ipcMain.handle('checklist:create', (_, noteId: string, text: string) =>
        checklistRepo.create(noteId, text)
    )
    ipcMain.handle('checklist:update', (_, id: string, text: string, isDone: boolean) =>
        checklistRepo.update(id, text, isDone)
    )
    ipcMain.handle('checklist:delete', (_, id: string) => checklistRepo.delete(id))
    ipcMain.handle('checklist:reorder', (_, noteId: string, orderedIds: string[]) =>
        checklistRepo.reorder(noteId, orderedIds)
    )
}
