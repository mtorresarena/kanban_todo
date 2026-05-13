import { useState, useCallback } from 'react'
import { Column, Note, Label } from '../../types/domain'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import NoteCard from '../Note/NoteCard'
import QuickCreateInput from '../Note/QuickCreateInput'

interface Props {
  column: Column
  notes: Note[]
  labels: Record<string, Label>
  isDropTarget: boolean
}

export default function ColumnComponent({ column, notes, labels, isDropTarget }: Props) {
  const [isCreating, setIsCreating] = useState(false)
  const { setNodeRef } = useDroppable({ id: column.id })

  const handleCreate = useCallback(() => setIsCreating(true), [])
  const handleCreateDone = useCallback(() => setIsCreating(false), [])

  const isWipExceeded = column.wipLimit != null && notes.length > column.wipLimit

  return (
    <div
      className={`column ${isDropTarget ? 'column--drop-target' : ''} ${isWipExceeded ? 'column--wip-exceeded' : ''}`}
    >
      {/* Header */}
      <div className="column-header">
        <span className="column-name">{column.name}</span>
        <span
          className={`column-count ${isWipExceeded ? 'column-count--exceeded' : ''}`}
          title={isWipExceeded ? `WIP limit superado: ${notes.length}/${column.wipLimit}` : undefined}
        >
          {notes.length}
          {column.wipLimit != null && `/${column.wipLimit}`}
        </span>
      </div>

      {/* Notes */}
      <div ref={setNodeRef} className="column-notes">
        <SortableContext items={notes.map((n) => n.id)} strategy={verticalListSortingStrategy}>
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              label={note.labelId ? labels[note.labelId] : undefined}
              column={column}
            />
          ))}
        </SortableContext>

        {notes.length === 0 && !isCreating && (
          <div className="column-empty">
            <button className="btn-add-note" onClick={handleCreate}>
              + Sticky Note
            </button>
          </div>
        )}
      </div>

      {/* Quick Create */}
      {isCreating ? (
        <QuickCreateInput columnId={column.id} onDone={handleCreateDone} />
      ) : (
        <button className="btn-add-note btn-add-note--bottom" onClick={handleCreate}>
          + Sticky Note
        </button>
      )}

      <style>{`
        .column {
          display: flex;
          flex-direction: column;
          width: 300px;
          min-width: 300px;
          border-radius: 16px;
          background: var(--color-column-bg);
          backdrop-filter: blur(12px);
          border: 1px solid var(--color-border);
          max-height: 100%;
          transition: border-color 0.2s, background-color 0.3s;
          box-shadow: 0 4px 12px rgba(0,0,0,0.03);
        }
        .column--drop-target {
          border: 2px dashed var(--color-primary);
          animation: drop-zone-pulse 1s ease-in-out infinite;
          background: rgba(74, 144, 217, 0.05);
        }
        .column--wip-exceeded {
          border-color: var(--color-danger);
          box-shadow: 0 0 0 2px rgba(239,68,68,0.15);
        }
        .column-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 14px 16px 10px;
          border-bottom: 1px solid var(--color-border);
        }
        .column-name { font-size: 14px; font-weight: 700; color: var(--color-text); letter-spacing: -0.01em; }
        .column-count {
          font-size: 11px; font-weight: 700;
          background: var(--color-count-bg); color: var(--color-count-text);
          padding: 2px 8px; border-radius: 20px;
          box-shadow: inset 0 1px 1px rgba(0,0,0,0.05);
        }
        .column-count--exceeded {
          background: #fee2e2; color: #b91c1c;
        }
        [data-theme='dark'] .column-count--exceeded { background: rgba(239, 68, 68, 0.2); color: #fca5a5; }

        .column-notes {
          flex: 1;
          overflow-y: auto;
          padding: 10px 12px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-height: 100px;
        }
        .column-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 32px 0;
          color: var(--color-muted);
          font-size: 13px;
        }
        .btn-add-note {
          margin: 8px 12px 12px;
          padding: 10px 12px;
          border: 2px dashed var(--color-border);
          border-radius: var(--radius-btn);
          background: transparent;
          color: var(--color-muted);
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          font-family: var(--font-sans);
          width: calc(100% - 24px);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
        }
        .btn-add-note:hover {
          border-color: var(--color-primary);
          color: var(--color-primary);
          background: rgba(74,144,217,0.08);
          border-style: solid;
        }
        .btn-add-note--bottom { margin-top: auto; }
        [data-theme='dark'] .btn-add-note {
          border-color: #404040;
        }
        [data-theme='dark'] .btn-add-note:hover {
          background: rgba(74, 144, 217, 0.15);
          border-color: var(--color-primary);
        }
      `}</style>
    </div>
  )
}
