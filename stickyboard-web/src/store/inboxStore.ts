import { create } from 'zustand'
import { db } from '../db/dal'

interface InboxItem {
    id: string
    title: string
    noteColor: string
    createdAt: string
}

interface InboxState {
    items: InboxItem[]
    isLoading: boolean
    loadInbox: () => Promise<void>
    createItem: (title: string) => Promise<void>
    moveToBoard: (noteId: string, boardId: string, columnId: string) => Promise<void>
}

export const useInboxStore = create<InboxState>((set, get) => ({
    items: [],
    isLoading: true,

    loadInbox: async () => {
        set({ isLoading: true })
        const items = await db.inbox.getAll()
        set({ items, isLoading: false })
    },

    createItem: async (title: string) => {
        await db.inbox.create(title)
        await get().loadInbox()
    },

    moveToBoard: async (noteId: string, boardId: string, columnId: string) => {
        await db.inbox.move(noteId, boardId, columnId)
        await get().loadInbox()
        
        // Also refresh the board store if we are currently looking at that board
        const { useBoardStore } = await import('./boardStore')
        const activeBoardId = useBoardStore.getState().activeBoardId
        if (activeBoardId === boardId) {
            await useBoardStore.getState().refresh()
        }
    }
}))
