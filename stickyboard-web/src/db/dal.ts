/**
 * Data Access Layer (DAL)
 * ─────────────────────────────────────────────────────────────────────────────
 * Provides the same API surface as the original window.api (Electron IPC),
 * but communicates with the SQLite WASM Web Worker instead.
 *
 * Drop-in replacement — stores call `db.boards.getAll()` instead of `window.api.boards.getAll()`
 */

// Spin up the worker once
const worker = new Worker(new URL('./sqlite.worker.ts', import.meta.url), { type: 'module' })

let workerReady = false
const readyCallbacks: Array<() => void> = []

// Message correlation: id → { resolve, reject }
let _msgId = 0
const pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>()

worker.addEventListener('message', (e: MessageEvent) => {
    const { id, type, result, error } = e.data

    if (type === 'READY') {
        workerReady = true
        readyCallbacks.forEach(cb => cb())
        readyCallbacks.length = 0
        return
    }
    if (type === 'ERROR') {
        console.error('[DAL] Worker fatal error:', error)
        return
    }

    const promise = pending.get(id)
    if (!promise) return
    pending.delete(id)
    if (error) promise.reject(new Error(error))
    else promise.resolve(result)
})

/** Sends a message to the Worker and returns a Promise */
function call<T = unknown>(type: string, payload?: Record<string, unknown>): Promise<T> {
    return new Promise((resolve, reject) => {
        const id = ++_msgId
        pending.set(id, { resolve: resolve as (v: unknown) => void, reject })
        worker.postMessage({ id, type, payload: payload ?? {} })
    })
}

/** Resolves when the Worker has initialised SQLite and the schema is ready */
export function waitForDb(): Promise<void> {
    if (workerReady) return Promise.resolve()
    return new Promise(resolve => readyCallbacks.push(resolve))
}

// ── Public API (mirrors window.api contract) ──────────────────────────────────

export const db = {
    boards: {
        getAll: () => call<import('../types/domain').Board[]>('boards:getAll'),
        create: (name: string) => call<import('../types/domain').Board>('boards:create', { name }),
        rename: (id: string, name: string) => call<void>('boards:rename', { id, name }),
        delete: (id: string) => call<void>('boards:delete', { id })
    },

    columns: {
        getByBoard: (boardId: string) => call<import('../types/domain').Column[]>('columns:getByBoard', { boardId }),
        create: (boardId: string, name: string, colorAccent: string) => call('columns:create', { boardId, name, colorAccent }),
        update: (id: string, name: string, colorAccent: string) => call<void>('columns:update', { id, name, colorAccent }),
        delete: (id: string) => call<void>('columns:delete', { id }),
        setWipLimit: (id: string, limit: number | null) => call<void>('columns:setWipLimit', { id, limit }),
        reorder: (boardId: string, orderedIds: string[]) => call<void>('columns:reorder', { boardId, orderedIds })
    },

    notes: {
        getByBoard: (boardId: string) => call<import('../types/domain').Note[]>('notes:getByBoard', { boardId }),
        create: (data: {
            boardId: string; columnId: string; title: string;
            labelId?: string; noteColor?: string; dueDate?: string; assigneeName?: string
        }) => call<import('../types/domain').Note>('notes:create', data as Record<string, unknown>),
        update: (id: string, data: Partial<Record<string, unknown>>) => call<import('../types/domain').Note>('notes:update', { id, data }),
        move: (id: string, columnId: string, order: number) => call<import('../types/domain').Note>('notes:move', { id, columnId, order }),
        reorder: (columnId: string, orderedIds: string[]) => call<void>('notes:reorder', { columnId, orderedIds }),
        delete: (id: string) => call<void>('notes:delete', { id }),
        archive: (id: string) => call<void>('notes:archive', { id }),
        restore: (id: string) => call<void>('notes:restore', { id }),
        getArchived: (boardId: string) => call<import('../types/domain').Note[]>('notes:getArchived', { boardId }),
        search: (boardId: string, query: string) => call<import('../types/domain').Note[]>('notes:search', { boardId, query }),
        searchAll: (query: string) => call<import('../types/domain').Note[]>('notes:searchAll', { query }),
        quickCreate: (title: string, columnId: string) => call<import('../types/domain').Note>('notes:quickCreate', { title, columnId })
    },

    labels: {
        getByBoard: (boardId: string) => call<import('../types/domain').Label[]>('labels:getByBoard', { boardId }),
        create: (boardId: string, name: string, color: string) => call<import('../types/domain').Label>('labels:create', { boardId, name, color }),
        update: (id: string, name: string, color: string) => call<void>('labels:update', { id, name, color }),
        delete: (id: string) => call<void>('labels:delete', { id })
    },

    checklist: {
        getByNote: (noteId: string) => call<import('../types/domain').ChecklistItem[]>('checklist:getByNote', { noteId }),
        create: (noteId: string, text: string) => call<import('../types/domain').ChecklistItem>('checklist:create', { noteId, text }),
        update: (id: string, text: string, isDone: boolean) => call<void>('checklist:update', { id, text, isDone }),
        delete: (id: string) => call<void>('checklist:delete', { id }),
        reorder: (noteId: string, orderedIds: string[]) => call<void>('checklist:reorder', { noteId, orderedIds })
    },

    // NEW: Inbox (capture without board assignment)
    inbox: {
        create: (title: string) => call<{ id: string; title: string }>('inbox:create', { title }),
        getAll: () => call<{ id: string; title: string; noteColor: string; createdAt: string }[]>('inbox:getAll'),
        move: (noteId: string, boardId: string, columnId: string) => call<void>('inbox:move', { noteId, boardId, columnId })
    },

    // DB Export for File System Access API backup
    export: (): Promise<Uint8Array> => call<Uint8Array>('db:export')
}
