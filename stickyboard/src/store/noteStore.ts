import { create } from 'zustand'
import { Note } from '../types/domain'
import { useBoardStore } from './boardStore'

interface NoteState {
    selectedNoteId: string | null
    selectNote: (id: string | null) => void
    createNote: (columnId: string, title: string) => Promise<Note | null>
    moveNote: (noteId: string, columnId: string, order: number) => Promise<void>
    updateNote: (id: string, data: Record<string, any>) => Promise<void>
    deleteNote: (id: string) => Promise<void>
    archiveNote: (id: string) => Promise<void>
    reorderNotes: (columnId: string, orderedIds: string[]) => Promise<void>
}

export const useNoteStore = create<NoteState>((set) => ({
    selectedNoteId: null,

    selectNote: (id) => set({ selectedNoteId: id }),

    createNote: async (columnId, title) => {
        const { activeBoardId, columns, refresh } = useBoardStore.getState()
        if (!activeBoardId) return null

        let noteColor = 'yellow'
        const col = columns.find(c => c.id === columnId)
        if (col && col.colorAccent) {
            noteColor = col.colorAccent
        }

        const note = await window.api.notes.create({
            boardId: activeBoardId,
            columnId,
            title,
            noteColor
        })
        await refresh()
        return note
    },

    moveNote: async (noteId, columnId, order) => {
        const { columns, notes } = useBoardStore.getState()

        const col = columns.find(c => c.id === columnId)
        const currentNote = notes.find(n => n.id === noteId)
        // Use column's colorAccent if set; otherwise preserve the note's current color
        const noteColor = col?.colorAccent || currentNote?.noteColor || 'yellow'

        await window.api.notes.move(noteId, columnId, order)
        await window.api.notes.update(noteId, { noteColor })

        await useBoardStore.getState().refresh()
    },

    updateNote: async (id, data) => {
        await window.api.notes.update(id, data)
        await useBoardStore.getState().refresh()
    },

    deleteNote: async (id) => {
        await window.api.notes.delete(id)
        set({ selectedNoteId: null })
        await useBoardStore.getState().refresh()
    },

    archiveNote: async (id) => {
        await window.api.notes.archive(id)
        set({ selectedNoteId: null })
        await useBoardStore.getState().refresh()
    },

    reorderNotes: async (columnId, orderedIds) => {
        await window.api.notes.reorder(columnId, orderedIds)
        await useBoardStore.getState().refresh()
    }
}))
