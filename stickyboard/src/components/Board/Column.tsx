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
          width: 280px;
          min-width: 280px;
          border-radius: 12px;
          background: rgba(255,255,255,0.6);
          backdrop-filter: blur(8px);
          border: 1px solid var(--color-border);
          max-height: 100%;
          transition: border-color 0.2s;
        }
        .column--drop-target {
          border: 2px dashed var(--color-primary);
          animation: drop-zone-pulse 1s ease-in-out infinite;
        }
        .column--wip-exceeded {
          border-color: var(--color-danger);
          box-shadow: 0 0 0 2px rgba(239,68,68,0.15);
        }
        .column-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 14px 8px;
          border-bottom: 1px solid var(--color-border);
        }
        .column-name { font-size: 13px; font-weight: 600; color: var(--color-text); }
        .column-count {
          font-size: 11px; font-weight: 500;
          background: #E5E3DD; color: #717171;
          padding: 2px 7px; border-radius: 20px;
        }
        .column-count--exceeded {
          background: #FEE2E2; color: var(--color-danger);
        }
        .column-notes {
          flex: 1;
          overflow-y: auto;
          padding: 8px 10px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-height: 80px;
        }
        .column-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 24px 0;
          color: var(--color-muted);
          font-size: 12px;
        }
        .btn-add-note {
          margin: 6px 10px 10px;
          padding: 6px 12px;
          border: 1.5px dashed #C8C5BC;
          border-radius: var(--radius-btn);
          background: transparent;
          color: var(--color-muted);
          font-size: 12px;
          cursor: pointer;
          transition: all 0.15s;
          font-family: var(--font-sans);
          width: calc(100% - 20px);
        }
        .btn-add-note:hover {
          border-color: var(--color-primary);
          color: var(--color-primary);
          background: rgba(74,144,217,0.05);
        }
        .btn-add-note--bottom { margin-top: auto; }
      `}</style>
        </div>
    )
}
