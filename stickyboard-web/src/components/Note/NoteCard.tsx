import { memo, useCallback } from 'react'
import { Note, Column, Label, NOTE_COLORS, getNoteStatus, getContrastColor } from '../../types/domain'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useNoteStore } from '../../store/noteStore'
import { useUIStore } from '../../store/uiStore'
import NoteChecklistPreview from './NoteChecklistPreview'

interface Props {
  note: Note
  label?: Label
  column: Column
  isDragging?: boolean
}

function formatRelativeDate(dateStr: string | null): string | null {
  if (!dateStr) return null
  const date = new Date(dateStr)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diff = Math.round((date.getTime() - today.getTime()) / 86400000)
  if (diff === 0) return 'Hoy'
  if (diff === 1) return 'Mañana'
  if (diff === -1) return 'Ayer'
  if (diff < 0) return `Vencida hace ${Math.abs(diff)} días`
  return `En ${diff} días`
}

const NoteCard = memo(function NoteCard({ note, label, column, isDragging }: Props) {
  const { selectNote } = useNoteStore()
  const { openPanel } = useUIStore()
  const status = getNoteStatus(note, column)

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSortableDragging
  } = useSortable({ id: note.id, disabled: isDragging })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isSortableDragging ? 0.3 : 1,
    backgroundColor: `var(--note-${note.noteColor})`
  }

  const labelTextColor = label ? getContrastColor(label.color) : '#fff'
  const relativeDate = formatRelativeDate(note.dueDate)
  const isOverdue = status === 'overdue'
  const isCompleted = status === 'completed'

  const handleClick = useCallback(() => {
    selectNote(note.id)
    openPanel()
  }, [note.id, selectNote, openPanel])

  const initials = note.assigneeName
    ? note.assigneeName
      .split(' ')
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
    : null

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`note-card ${isCompleted ? 'note-card--completed' : ''} ${isOverdue ? 'note-card--overdue' : ''} ${note.isBlocked ? 'note-card--blocked' : ''} ${isDragging ? 'note-card--dragging' : ''}`}
      onClick={handleClick}
      {...attributes}
      {...listeners}
    >
      {/* Row 1: label + status icons */}
      <div className="note-row note-row--top">
        {label && (
          <span
            className="note-label-chip"
            style={{ backgroundColor: label.color, color: labelTextColor }}
          >
            {label.name}
          </span>
        )}
        <div className="note-status-icons">
          {note.isPinned && <span title="Fijada">📌</span>}
          {note.isBlocked && <span className="note-badge note-badge--blocked">BLOCKED</span>}
          {isOverdue && <span className="note-badge note-badge--overdue">⏰</span>}
        </div>
      </div>

      {/* Row 2: Title */}
      <p className="note-title">{note.title}</p>

      {/* Row 3: Description preview */}
      {note.description && (
        <p className="note-desc">{note.description.replace(/[#*_`]/g, '').slice(0, 80)}</p>
      )}

      {/* Checklist Preview Visual */}
      <NoteChecklistPreview noteId={note.id} total={note.checklistTotal} />

      <div className="note-divider" />

      {/* Row 4: Footer */}
      <div className="note-row note-row--footer">
        {initials && (
          <span className="note-avatar" title={note.assigneeName!}>
            {initials}
          </span>
        )}
        {relativeDate && (
          <span className={`note-date ${isOverdue ? 'note-date--overdue' : ''}`}>
            {relativeDate}
          </span>
        )}
        {note.checklistTotal > 0 && (
          <span className="note-checklist">
            {note.checklistDone}/{note.checklistTotal}
          </span>
        )}
      </div>
    </div>
  )
})

export default NoteCard

// ── Inline styles ──────────────────────────────────────────────────────────
const styleEl = document.createElement('style')
styleEl.textContent = `
  .note-card {
    border-radius: var(--radius-card);
    padding: 12px 14px 10px;
    box-shadow: var(--shadow-card);
    cursor: grab;
    transition: transform 0.15s, box-shadow 0.15s, background-color 0.25s;
    border: 1px solid rgba(0,0,0,0.06);
    position: relative;
    animation: fade-in 0.2s ease;
  }
  [data-theme='dark'] .note-card {
    border-color: rgba(255,255,255,0.08);
  }
  .note-card:hover {
    transform: scale(1.02);
    box-shadow: var(--shadow-card-hover);
  }
  .note-card:active { cursor: grabbing; }
  .note-card--completed { opacity: 0.6; }
  .note-card--overdue { border-left: 4px solid var(--color-danger); }
  .note-card--blocked { border-left: 4px solid var(--color-danger); }
  .note-card--dragging {
    box-shadow: 0 16px 40px rgba(0,0,0,0.3);
    transform: rotate(2deg) scale(1.04);
    cursor: grabbing;
    z-index: 100;
  }
  .note-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .note-row--top { justify-content: space-between; margin-bottom: 8px; }
  .note-row--footer { justify-content: flex-start; gap: 8px; flex-wrap: wrap; margin-top: 4px; }
  .note-label-chip {
    font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px;
    padding: 2px 10px; border-radius: var(--radius-chip);
    box-shadow: 0 1px 2px rgba(0,0,0,0.1);
  }
  .note-status-icons { display: flex; align-items: center; gap: 4px; margin-left: auto; font-size: 11px; }
  .note-badge {
    font-size: 9px; font-weight: 800; padding: 2px 6px;
    border-radius: 4px; text-transform: uppercase; letter-spacing: 0.5px;
  }
  .note-badge--blocked { background: #fee2e2; color: #b91c1c; }
  [data-theme='dark'] .note-badge--blocked { background: rgba(239, 68, 68, 0.2); color: #fca5a5; }
  .note-badge--overdue { background: #fef3c7; color: #92400e; }
  [data-theme='dark'] .note-badge--overdue { background: rgba(245, 158, 11, 0.2); color: #fcd34d; }
  
  .note-title {
    font-size: 15px; font-weight: 700; color: var(--color-text);
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
    overflow: hidden; line-height: 1.4; margin-bottom: 6px;
    letter-spacing: -0.01em;
  }
  .note-desc {
    font-size: 12px; color: var(--color-muted);
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
    overflow: hidden; line-height: 1.5;
    margin-bottom: 8px;
  }
  .note-divider {
    height: 1px; background: rgba(0,0,0,0.08);
    margin: 8px 0;
  }
  [data-theme='dark'] .note-divider { background: rgba(255,255,255,0.1); }
  
  .note-avatar {
    font-size: 10px; font-weight: 800;
    background: #C7D2FE; color: #3730A3;
    width: 24px; height: 24px;
    border-radius: 50%; display: flex; align-items: center; justify-content: center;
    box-shadow: 0 1px 2px rgba(0,0,0,0.1);
  }
  .note-date { font-size: 11px; font-weight: 500; color: var(--color-muted); }
  .note-date--overdue { color: var(--color-danger); font-weight: 700; }
  .note-checklist {
    font-size: 11px; font-weight: 600; color: var(--color-muted);
    background: rgba(0,0,0,0.08); padding: 2px 8px; border-radius: 12px;
    margin-left: auto;
  }
  [data-theme='dark'] .note-checklist { background: rgba(255,255,255,0.1); }
`
document.head.appendChild(styleEl)
