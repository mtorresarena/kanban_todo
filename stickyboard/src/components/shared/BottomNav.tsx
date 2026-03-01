import { useUIStore } from '../../store/uiStore'
import { useNoteStore } from '../../store/noteStore'
import { useBoardStore } from '../../store/boardStore'

type Tab = 'home' | 'board' | 'plan' | 'settings'

interface Props {
    activeTab: Tab
    onTabChange: (tab: Tab) => void
}

export default function BottomNav({ activeTab, onTabChange }: Props) {
    const { openSearch, openPanel } = useUIStore()
    const { createNote, selectNote } = useNoteStore()
    const { columns, activeBoardId } = useBoardStore()

    const tabs: { id: Tab; label: string; icon: string }[] = [
        { id: 'home', label: 'Home', icon: '🏠' },
        { id: 'board', label: 'Board', icon: '📋' },
        { id: 'plan', label: 'Plan', icon: '📅' },
        { id: 'settings', label: 'Settings', icon: '⚙️' }
    ]

    const handleFAB = async () => {
        const todoCol = columns.find((c) => !c.isDone && c.order === 0) ?? columns[0]
        if (!todoCol || !activeBoardId) return
        const note = await createNote(todoCol.id, 'Nueva nota')
        if (note) {
            selectNote(note.id)
            openPanel()
        }
    }

    return (
        <>
            {/* FAB */}
            <button className="fab" onClick={handleFAB} title="Nueva nota (Ctrl+N)">
                <span className="fab-icon">+</span>
            </button>

            {/* Bottom Navigation Bar */}
            <nav className="bottom-nav">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        className={`bottom-nav-item ${activeTab === tab.id ? 'bottom-nav-item--active' : ''}`}
                        onClick={() => onTabChange(tab.id)}
                    >
                        <span className="bottom-nav-icon">{tab.icon}</span>
                        <span className="bottom-nav-label">{tab.label}</span>
                    </button>
                ))}

                {/* Search button right side */}
                <button className="bottom-nav-search" onClick={openSearch} title="Buscar (Ctrl+F)">
                    <span>🔍</span>
                </button>
            </nav>

            <style>{`
        .fab {
          position: fixed;
          right: 28px;
          bottom: 72px;
          width: 52px;
          height: 52px;
          border-radius: 50%;
          background: var(--color-primary);
          color: #fff;
          border: none;
          cursor: pointer;
          box-shadow: 0 4px 16px rgba(74,144,217,0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.15s, box-shadow 0.15s;
          z-index: 100;
        }
        .fab:hover {
          transform: scale(1.08);
          box-shadow: 0 6px 24px rgba(74,144,217,0.5);
        }
        .fab:active { transform: scale(0.95); }
        .fab-icon { font-size: 26px; line-height: 1; font-weight: 300; }

        .bottom-nav {
          display: flex;
          align-items: center;
          height: 56px;
          background: var(--color-sidebar-bg);
          backdrop-filter: blur(12px);
          border-top: 1px solid var(--color-border);
          padding: 0 8px;
          gap: 0;
          z-index: 50;
        }
        .bottom-nav-item {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 2px;
          background: none;
          border: none;
          cursor: pointer;
          padding: 6px 0;
          border-radius: 10px;
          transition: background 0.12s;
          color: var(--color-muted);
        }
        .bottom-nav-item:hover { background: rgba(0,0,0,0.04); }
        .bottom-nav-item--active { color: var(--color-primary); }
        .bottom-nav-item--active .bottom-nav-label { font-weight: 600; }
        .bottom-nav-icon { font-size: 18px; line-height: 1; }
        .bottom-nav-label { font-size: 10px; font-family: var(--font-sans); }
        .bottom-nav-search {
          background: none; border: none; cursor: pointer;
          padding: 8px 14px;
          font-size: 18px;
          border-radius: 8px;
          color: var(--color-muted);
          transition: background 0.12s;
        }
        .bottom-nav-search:hover { background: rgba(0,0,0,0.04); }
      `}</style>
        </>
    )
}
