import { useState } from 'react'
import { useBoardStore } from '../../store/boardStore'
import { useUIStore } from '../../store/uiStore'
import ColumnManagerModal from './ColumnManagerModal'
import ArchiveModal from './ArchiveModal'

interface Props {
  boardId: string
}

export default function BoardHeader({ boardId }: Props) {
  const { boards, activeBoardId } = useBoardStore()
  const { openSearch } = useUIStore()
  const [isColumnManagerOpen, setIsColumnManagerOpen] = useState(false)
  const [isArchiveOpen, setIsArchiveOpen] = useState(false)
  const board = boards.find((b) => b.id === activeBoardId)

  return (
    <header className="board-header">
      <div className="board-header-left">
        <h1 className="board-title">{board?.name ?? 'Tablero'}</h1>
      </div>
      <div className="board-header-right">
        <button className="board-header-btn" onClick={() => setIsArchiveOpen(true)} title="Archivo">
          📦
        </button>
        <button className="board-header-btn" onClick={() => setIsColumnManagerOpen(true)} title="Administrar Columnas">
          ⚙️
        </button>
        <button className="board-header-btn" onClick={openSearch} title="Buscar (Ctrl+F)">
          🔍
        </button>
        <div className="board-header-avatar">MT</div>
      </div>

      {isArchiveOpen && (
        <ArchiveModal
          boardId={boardId}
          onClose={() => setIsArchiveOpen(false)}
        />
      )}

      {isColumnManagerOpen && (
        <ColumnManagerModal
          boardId={boardId}
          onClose={() => setIsColumnManagerOpen(false)}
        />
      )}

      <style>{`
        .board-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 24px;
          background: var(--color-bg);
          border-bottom: 1px solid var(--color-border);
          height: 48px;
          flex-shrink: 0;
          -webkit-app-region: drag;
        }
        .board-header-left, .board-header-right {
          display: flex; align-items: center; gap: 12px;
          -webkit-app-region: no-drag;
        }
        .board-title {
          font-size: 15px; font-weight: 700;
          color: var(--color-text);
        }
        .board-header-btn {
          background: none; border: none; cursor: pointer;
          font-size: 16px; padding: 6px; border-radius: 8px;
          transition: background 0.12s;
        }
        .board-header-btn:hover { background: rgba(0,0,0,0.06); }
        .board-header-avatar {
          width: 30px; height: 30px;
          border-radius: 50%;
          background: var(--color-primary);
          color: #fff;
          font-size: 11px; font-weight: 700;
          display: flex; align-items: center; justify-content: center;
        }
      `}</style>
    </header>
  )
}
