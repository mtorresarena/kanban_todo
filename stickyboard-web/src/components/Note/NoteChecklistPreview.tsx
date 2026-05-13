import { useEffect, useState } from 'react'
import { ChecklistItem } from '../../types/domain'
import { db } from '../../db/dal'

interface Props {
    noteId: string
    total: number
}

export default function NoteChecklistPreview({ noteId, total }: Props) {
    const [items, setItems] = useState<ChecklistItem[]>([])

    useEffect(() => {
        if (total > 0) {
            db.checklist.getByNote(noteId).then(setItems)
        }
    }, [noteId, total])

    if (total === 0 || items.length === 0) return null

    // Mostrar máximo 3
    const previewItems = items.slice(0, 3)
    const hasMore = items.length > 3

    return (
        <div className="note-checklist-preview">
            {previewItems.map(item => (
                <div key={item.id} className={`preview-item ${item.isDone ? 'is-done' : ''}`}>
                    <div className="preview-checkbox">{item.isDone && '✓'}</div>
                    <span className="preview-text">{item.text}</span>
                </div>
            ))}
            {hasMore && <div className="preview-more">+{items.length - 3} más...</div>}

            <style>{`
        .note-checklist-preview {
          margin-top: 8px;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .preview-item {
          display: flex;
          align-items: flex-start;
          gap: 6px;
          font-size: 11px;
          color: var(--color-muted);
        }
        .preview-item.is-done .preview-text {
          text-decoration: line-through;
          opacity: 0.6;
        }
        .preview-checkbox {
          width: 12px;
          height: 12px;
          border-radius: 3px;
          border: 1px solid rgba(0,0,0,0.15);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 9px;
          font-weight: bold;
          flex-shrink: 0;
          color: var(--color-primary);
          margin-top: 1px;
        }
        .preview-item.is-done .preview-checkbox {
          background: rgba(0,0,0,0.05);
          border-color: transparent;
        }
        .preview-more {
          font-size: 10px;
          color: var(--color-muted);
          margin-left: 18px;
          margin-top: 2px;
          font-style: italic;
        }
      `}</style>
        </div>
    )
}
