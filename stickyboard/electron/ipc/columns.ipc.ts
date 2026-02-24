import { ipcMain } from 'electron'
import { columnRepo } from '../db/repositories/column.repo'

export function registerColumnHandlers(): void {
    ipcMain.handle('columns:getByBoard', (_, boardId: string) =>
        columnRepo.getByBoard(boardId)
    )
    ipcMain.handle('columns:setWipLimit', (_, id: string, limit: number | null) =>
        columnRepo.setWipLimit(id, limit)
    )
    ipcMain.handle('columns:create', (_, boardId: string, name: string, colorAccent: string) =>
        columnRepo.create(boardId, name, colorAccent)
    )
    ipcMain.handle('columns:update', (_, id: string, name: string, colorAccent: string) =>
        columnRepo.update(id, name, colorAccent)
    )
    ipcMain.handle('columns:delete', (_, id: string) =>
        columnRepo.delete(id)
    )
    ipcMain.handle('columns:reorder', (_, boardId: string, orderedIds: string[]) =>
        columnRepo.reorder(boardId, orderedIds)
    )
}
