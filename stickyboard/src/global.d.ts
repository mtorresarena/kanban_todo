// Global type augmentation for the Electron IPC bridge (window.api)
// Mirrors the API exposed in electron/preload.ts

import type { Note, Label, Board, Column, ChecklistItem } from './types/domain'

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
    title?: string
    description?: string
    labelId?: string | null
    noteColor?: string
    isPinned?: boolean
    isBlocked?: boolean
    dueDate?: string | null
    assigneeName?: string | null
}

declare global {
    interface Window {
        api: {
            boards: {
                getAll: () => Promise<Board[]>
                create: (name: string) => Promise<Board>
                rename: (id: string, name: string) => Promise<void>
                delete: (id: string) => Promise<void>
                ensureOnboarding: () => Promise<void>
            }
            columns: {
                getByBoard: (boardId: string) => Promise<Column[]>
                setWipLimit: (id: string, limit: number | null) => Promise<void>
                create: (boardId: string, name: string, colorAccent: string) => Promise<Column>
                update: (id: string, name: string, colorAccent: string) => Promise<void>
                delete: (id: string) => Promise<void>
                reorder: (boardId: string, orderedIds: string[]) => Promise<void>
            }
            notes: {
                getByBoard: (boardId: string) => Promise<Note[]>
                create: (data: NoteCreateInput) => Promise<Note>
                update: (id: string, data: NoteUpdateInput) => Promise<Note>
                move: (id: string, columnId: string, order: number) => Promise<Note>
                delete: (id: string) => Promise<void>
                archive: (id: string) => Promise<void>
                restore: (id: string) => Promise<void>
                getArchived: (boardId: string) => Promise<Note[]>
                search: (boardId: string, query: string) => Promise<Note[]>
                searchAll: (query: string) => Promise<Note[]>
                reorder: (columnId: string, orderedIds: string[]) => Promise<void>
                quickCreate: (title: string, columnId: string) => Promise<Note>
            }
            labels: {
                getByBoard: (boardId: string) => Promise<Label[]>
                create: (boardId: string, name: string, color: string) => Promise<Label>
                update: (id: string, name: string, color: string) => Promise<void>
                delete: (id: string) => Promise<void>
            }
            checklist: {
                getByNote: (noteId: string) => Promise<ChecklistItem[]>
                create: (noteId: string, text: string) => Promise<ChecklistItem>
                update: (id: string, text: string, isDone: boolean) => Promise<void>
                delete: (id: string) => Promise<void>
                reorder: (noteId: string, orderedIds: string[]) => Promise<void>
            }
            quickCapture: {
                close: () => void
            }
        }
        electron: unknown
    }
}

export { }
