import { useEffect, useState, useCallback, useRef } from 'react'
import { useNoteStore } from '../../store/noteStore'
import { useUIStore } from '../../store/uiStore'
import { useBoardStore } from '../../store/boardStore'
import { useUndoStore } from '../../store/undoStore'
import { Note, Label, Column, NOTE_COLORS, NoteColor, getContrastColor } from '../../types/domain'
import { ChecklistItem } from '../../types/domain'
import { db } from '../../db/dal'
import LabelManagerModal from './LabelManagerModal'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

function useDebounce<T>(value: T, delay: number): T {
    const [debounced, setDebounced] = useState(value)
    useEffect(() => {
        const t = setTimeout(() => setDebounced(value), delay)
        return () => clearTimeout(t)
    }, [value, delay])
    return debounced
}

const COLOR_OPTIONS: NoteColor[] = ['yellow', 'pink', 'blue', 'lilac', 'mint', 'peach']

export default function DetailPanel() {
    const { selectedNoteId, selectNote, updateNote, deleteNote, archiveNote } = useNoteStore()
    const { isPanelOpen, closePanel } = useUIStore()
    const { notes, labels, columns } = useBoardStore()
    const { push: pushUndo } = useUndoStore()

    const note = notes.find((n) => n.id === selectedNoteId) ?? null
    const column = columns.find((c) => c.id === note?.columnId) ?? null
    const label = note?.labelId ? labels.find((l) => l.id === note.labelId) : null

    // Local state for editing
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [isEditingDesc, setIsEditingDesc] = useState(false)
    const [checklist, setChecklist] = useState<ChecklistItem[]>([])
    const [newItemText, setNewItemText] = useState('')
    const [isLabelManagerOpen, setIsLabelManagerOpen] = useState(false)

    // Sync from store note to local state when note changes
    useEffect(() => {
        if (!note) return
        setTitle(note.title)
        setDescription(note.description ?? '')
        // Load checklist
        db.checklist.getByNote(note.id).then(setChecklist)
    }, [note?.id])

    // Debounced autosave
    const dTitle = useDebounce(title, 500)
    const dDescription = useDebounce(description, 500)

    const prevSavedRef = useRef({ title: '', description: '' })

    useEffect(() => {
        if (!note) return
        const prev = prevSavedRef.current
        const changed = dTitle !== prev.title || dDescription !== prev.description
        if (!changed) return

        prevSavedRef.current = { title: dTitle, description: dDescription }
        updateNote(note.id, { title: dTitle, description: dDescription })
    }, [dTitle, dDescription, note?.id])

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Escape') { closePanel(); selectNote(null) }
        },
        [closePanel, selectNote]
    )

    const handleDelete = useCallback(async () => {
        if (!note) return
        // Flush any pending debounced edits before destroying the note
        await updateNote(note.id, { title, description })
        pushUndo({ type: 'delete', note })
        await deleteNote(note.id)
        closePanel()
        selectNote(null)
    }, [note, title, description, updateNote, pushUndo, deleteNote, closePanel, selectNote])

    const handleArchive = useCallback(async () => {
        if (!note) return
        // Flush any pending debounced edits before archiving
        await updateNote(note.id, { title, description })
        pushUndo({ type: 'archive', note })
        await archiveNote(note.id)
        closePanel()
        selectNote(null)
    }, [note, title, description, updateNote, pushUndo, archiveNote, closePanel, selectNote])

    const handleColorChange = useCallback(
        (color: NoteColor) => {
            if (!note) return
            updateNote(note.id, { noteColor: color })
        },
        [note, updateNote]
    )

    const handleLabelChange = useCallback(
        (labelId: string | null) => {
            if (!note) return
            updateNote(note.id, { labelId })
        },
        [note, updateNote]
    )

    const handleToggleBlocked = useCallback(() => {
        if (!note) return
        updateNote(note.id, { isBlocked: !note.isBlocked })
    }, [note, updateNote])

    const handleTogglePinned = useCallback(() => {
        if (!note) return
        updateNote(note.id, { isPinned: !note.isPinned })
    }, [note, updateNote])

    // Checklist actions
    const addChecklistItem = useCallback(async () => {
        if (!note || !newItemText.trim()) return
        const item = await db.checklist.create(note.id, newItemText.trim())
        setChecklist((prev) => [...prev, item])
        setNewItemText('')
    }, [note, newItemText])

    const toggleChecklistItem = useCallback(async (item: ChecklistItem) => {
        await db.checklist.update(item.id, item.text, !item.isDone)
        setChecklist((prev) =>
            prev.map((i) => (i.id === item.id ? { ...i, isDone: !i.isDone } : i))
        )
        await useBoardStore.getState().refresh()
    }, [])

    const deleteChecklistItem = useCallback(async (itemId: string) => {
        await db.checklist.delete(itemId)
        setChecklist((prev) => prev.filter((i) => i.id !== itemId))
        await useBoardStore.getState().refresh()
    }, [])

    if (!isPanelOpen || !note) return null

    const doneCount = checklist.filter((i) => i.isDone).length
    const bgColor = NOTE_COLORS[note.noteColor]

    return (
        <>
            {/* Backdrop */}
            <div
                className="panel-backdrop"
                onClick={() => { closePanel(); selectNote(null) }}
            />

            {/* Panel */}
            <aside
                className="detail-panel"
                onKeyDown={handleKeyDown}
                tabIndex={-1}
                style={{ '--note-bg': bgColor } as React.CSSProperties}
            >
                {/* Header */}
                <div className="panel-header" style={{ background: bgColor }}>
                    <div className="panel-header-actions">
                        <button
                            className={`panel-action ${note.isPinned ? 'panel-action--active' : ''}`}
                            onClick={handleTogglePinned}
                            title="Fijar nota"
                        >📌</button>
                        <button
                            className={`panel-action ${note.isBlocked ? 'panel-action--active panel-action--danger' : ''}`}
                            onClick={handleToggleBlocked}
                            title="Marcar como bloqueada"
                        >🚫</button>
                    </div>
                    <button
                        className="panel-close"
                        onClick={() => { closePanel(); selectNote(null) }}
                        title="Cerrar (Esc)"
                    >✕</button>
                </div>

                <div className="panel-body">
                    {/* Title */}
                    <textarea
                        className="panel-title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        maxLength={120}
                        rows={2}
                        placeholder="Título de la nota"
                    />

                    {/* Label selector */}
                    <div className="panel-field">
                        <div className="panel-label-header">
                            <label className="panel-label-text">Etiqueta</label>
                            <button
                                className="panel-label-edit-btn"
                                title="Gestionar Etiquetas"
                                onClick={() => setIsLabelManagerOpen(true)}
                            >
                                ⚙️ Administrar
                            </button>
                        </div>
                        <div className="panel-label-options">
                            <button
                                className={`panel-label-chip ${!note.labelId ? 'panel-label-chip--active' : ''}`}
                                style={{ background: '#E5E3DD', color: '#717171' }}
                                onClick={() => handleLabelChange(null)}
                            >
                                Sin etiqueta
                            </button>
                            {labels.map((l) => (
                                <button
                                    key={l.id}
                                    className={`panel-label-chip ${note.labelId === l.id ? 'panel-label-chip--active' : ''}`}
                                    style={{
                                        background: l.color,
                                        color: getContrastColor(l.color),
                                        outline: note.labelId === l.id ? `2px solid ${l.color}` : 'none',
                                        outlineOffset: '2px'
                                    }}
                                    onClick={() => handleLabelChange(l.id)}
                                >
                                    {l.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Color picker */}
                    <div className="panel-field">
                        <label className="panel-label-text">Color de nota</label>
                        <div className="panel-colors">
                            {COLOR_OPTIONS.map((c) => (
                                <button
                                    key={c}
                                    className={`panel-color-swatch ${note.noteColor === c ? 'panel-color-swatch--selected' : ''}`}
                                    style={{ background: NOTE_COLORS[c] }}
                                    onClick={() => handleColorChange(c)}
                                    title={c}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Description */}
                    <div className="panel-field">
                        <label className="panel-label-text">Descripción</label>
                        {isEditingDesc ? (
                            <textarea
                                className="panel-description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                onBlur={() => setIsEditingDesc(false)}
                                autoFocus
                                placeholder="Añade una descripción (Markdown soportado)…"
                                rows={4}
                            />
                        ) : (
                            <div
                                className="panel-description-preview markdown-body"
                                onClick={() => setIsEditingDesc(true)}
                            >
                                {description ? (
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                        {description}
                                    </ReactMarkdown>
                                ) : (
                                    <span className="placeholder-text">Añade una descripción (Markdown soportado)… Haz clic aquí para editar.</span>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Checklist */}
                    <div className="panel-field">
                        <label className="panel-label-text">
                            Checklist {checklist.length > 0 && <span className="panel-checklist-count">{doneCount}/{checklist.length}</span>}
                        </label>

                        {checklist.length > 0 && (
                            <div className="checklist-progress-bar">
                                <div
                                    className="checklist-progress-fill"
                                    style={{ width: `${(doneCount / checklist.length) * 100}%` }}
                                />
                            </div>
                        )}

                        <ul className="checklist-list">
                            {checklist.map((item) => (
                                <li key={item.id} className="checklist-item">
                                    <input
                                        type="checkbox"
                                        checked={item.isDone}
                                        onChange={() => toggleChecklistItem(item)}
                                        className="checklist-checkbox"
                                    />
                                    <span className={`checklist-text ${item.isDone ? 'checklist-text--done' : ''}`}>
                                        {item.text}
                                    </span>
                                    <button
                                        className="checklist-delete"
                                        onClick={() => deleteChecklistItem(item.id)}
                                        title="Eliminar item"
                                    >✕</button>
                                </li>
                            ))}
                        </ul>

                        <div className="checklist-add">
                            <input
                                className="checklist-input"
                                placeholder="+ Añadir item…"
                                value={newItemText}
                                onChange={(e) => setNewItemText(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') { e.preventDefault(); addChecklistItem() }
                                }}
                            />
                        </div>
                    </div>

                    {/* Due date */}
                    <div className="panel-field">
                        <label className="panel-label-text">Fecha límite</label>
                        <input
                            type="date"
                            className="panel-input"
                            value={note.dueDate ?? ''}
                            onChange={(e) =>
                                updateNote(note.id, { dueDate: e.target.value || null })
                            }
                        />
                    </div>

                    {/* Assignee */}
                    <div className="panel-field">
                        <label className="panel-label-text">Asignado a</label>
                        <input
                            className="panel-input"
                            placeholder="Nombre…"
                            defaultValue={note.assigneeName ?? ''}
                            onBlur={(e) =>
                                updateNote(note.id, { assigneeName: e.target.value || null })
                            }
                        />
                    </div>

                    {/* Column info */}
                    <div className="panel-field panel-column-info">
                        <span className="panel-label-text">Columna</span>
                        <span className="panel-column-badge">{column?.name ?? '—'}</span>
                    </div>
                </div>

                {/* Footer actions */}
                <div className="panel-footer">
                    <button className="panel-btn panel-btn--archive" onClick={handleArchive}>
                        📦 Archivar
                    </button>
                    <button className="panel-btn panel-btn--delete" onClick={handleDelete}>
                        🗑 Eliminar
                    </button>
                </div>
            </aside>

            <LabelManagerModal
                isOpen={isLabelManagerOpen}
                onClose={() => setIsLabelManagerOpen(false)}
            />

            <style>{`
        .panel-backdrop {
          position: fixed; inset: 0;
          z-index: 200;
          background: transparent;
        }
        .detail-panel {
          position: fixed;
          top: 0; right: 0; bottom: 0;
          width: 30%;
          min-width: 320px;
          max-width: 440px;
          background: #fff;
          box-shadow: var(--shadow-panel);
          z-index: 201;
          display: flex;
          flex-direction: column;
          animation: slide-in-right 0.25s ease;
          overflow: hidden;
        }
        .panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px;
          border-bottom: 1px solid rgba(0,0,0,0.07);
          flex-shrink: 0;
        }
        .panel-header-actions { display: flex; gap: 6px; }
        .panel-action {
          background: none; border: none; cursor: pointer;
          font-size: 16px; padding: 4px 6px;
          border-radius: 6px; transition: background 0.12s;
          opacity: 0.6;
        }
        .panel-action:hover { background: rgba(0,0,0,0.07); opacity: 1; }
        .panel-action--active { opacity: 1; }
        .panel-action--danger { color: var(--color-danger); }
        .panel-close {
          background: none; border: none; cursor: pointer;
          font-size: 14px; color: var(--color-muted);
          padding: 4px 8px; border-radius: 6px;
          transition: background 0.12s;
        }
        .panel-close:hover { background: rgba(0,0,0,0.07); color: var(--color-text); }

        .panel-body {
          flex: 1; overflow-y: auto;
          padding: 16px;
          display: flex; flex-direction: column; gap: 16px;
        }
        .panel-title {
          width: 100%; border: none; outline: none;
          font-size: 18px; font-weight: 700;
          font-family: var(--font-sans);
          color: var(--color-text);
          resize: none; line-height: 1.4;
          background: transparent;
        }
        .panel-field { display: flex; flex-direction: column; gap: 6px; }
        .panel-label-text {
          font-size: 11px; font-weight: 600;
          text-transform: uppercase; letter-spacing: 0.5px;
          color: var(--color-muted);
          display: flex; align-items: center; gap: 6px;
        }
        .panel-label-header {
          display: flex; justify-content: space-between; align-items: center;
          margin-bottom: 4px;
        }
        .panel-label-edit-btn {
          background: var(--color-bg); border: 1px solid var(--color-border); 
          font-size: 10px; cursor: pointer;
          color: var(--color-primary); font-weight: 600; padding: 4px 8px;
          border-radius: 4px; transition: background 0.15s;
          display: flex; align-items: center; justify-content: center;
        }
        .panel-label-edit-btn:hover { background: #E3F2FD; border-color: #60A5FA; }
        .panel-label-options { display: flex; flex-wrap: wrap; gap: 6px; }
        .panel-label-chip {
          font-size: 11px; font-weight: 600;
          padding: 3px 10px; border-radius: 20px;
          border: none; cursor: pointer;
          transition: transform 0.1s;
        }
        .panel-label-chip:hover { transform: scale(1.04); }
        .panel-label-chip--active { box-shadow: 0 0 0 2px rgba(0,0,0,0.2) inset; }

        .panel-colors { display: flex; gap: 8px; }
        .panel-color-swatch {
          width: 24px; height: 24px; border-radius: 50%;
          border: 2px solid transparent; cursor: pointer;
          transition: transform 0.12s;
          box-shadow: 0 1px 3px rgba(0,0,0,0.15);
        }
        .panel-color-swatch:hover { transform: scale(1.15); }
        .panel-color-swatch--selected { border-color: #1A1A1A; transform: scale(1.15); }

        .panel-description {
          width: 100%; border: 1px solid var(--color-border);
          border-radius: 8px; padding: 8px 10px;
          font-size: 13px; font-family: var(--font-sans);
          color: var(--color-text); resize: vertical;
          outline: none; transition: border-color 0.15s;
          line-height: 1.5; background: transparent;
        }
        .panel-description:focus { border-color: var(--color-primary); }
        .panel-description-preview {
          width: 100%; border: 1px solid transparent;
          border-radius: 8px; padding: 8px 10px;
          font-size: 13px; font-family: var(--font-sans);
          color: var(--color-text); cursor: text;
          min-height: 80px; line-height: 1.5;
        }
        .panel-description-preview:hover { border-color: var(--color-border); }
        .panel-description-preview p { margin: 0 0 8px 0; }
        .panel-description-preview p:last-child { margin-bottom: 0; }
        .panel-description-preview ul, .panel-description-preview ol { margin: 0 0 8px 0; padding-left: 20px; }
        .panel-description-preview a { color: var(--color-primary); text-decoration: none; }
        .panel-description-preview a:hover { text-decoration: underline; }
        .panel-description-preview code { background: #E5E3DD; padding: 2px 4px; border-radius: 4px; font-family: monospace; font-size: 12px; }
        .panel-description-preview pre { background: #1E1E1E; color: #D4D4D4; padding: 8px; border-radius: 6px; overflow-x: auto; margin: 0 0 8px 0; }
        .panel-description-preview pre code { background: transparent; padding: 0; color: #D4D4D4; }
        .panel-description-preview input[type="checkbox"] { margin-right: 6px; }
        .panel-description-preview blockquote { border-left: 3px solid #ccc; margin: 0 0 8px 0; padding-left: 10px; color: var(--color-muted); font-style: italic; }
        .placeholder-text { color: var(--color-muted); font-style: italic; }

        .panel-input {
          border: 1px solid var(--color-border); border-radius: 8px;
          padding: 7px 10px; font-size: 13px;
          font-family: var(--font-sans); outline: none;
          transition: border-color 0.15s; width: 100%;
          background: transparent; color: var(--color-text);
        }
        .panel-input:focus { border-color: var(--color-primary); }

        .panel-checklist-count {
          font-size: 10px; background: var(--color-primary);
          color: #fff; padding: 1px 7px; border-radius: 20px;
          font-weight: 700; letter-spacing: 0;
        }
        .checklist-progress-bar {
          height: 4px; background: #E5E3DD;
          border-radius: 2px; overflow: hidden;
        }
        .checklist-progress-fill {
          height: 100%; background: var(--color-success);
          border-radius: 2px; transition: width 0.3s ease;
        }
        .checklist-list { display: flex; flex-direction: column; gap: 4px; }
        .checklist-item {
          display: flex; align-items: center; gap: 8px;
          padding: 4px 6px; border-radius: 6px;
          transition: background 0.1s;
        }
        .checklist-item:hover { background: #f7f6f3; }
        .checklist-checkbox {
          width: 16px; height: 16px; cursor: pointer;
          accent-color: var(--color-primary);
        }
        .checklist-text {
          flex: 1; font-size: 13px; color: var(--color-text);
        }
        .checklist-text--done {
          text-decoration: line-through; color: var(--color-muted);
        }
        .checklist-delete {
          background: none; border: none; cursor: pointer;
          font-size: 10px; color: #ccc; padding: 2px 4px;
          border-radius: 4px; opacity: 0;
          transition: opacity 0.12s;
        }
        .checklist-item:hover .checklist-delete { opacity: 1; }
        .checklist-delete:hover { color: var(--color-danger); background: #FEE2E2; }
        .checklist-add { margin-top: 4px; }
        .checklist-input {
          width: 100%; border: 1px dashed var(--color-border);
          border-radius: 8px; padding: 7px 10px;
          font-size: 13px; font-family: var(--font-sans);
          outline: none; color: var(--color-muted);
          background: transparent; transition: border-color 0.15s, color 0.15s;
        }
        .checklist-input:focus {
          border-color: var(--color-primary);
          color: var(--color-text);
          background: var(--color-bg);
        }

        .panel-column-info {
          flex-direction: row; align-items: center;
          justify-content: space-between;
        }
        .panel-column-badge {
          font-size: 12px; font-weight: 500;
          background: #E5E3DD; color: #717171;
          padding: 3px 10px; border-radius: 20px;
        }

        .panel-footer {
          display: flex; gap: 8px;
          padding: 12px 16px;
          border-top: 1px solid var(--color-border);
          flex-shrink: 0;
        }
        .panel-btn {
          flex: 1; padding: 10px 12px;
          border: none; border-radius: 8px;
          font-size: 13px; font-weight: 600;
          font-family: var(--font-sans);
          cursor: pointer;
          transition: background 0.15s, transform 0.1s, box-shadow 0.15s;
          display: flex; align-items: center; justify-content: center; gap: 4px;
        }
        .panel-btn:active { transform: scale(0.97); }
        .panel-btn--archive {
          background: #FEF3C7; color: #92400E;
          box-shadow: 0 1px 2px rgba(146, 64, 14, 0.1);
        }
        .panel-btn--archive:hover {
          background: #FDE68A; color: #78350F;
          box-shadow: 0 2px 6px rgba(146, 64, 14, 0.18);
        }
        .panel-btn--delete {
          background: #FEE2E2; color: #991B1B;
          box-shadow: 0 1px 2px rgba(153, 27, 27, 0.1);
        }
        .panel-btn--delete:hover {
          background: #FECACA; color: #7F1D1D;
          box-shadow: 0 2px 6px rgba(153, 27, 27, 0.18);
        }

        /* Dark mode overrides */
        [data-theme='dark'] .detail-panel { background: #1E1E1E; }
        [data-theme='dark'] .checklist-item:hover { background: rgba(255,255,255,0.05); }
        [data-theme='dark'] .panel-column-badge { background: #2A2A2A; color: var(--color-muted); }
        [data-theme='dark'] .panel-description-preview code { background: #2A2A2A; color: var(--color-text); }
        [data-theme='dark'] .panel-description-preview blockquote { border-color: #444; }
        [data-theme='dark'] .checklist-progress-bar { background: #2A2A2A; }
        [data-theme='dark'] .panel-btn--archive {
          background: rgba(254, 243, 199, 0.12); color: #FCD34D;
        }
        [data-theme='dark'] .panel-btn--archive:hover {
          background: rgba(254, 243, 199, 0.2); color: #FBBF24;
        }
        [data-theme='dark'] .panel-btn--delete {
          background: rgba(254, 226, 226, 0.12); color: #FCA5A5;
        }
        [data-theme='dark'] .panel-btn--delete:hover {
          background: rgba(254, 226, 226, 0.2); color: #F87171;
        }
      `}</style>
        </>
    )
}
