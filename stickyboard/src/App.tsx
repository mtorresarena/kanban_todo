import { useEffect, useState, useCallback } from 'react'
import { useBoardStore } from './store/boardStore'
import { useUIStore } from './store/uiStore'
import { useUndoStore } from './store/undoStore'
import BoardView from './components/Board/BoardView'
import Sidebar from './components/Sidebar/Sidebar'
import { UndoToast } from './components/shared/UndoToast'
import BottomNav from './components/shared/BottomNav'
import SearchBar from './components/Search/SearchBar'
import DetailPanel from './components/DetailPanel/DetailPanel'
import SettingsView from './components/Settings/SettingsView'
import HomeView from './components/Home/HomeView'
import PlanView from './components/Plan/PlanView'
import GlobalSearchModal from './components/Search/GlobalSearchModal'

type Tab = 'home' | 'board' | 'plan' | 'settings'

export default function App() {
    const { init, activeBoardId, isLoading } = useBoardStore()
    const { openSearch, closeSearch, isSearchOpen, openGlobalSearch, closeGlobalSearch, isGlobalSearchOpen, initTheme } = useUIStore()
    const { undo } = useUndoStore()
    const [activeTab, setActiveTab] = useState<Tab>('board')

    useEffect(() => {
        initTheme()
        init()
    }, [init, initTheme])

    // Global keyboard shortcuts
    const handleKeyDown = useCallback(
        (e: KeyboardEvent) => {
            const mod = e.ctrlKey || e.metaKey
            // Local Search Ctrl+F
            if (mod && e.key.toLowerCase() === 'f') { e.preventDefault(); openSearch() }
            // Global Search Ctrl+K
            if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); openGlobalSearch() }
            // Undo Ctrl+Z
            if (mod && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); undo() }

            // ESC to close models
            if (e.key === 'Escape') {
                if (isGlobalSearchOpen) closeGlobalSearch()
                else if (isSearchOpen) closeSearch()
            }
        },
        [openSearch, closeSearch, isSearchOpen, openGlobalSearch, closeGlobalSearch, isGlobalSearchOpen, undo]
    )

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [handleKeyDown])

    return (
        <div className="app-shell">
            {/* Left sidebar — board list */}
            <Sidebar />

            {/* Main content */}
            <div className="app-content">
                <main className="app-main">
                    {activeTab === 'home' ? (
                        <HomeView />
                    ) : activeTab === 'plan' ? (
                        <PlanView />
                    ) : activeTab === 'settings' ? (
                        <SettingsView />
                    ) : isLoading ? (
                        <div className="app-empty">
                            <div className="loading-spinner" />
                        </div>
                    ) : activeBoardId ? (
                        <BoardView boardId={activeBoardId} />
                    ) : (
                        <div className="app-empty">
                            <p>Crea tu primer tablero desde la barra lateral →</p>
                        </div>
                    )}
                </main>

                {/* Bottom nav (Board/Home/Plan/Settings tabs + FAB) */}
                <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
            </div>

            {/* Global overlays */}
            <SearchBar />
            <GlobalSearchModal />
            <DetailPanel />
            <UndoToast />

            <style>{`
        .app-shell {
          display: flex;
          height: 100vh;
          width: 100vw;
          overflow: hidden;
        }
        .app-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .app-main {
          flex: 1;
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }
        .app-empty {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 100%;
          color: var(--color-muted);
          font-size: 14px;
          gap: 12px;
        }
        .loading-spinner {
          width: 32px;
          height: 32px;
          border: 3px solid var(--color-border);
          border-top-color: var(--color-primary);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
        </div>
    )
}
