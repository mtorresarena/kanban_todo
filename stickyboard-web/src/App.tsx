import { useEffect, useState, useCallback } from 'react'
import { useBoardStore } from './store/boardStore'
import { useUIStore } from './store/uiStore'
import { useUndoStore } from './store/undoStore'
import { useInboxStore } from './store/inboxStore'

// ── Components (will be migrated progressively) ───────────────────────────────
// These will be copied from the Electron version with minimal changes
// (replace window.api → db in any component that directly calls the API)

import BoardView from './components/Board/BoardView'
import Sidebar from './components/Sidebar/Sidebar'
import { UndoToast } from './components/shared/UndoToast'
import DetailPanel from './components/DetailPanel/DetailPanel'
import SearchBar from './components/Search/SearchBar'
import GlobalSearchModal from './components/Search/GlobalSearchModal'
import BottomNav from './components/shared/BottomNav'
import HomeView from './components/Home/HomeView'
import PlanView from './components/Plan/PlanView'
import SettingsView from './components/Settings/SettingsView'
import InboxPanel from './components/Inbox/InboxPanel'

type Tab = 'home' | 'board' | 'plan' | 'settings'

export default function App() {
    const { init, activeBoardId, isLoading } = useBoardStore()
    const { openSearch, closeSearch, isSearchOpen, openGlobalSearch, closeGlobalSearch, isGlobalSearchOpen, initTheme, isInboxOpen, closeInbox, openInbox } = useUIStore()
    const { undo } = useUndoStore()
    const { createItem } = useInboxStore()
    const [activeTab, setActiveTab] = useState<Tab>('board')

    useEffect(() => {
        initTheme()
        init()
    }, [init, initTheme])

    // Global keyboard shortcuts
    const handleKeyDown = useCallback(
        (e: KeyboardEvent) => {
            const mod = e.ctrlKey || e.metaKey
            if (mod && e.key.toLowerCase() === 'f') { e.preventDefault(); openSearch() }
            if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); openGlobalSearch() }
            if (mod && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); undo() }
            if (e.key === 'Escape') {
                if (isGlobalSearchOpen) closeGlobalSearch()
                else if (isSearchOpen) closeSearch()
                else if (isInboxOpen) closeInbox()
            }
        },
        [openSearch, closeSearch, isSearchOpen, openGlobalSearch, closeGlobalSearch, isGlobalSearchOpen, undo, isInboxOpen, closeInbox]
    )

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [handleKeyDown])

    // ── Handle ?capture= query param (Protocol Handler / Share Target) ──────────
    useEffect(() => {
        const params = new URLSearchParams(window.location.search)
        const captureText = params.get('capture')
        if (captureText) {
            // Clear the URL param without reloading
            window.history.replaceState({}, '', window.location.pathname)
            // Save immediately and open the inbox panel
            createItem(captureText).then(() => {
                openInbox()
            }).catch(err => {
                console.error("Failed to capture item:", err)
            })
        }
    }, [createItem, openInbox])

    return (
        <div className="app-shell">
            {/* Left sidebar — board list */}
            <Sidebar />

            {/* Inbox slide-in panel (left side, over the sidebar) */}
            {isInboxOpen && <InboxPanel />}

            {/* Main content */}
            <div className="app-content">
                <main className="app-main dot-grid">
                    {activeTab === 'home' ? (
                        <HomeView />
                    ) : activeTab === 'plan' ? (
                        <PlanView />
                    ) : activeTab === 'settings' ? (
                        <SettingsView />
                    ) : isLoading ? (
                        <div className="app-empty">
                            <div className="loading-spinner" />
                            <span>Cargando StickyBoard...</span>
                        </div>
                    ) : activeBoardId ? (
                        <BoardView boardId={activeBoardId} />
                    ) : (
                        <div className="app-empty">
                            <p>Crea tu primer tablero desde la barra lateral →</p>
                        </div>
                    )}
                </main>

                <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
            </div>

            {/* Global overlays */}
            <SearchBar />
            <GlobalSearchModal />
            <DetailPanel />
            <UndoToast />
        </div>
    )
}
