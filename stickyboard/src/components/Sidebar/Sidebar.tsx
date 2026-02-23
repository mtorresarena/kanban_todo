import { useState } from 'react'
import { useBoardStore } from '../../store/boardStore'

export default function Sidebar() {
  const { boards, activeBoardId, setActiveBoard, createBoard } = useBoardStore()

  const [isCreating, setIsCreating] = useState(false)
  const [newBoardName, setNewBoardName] = useState('')

  const handleCreateBoard = async () => {
    if (newBoardName.trim()) {
      await createBoard(newBoardName.trim())
      setIsCreating(false)
      setNewBoardName('')
    }
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <span className="sidebar-logo">📌 StickyBoard</span>
      </div>

      <nav className="sidebar-boards">
        <p className="sidebar-section-title">Mis tableros</p>
        {boards.map((board) => (
          <button
            key={board.id}
            className={`sidebar-board-item ${activeBoardId === board.id ? 'sidebar-board-item--active' : ''}`}
            onClick={() => setActiveBoard(board.id)}
          >
            {board.name}
          </button>
        ))}
      </nav>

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
        .sidebar-boards { flex: 1; padding: 12px 8px; overflow-y: auto; }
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
        }
      `}</style>
    </aside>
  )
}
