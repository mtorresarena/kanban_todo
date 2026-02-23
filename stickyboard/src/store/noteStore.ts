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
        if (col) {
            if (col.order === 0) noteColor = 'yellow'
            else if (col.order === 1) noteColor = 'blue'
            else if (col.isDone || col.order >= 2) noteColor = 'pink'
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
        const { columns } = useBoardStore.getState()

        let noteColor = 'yellow'
        const col = columns.find(c => c.id === columnId)
        if (col) {
            if (col.order === 0) noteColor = 'yellow'
            else if (col.order === 1) noteColor = 'blue'
            else if (col.isDone || col.order >= 2) noteColor = 'pink'
        }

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
