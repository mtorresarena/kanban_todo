//  Shared domain types — used by both Main (electron/) and Renderer (src/)
//  Must stay serializable (no class instances, no methods)

export type NoteColor = 'yellow' | 'pink' | 'blue' | 'lilac' | 'mint' | 'peach'

export interface Board {
    id: string
    name: string
    createdAt: string
    updatedAt: string
}

export interface Column {
    id: string
    boardId: string
    name: string
    order: number
    wipLimit: number | null
    colorAccent: string | null
    isDone: boolean
}

export interface Label {
    id: string
    boardId: string
    name: string
    color: string
    createdAt: string
}

export interface Note {
    id: string
    boardId: string
    columnId: string
    labelId: string | null
    title: string
    description: string | null
    noteColor: NoteColor
    isPinned: boolean
    isBlocked: boolean
    isArchived: boolean
    dueDate: string | null
    assigneeName: string | null
    checklistTotal: number
    checklistDone: number
    order: number
    createdAt: string
    updatedAt: string
    completedAt: string | null
    archivedAt: string | null
}

export interface ChecklistItem {
    id: string
    noteId: string
    text: string
    isDone: boolean
    order: number
}

// ── Derived state helpers ──────────────────────────────────────────────────

export type NoteStatus = 'active' | 'blocked' | 'overdue' | 'completed' | 'archived'

export function getNoteStatus(note: Note, column: Column): NoteStatus {
    if (note.isArchived) return 'archived'
    if (column.isDone) return 'completed'
    if (note.isBlocked) return 'blocked'
    if (note.dueDate && new Date(note.dueDate) < new Date()) return 'overdue'
    return 'active'
}

export const NOTE_COLORS: Record<NoteColor, string> = {
    yellow: '#FFF9C4',
    pink: '#FCE4EC',
    blue: '#E3F2FD',
    lilac: '#EDE7F6',
    mint: '#E8F5E9',
    peach: '#FBE9E7'
}

/** Returns white or black for readable text on a given hex background */
export function getContrastColor(hex: string): string {
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
    return luminance > 0.6 ? '#1a1a1a' : '#ffffff'
}
