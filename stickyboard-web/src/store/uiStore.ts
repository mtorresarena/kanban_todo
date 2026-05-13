import { create } from 'zustand'

interface UIState {
    isPanelOpen: boolean
    isSearchOpen: boolean
    searchQuery: string
    isQuickCaptureOpen: boolean
    isGlobalSearchOpen: boolean
    isInboxOpen: boolean
    theme: 'light' | 'dark'

    openPanel: () => void
    closePanel: () => void
    setSearchQuery: (q: string) => void
    openSearch: () => void
    closeSearch: () => void
    openGlobalSearch: () => void
    closeGlobalSearch: () => void
    openInbox: () => void
    closeInbox: () => void
    toggleTheme: () => void
    initTheme: () => void
}

export const useUIStore = create<UIState>((set) => ({
    isPanelOpen: false,
    isSearchOpen: false,
    searchQuery: '',
    isQuickCaptureOpen: false,
    isGlobalSearchOpen: false,
    isInboxOpen: false,
    theme: 'light',

    openPanel: () => set({ isPanelOpen: true }),
    closePanel: () => set({ isPanelOpen: false }),
    setSearchQuery: (q) => set({ searchQuery: q }),
    openSearch: () => set({ isSearchOpen: true }),
    closeSearch: () => set({ isSearchOpen: false, searchQuery: '' }),
    openGlobalSearch: () => set({ isGlobalSearchOpen: true }),
    closeGlobalSearch: () => set({ isGlobalSearchOpen: false }),
    openInbox: () => set({ isInboxOpen: true }),
    closeInbox: () => set({ isInboxOpen: false }),

    toggleTheme: () => set((state) => {
        const newTheme = state.theme === 'light' ? 'dark' : 'light'
        localStorage.setItem('stickyboard-theme', newTheme)
        document.documentElement.setAttribute('data-theme', newTheme)
        return { theme: newTheme }
    }),

    initTheme: () => {
        const saved = localStorage.getItem('stickyboard-theme') as 'light' | 'dark' | null
        const theme = saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
        document.documentElement.setAttribute('data-theme', theme)
        set({ theme })
    }
}))
