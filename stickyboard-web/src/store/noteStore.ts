import { create } from 'zustand'
import { db } from '../db/dal'
import type { Note } from '../types/domain'

interface NoteState {
    selectedNoteId: string | null
    selectNote: (id: string | null) => void
    createNote: (columnId: string, title: string) => Promise<Note | null>
    moveNote: (noteId: string, columnId: string, order: number) => Promise<void>
    updateNote: (id: string, data: Record<string, unknown>) => Promise<void>
    deleteNote: (id: string) => Promise<void>
    archiveNote: (id: string) => Promise<void>
    reorderNotes: (columnId: string, orderedIds: string[]) => Promise<void>
}

export const useNoteStore = create<NoteState>((set) => ({
    selectedNoteId: null,

    selectNote: (id) => set({ selectedNoteId: id }),

    createNote: async (columnId, title) => {
        const { useBoardStore } = await import('./boardStore')
        const { activeBoardId, columns, refresh } = useBoardStore.getState()
        if (!activeBoardId) return null

        let noteColor = 'yellow'
        const col = columns.find(c => c.id === columnId)
        if (col?.colorAccent) noteColor = col.colorAccent

        const note = await db.notes.create({ boardId: activeBoardId, columnId, title, noteColor })
        await refresh()
        return note
    },

    moveNote: async (noteId, columnId, order) => {
        const { useBoardStore } = await import('./boardStore')
        const { columns, notes } = useBoardStore.getState()
        const col = columns.find(c => c.id === columnId)
        const currentNote = notes.find(n => n.id === noteId)
        const noteColor = col?.colorAccent || currentNote?.noteColor || 'yellow'

        await db.notes.move(noteId, columnId, order)
        await db.notes.update(noteId, { noteColor })
        await useBoardStore.getState().refresh()
    },

    updateNote: async (id, data) => {
        const { useBoardStore } = await import('./boardStore')
        await db.notes.update(id, data)
        await useBoardStore.getState().refresh()
    },

    deleteNote: async (id) => {
        const { useBoardStore } = await import('./boardStore')
        await db.notes.delete(id)
        set({ selectedNoteId: null })
        await useBoardStore.getState().refresh()
    },

    archiveNote: async (id) => {
        const { useBoardStore } = await import('./boardStore')
        await db.notes.archive(id)
        set({ selectedNoteId: null })
        await useBoardStore.getState().refresh()
    },

    reorderNotes: async (columnId, orderedIds) => {
        const { useBoardStore } = await import('./boardStore')
        await db.notes.reorder(columnId, orderedIds)
        await useBoardStore.getState().refresh()
    }
}))
