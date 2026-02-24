import { create } from 'zustand'
import { Board, Column, Note, Label } from '../types/domain'

interface BoardState {
    boards: Board[]
    activeBoardId: string | null
    columns: Column[]
    notes: Note[]
    labels: Label[]
    isLoading: boolean

    init: () => Promise<void>
    setActiveBoard: (boardId: string) => Promise<void>
    createBoard: (name: string) => Promise<void>
    renameBoard: (id: string, name: string) => Promise<void>
    deleteBoard: (id: string) => Promise<void>
    refresh: () => Promise<void>
    createLabel: (name: string, color: string) => Promise<void>
    updateLabel: (id: string, name: string, color: string) => Promise<void>
    deleteLabel: (id: string) => Promise<void>

    createColumn: (name: string, colorAccent: string) => Promise<void>
    updateColumn: (id: string, name: string, colorAccent: string) => Promise<void>
    deleteColumn: (id: string) => Promise<void>
    reorderColumns: (orderedIds: string[]) => Promise<void>
}

export const useBoardStore = create<BoardState>((set, get) => ({
    boards: [],
    activeBoardId: null,
    columns: [],
    notes: [],
    labels: [],
    isLoading: true,

    init: async () => {
        // Trigger onboarding (creates default board + example notes if DB is empty)
        await window.api.boards.ensureOnboarding()
        const boards = await window.api.boards.getAll()

        let activeBoardId = boards[0]?.id ?? null

        if (!activeBoardId) {
            // Should not happen after onboarding, but safety net
            set({ boards, isLoading: false })
            return
        }

        const [columns, notes, labels] = await Promise.all([
            window.api.columns.getByBoard(activeBoardId),
            window.api.notes.getByBoard(activeBoardId),
            window.api.labels.getByBoard(activeBoardId)
        ])

        set({ boards, activeBoardId, columns, notes, labels, isLoading: false })
    },

    setActiveBoard: async (boardId: string) => {
        set({ isLoading: true, activeBoardId: boardId })
        const [columns, notes, labels] = await Promise.all([
            window.api.columns.getByBoard(boardId),
            window.api.notes.getByBoard(boardId),
            window.api.labels.getByBoard(boardId)
        ])
        set({ columns, notes, labels, isLoading: false })
    },

    createBoard: async (name: string) => {
        const board = await window.api.boards.create(name)
        const boards = await window.api.boards.getAll()
        set({ boards })
        await get().setActiveBoard(board.id)
    },

    renameBoard: async (id: string, name: string) => {
        await window.api.boards.rename(id, name)
        set((s) => ({
            boards: s.boards.map((b) => (b.id === id ? { ...b, name } : b))
        }))
    },

    deleteBoard: async (id: string) => {
        await window.api.boards.delete(id)
        const remaining = get().boards.filter((b) => b.id !== id)
        set({ boards: remaining })
        if (remaining.length > 0) {
            await get().setActiveBoard(remaining[0].id)
        } else {
            set({ activeBoardId: null, columns: [], notes: [], labels: [] })
        }
    },

    refresh: async () => {
        const id = get().activeBoardId
        if (!id) return
        const [columns, notes, labels] = await Promise.all([
            window.api.columns.getByBoard(id),
            window.api.notes.getByBoard(id),
            window.api.labels.getByBoard(id)
        ])
        set({ columns, notes, labels })
    },

    createLabel: async (name, color) => {
        const id = get().activeBoardId
        if (!id) return
        await window.api.labels.create(id, name, color)
        await get().refresh()
    },

    updateLabel: async (labelId, name, color) => {
        await window.api.labels.update(labelId, name, color)
        await get().refresh()
    },

    deleteLabel: async (labelId) => {
        await window.api.labels.delete(labelId)
        await get().refresh()
    },

    createColumn: async (name, colorAccent) => {
        const id = get().activeBoardId
        if (!id) return
        await window.api.columns.create(id, name, colorAccent)
        await get().refresh()
    },

    updateColumn: async (columnId, name, colorAccent) => {
        await window.api.columns.update(columnId, name, colorAccent)
        await get().refresh()
    },

    deleteColumn: async (columnId) => {
        await window.api.columns.delete(columnId)
        await get().refresh()
    },

    reorderColumns: async (orderedIds) => {
        const id = get().activeBoardId
        if (!id) return
        await window.api.columns.reorder(id, orderedIds)
        await get().refresh()
    }
}))
