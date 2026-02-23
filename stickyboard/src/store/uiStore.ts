import { create } from 'zustand'

interface UIState {
    isPanelOpen: boolean
    isSearchOpen: boolean
    searchQuery: string
    isQuickCaptureOpen: boolean

    openPanel: () => void
    closePanel: () => void
    setSearchQuery: (q: string) => void
    openSearch: () => void
    closeSearch: () => void
}

export const useUIStore = create<UIState>((set) => ({
    isPanelOpen: false,
    isSearchOpen: false,
    searchQuery: '',
    isQuickCaptureOpen: false,

    openPanel: () => set({ isPanelOpen: true }),
    closePanel: () => set({ isPanelOpen: false }),
    setSearchQuery: (q) => set({ searchQuery: q }),
    openSearch: () => set({ isSearchOpen: true }),
    closeSearch: () => set({ isSearchOpen: false, searchQuery: '' })
}))
