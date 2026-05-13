import { create } from 'zustand'
import { db } from '../db/dal'
import type { Note } from '../types/domain'

type UndoAction =
    | { type: 'delete'; note: Note }
    | { type: 'move'; noteId: string; fromColumnId: string; fromOrder: number }
    | { type: 'archive'; note: Note }

interface UndoState {
    stack: UndoAction[]
    pending: UndoAction | null
    timeoutId: ReturnType<typeof setTimeout> | null
    push: (action: UndoAction) => void
    undo: () => Promise<void>
    dismiss: () => void
}

const UNDO_TIMEOUT_MS = 5000
const MAX_STACK = 10

export const useUndoStore = create<UndoState>((set, get) => ({
    stack: [],
    pending: null,
    timeoutId: null,

    push: (action) => {
        const { timeoutId, pending } = get()
        if (timeoutId) clearTimeout(timeoutId)

        const newStack = pending
            ? [...get().stack, pending].slice(-MAX_STACK)
            : get().stack

        const id = setTimeout(() => {
            set(s => ({
                stack: s.pending ? [...s.stack, s.pending].slice(-MAX_STACK) : s.stack,
                pending: null,
                timeoutId: null
            }))
        }, UNDO_TIMEOUT_MS)

        set({ stack: newStack, pending: action, timeoutId: id })
    },

    undo: async () => {
        const { pending, timeoutId } = get()
        if (!pending) return
        if (timeoutId) clearTimeout(timeoutId)

        const { useBoardStore } = await import('./boardStore')
        const { refresh } = useBoardStore.getState()

        if (pending.type === 'delete') {
            await db.notes.create({
                boardId: pending.note.boardId,
                columnId: pending.note.columnId,
                title: pending.note.title,
                labelId: pending.note.labelId ?? undefined,
                noteColor: pending.note.noteColor,
                dueDate: pending.note.dueDate ?? undefined,
                assigneeName: pending.note.assigneeName ?? undefined
            })
        } else if (pending.type === 'move') {
            await db.notes.move(pending.noteId, pending.fromColumnId, pending.fromOrder)
        } else if (pending.type === 'archive') {
            await db.notes.restore(pending.note.id)
        }

        await refresh()
        set({ pending: null, timeoutId: null })
    },

    dismiss: () => {
        const { timeoutId, pending } = get()
        if (timeoutId) clearTimeout(timeoutId)
        set(s => ({
            stack: pending ? [...s.stack, pending].slice(-MAX_STACK) : s.stack,
            pending: null,
            timeoutId: null
        }))
    }
}))
