import { useState, useRef } from 'react'
import { useBoardStore } from '../../store/boardStore'
import { useUIStore } from '../../store/uiStore'

export default function Sidebar() {
  const { boards, activeBoardId, setActiveBoard, createBoard, renameBoard } = useBoardStore()
  const { theme, toggleTheme, openInbox } = useUIStore()

  const [isCreating, setIsCreating] = useState(false)
  const [newBoardName, setNewBoardName] = useState('')
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const renameRef = useRef<HTMLInputElement>(null)

  const handleCreateBoard = async () => {
    if (newBoardName.trim()) {
      await createBoard(newBoardName.trim())
      setIsCreating(false)
      setNewBoardName('')
    }
  }

  const startRename = (id: string, currentName: string) => {
    setRenamingId(id)
    setRenameValue(currentName)
    setTimeout(() => renameRef.current?.select(), 0)
  }

  const commitRename = async () => {
    if (renamingId && renameValue.trim()) {
      await renameBoard(renamingId, renameValue.trim())
    }
    setRenamingId(null)
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <span className="sidebar-logo">📌 StickyBoard</span>
      </div>

      <nav className="sidebar-boards">
        <button className="sidebar-inbox-btn" onClick={openInbox}>
          <span className="sidebar-inbox-icon">📥</span>
          Bandeja de Entrada
        </button>
        
        <div className="sidebar-divider" />
        <p className="sidebar-section-title">Mis tableros</p>
        {boards.map((board) => (
          renamingId === board.id ? (
            <input
              key={board.id}
              ref={renameRef}
              className="sidebar-rename-input"
              value={renameValue}
              onChange={e => setRenameValue(e.target.value)}
              onBlur={commitRename}
              onKeyDown={e => {
                if (e.key === 'Enter') commitRename()
                if (e.key === 'Escape') setRenamingId(null)
              }}
              autoFocus
            />
          ) : (
            <button
              key={board.id}
              className={`sidebar-board-item ${activeBoardId === board.id ? 'sidebar-board-item--active' : ''}`}
              onClick={() => setActiveBoard(board.id)}
              onDoubleClick={() => startRename(board.id, board.name)}
              title="Doble clic para renombrar"
            >
              {board.name}
            </button>
          )
        ))}
      </nav>

      <button className="sidebar-theme-toggle" onClick={toggleTheme} title="Cambiar tema">
        {theme === 'light' ? '🌙' : '☀️'}
        <span>{theme === 'light' ? 'Modo oscuro' : 'Modo claro'}</span>
      </button>

      {isCreating ? (
        <div className="sidebar-new-board-form">
          <input
            autoFocus
            className="sidebar-new-board-input"
            placeholder="Nombre..."
            value={newBoardName}
            onChange={e => setNewBoardName(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') handleCreateBoard()
              if (e.key === 'Escape') setIsCreating(false)
            }}
            onBlur={() => setIsCreating(false)}
          />
        </div>
      ) : (
        <button
          className="sidebar-new-board"
          onClick={() => setIsCreating(true)}
        >
          + Nuevo tablero
        </button>
      )}

      <style>{`
        .sidebar {
          width: 220px;
          min-width: 220px;
          background: var(--color-sidebar-bg);
          border-right: 1px solid var(--color-border);
          display: flex;
          flex-direction: column;
          padding: 0;
        }
        .sidebar-header {
          padding: 16px 16px 12px;
          border-bottom: 1px solid var(--color-border);
        }
        .sidebar-logo {
          font-size: 15px;
          font-weight: 700;
          color: var(--color-text);
        }
        .sidebar-boards { flex: 1; padding: 12px 8px; overflow-y: auto; display: flex; flex-direction: column; gap: 4px; }
        .sidebar-inbox-btn {
          display: flex; align-items: center; gap: 8px;
          width: 100%; text-align: left; padding: 10px 12px; border-radius: 8px;
          font-size: 14px; font-weight: 600; font-family: var(--font-sans);
          border: none; background: rgba(74, 144, 217, 0.1); color: var(--color-primary);
          cursor: pointer; transition: all 0.15s; margin-bottom: 8px;
        }
        .sidebar-inbox-btn:hover { background: rgba(74, 144, 217, 0.2); transform: translateY(-1px); }
        .sidebar-inbox-icon { font-size: 16px; }
        .sidebar-divider { height: 1px; background: var(--color-border); margin: 8px 4px 16px; }
        
        .sidebar-section-title {
          font-size: 10px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.6px;
          color: var(--color-muted);
          padding: 0 8px 8px;
        }
        .sidebar-board-item {
          width: 100%;
          text-align: left;
          padding: 8px 10px;
          border-radius: 8px;
          font-size: 13px;
          font-family: var(--font-sans);
          border: none;
          background: transparent;
          color: var(--color-text);
          cursor: pointer;
          transition: background 0.12s;
        }
        .sidebar-board-item:hover { background: rgba(0,0,0,0.05); }
        .sidebar-rename-input {
          width: 100%; padding: 6px 10px; border-radius: 8px;
          border: 1.5px solid var(--color-primary); outline: none;
          font-family: var(--font-sans); font-size: 13px;
          background: var(--color-bg); color: var(--color-text);
          margin-bottom: 2px;
        }
        .sidebar-board-item--active {
          background: rgba(74,144,217,0.12);
          color: var(--color-primary);
          font-weight: 600;
        }
        .sidebar-new-board {
          margin: 8px 12px 16px;
          padding: 8px;
          border: 1.5px dashed #C8C5BC;
          border-radius: 8px;
          background: transparent;
          font-size: 12px;
          font-family: var(--font-sans);
          color: var(--color-muted);
          cursor: pointer;
          transition: all 0.15s;
        }
        .sidebar-new-board-form {
          padding: 8px 12px 16px;
        }
        .sidebar-new-board-input {
          width: 100%; padding: 6px 10px; border-radius: 6px;
          border: 1px solid var(--color-primary); outline: none;
          font-family: var(--font-sans); font-size: 13px;
          background: transparent; color: var(--color-text);
        }
        .sidebar-theme-toggle {
          display: flex; align-items: center; gap: 8px;
          margin: 0 12px 8px;
          padding: 8px 10px;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          background: transparent;
          font-size: 12px; font-family: var(--font-sans);
          color: var(--color-muted);
          cursor: pointer;
          transition: background 0.15s, color 0.15s;
          width: calc(100% - 24px);
        }
        .sidebar-theme-toggle:hover {
          background: rgba(74,144,217,0.1);
          color: var(--color-primary);
          border-color: var(--color-primary);
        }
      `}</style>
    </aside>
  )
}
