import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Typed IPC API exposed to the renderer via window.api
const api = {
    // ── Boards ────────────────────────────────────────────────────────────────
    boards: {
        getAll: () => ipcRenderer.invoke('boards:getAll'),
        create: (name: string) => ipcRenderer.invoke('boards:create', name),
        rename: (id: string, name: string) => ipcRenderer.invoke('boards:rename', id, name),
        delete: (id: string) => ipcRenderer.invoke('boards:delete', id),
        ensureOnboarding: () => ipcRenderer.invoke('boards:ensureOnboarding')
    },

    // ── Columns ───────────────────────────────────────────────────────────────
    columns: {
        getByBoard: (boardId: string) => ipcRenderer.invoke('columns:getByBoard', boardId),
        setWipLimit: (id: string, limit: number | null) =>
            ipcRenderer.invoke('columns:setWipLimit', id, limit),
        create: (boardId: string, name: string, colorAccent: string) =>
            ipcRenderer.invoke('columns:create', boardId, name, colorAccent),
        update: (id: string, name: string, colorAccent: string) =>
            ipcRenderer.invoke('columns:update', id, name, colorAccent),
        delete: (id: string) => ipcRenderer.invoke('columns:delete', id),
        reorder: (boardId: string, orderedIds: string[]) =>
            ipcRenderer.invoke('columns:reorder', boardId, orderedIds)
    },

    // ── Notes ─────────────────────────────────────────────────────────────────
    notes: {
        getByBoard: (boardId: string) => ipcRenderer.invoke('notes:getByBoard', boardId),
        create: (data: NoteCreateInput) => ipcRenderer.invoke('notes:create', data),
        update: (id: string, data: Partial<NoteUpdateInput>) =>
            ipcRenderer.invoke('notes:update', id, data),
        move: (id: string, columnId: string, order: number) =>
            ipcRenderer.invoke('notes:move', id, columnId, order),
        delete: (id: string) => ipcRenderer.invoke('notes:delete', id),
        archive: (id: string) => ipcRenderer.invoke('notes:archive', id),
        restore: (id: string) => ipcRenderer.invoke('notes:restore', id),
        getArchived: (boardId: string) => ipcRenderer.invoke('notes:getArchived', boardId),
        search: (boardId: string, query: string) =>
            ipcRenderer.invoke('notes:search', boardId, query),
        searchAll: (query: string) =>
            ipcRenderer.invoke('notes:searchAll', query),
        reorder: (columnId: string, orderedIds: string[]) =>
            ipcRenderer.invoke('notes:reorder', columnId, orderedIds),
        quickCreate: (title: string, columnId: string) =>
            ipcRenderer.invoke('notes:quickCreate', title, columnId)
    },

    // ── Labels ────────────────────────────────────────────────────────────────
    labels: {
        getByBoard: (boardId: string) => ipcRenderer.invoke('labels:getByBoard', boardId),
        create: (boardId: string, name: string, color: string) =>
            ipcRenderer.invoke('labels:create', boardId, name, color),
        update: (id: string, name: string, color: string) =>
            ipcRenderer.invoke('labels:update', id, name, color),
        delete: (id: string) => ipcRenderer.invoke('labels:delete', id)
    },

    // ── Checklist Items ───────────────────────────────────────────────────────
    checklist: {
        getByNote: (noteId: string) => ipcRenderer.invoke('checklist:getByNote', noteId),
        create: (noteId: string, text: string) =>
            ipcRenderer.invoke('checklist:create', noteId, text),
        update: (id: string, text: string, isDone: boolean) =>
            ipcRenderer.invoke('checklist:update', id, text, isDone),
        delete: (id: string) => ipcRenderer.invoke('checklist:delete', id),
        reorder: (noteId: string, orderedIds: string[]) =>
            ipcRenderer.invoke('checklist:reorder', noteId, orderedIds)
    },

    // ── Quick Capture ─────────────────────────────────────────────────────────
    quickCapture: {
        close: () => ipcRenderer.send('quick-capture:close')
    }
}

// Type declarations for renderer global
export type AppAPI = typeof api

// Shared input types (used in both main and renderer)
export interface NoteCreateInput {
    boardId: string
    columnId: string
    title: string
    labelId?: string
    noteColor?: string
    dueDate?: string
    assigneeName?: string
}

export interface NoteUpdateInput {
    title: string
    description: string
    labelId: string | null
    noteColor: string
    isPinned: boolean
    isBlocked: boolean
    dueDate: string | null
    assigneeName: string | null
}

if (process.contextIsolated) {
    try {
        contextBridge.exposeInMainWorld('electron', electronAPI)
        contextBridge.exposeInMainWorld('api', api)
    } catch (error) {
        console.error(error)
    }
} else {
    // @ts-ignore (for dev purposes)
    window.electron = electronAPI
    // @ts-ignore
    window.api = api
}
