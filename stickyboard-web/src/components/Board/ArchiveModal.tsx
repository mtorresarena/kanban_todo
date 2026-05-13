import { useEffect, useState } from 'react'
import { useBoardStore } from '../../store/boardStore'
import { Note, NOTE_COLORS, NoteColor } from '../../types/domain'
import { db } from '../../db/dal'

interface Props {
    boardId: string
    onClose: () => void
}

export default function ArchiveModal({ boardId, onClose }: Props) {
    const { refresh } = useBoardStore()
    const [archived, setArchived] = useState<Note[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        db.notes.getArchived(boardId).then((notes) => {
            setArchived(notes)
            setLoading(false)
        })
    }, [boardId])

    const handleRestore = async (noteId: string) => {
        await db.notes.restore(noteId)
        setArchived((prev) => prev.filter((n) => n.id !== noteId))
        await refresh()
    }

    const handleDelete = async (noteId: string) => {
        await db.notes.delete(noteId)
        setArchived((prev) => prev.filter((n) => n.id !== noteId))
    }

    return (
        <div className="archive-backdrop" onClick={onClose}>
            <div className="archive-modal" onClick={(e) => e.stopPropagation()}>
                <div className="archive-header">
                    <h2>📦 Archivo</h2>
                    <span className="archive-count">{archived.length} nota{archived.length !== 1 ? 's' : ''}</span>
                    <button className="archive-close" onClick={onClose}>✕</button>
                </div>

                <div className="archive-body">
                    {loading ? (
                        <p className="archive-empty">Cargando…</p>
                    ) : archived.length === 0 ? (
                        <div className="archive-empty-state">
                            <span>📭</span>
                            <p>No hay notas archivadas</p>
                        </div>
                    ) : (
                        <ul className="archive-list">
                            {archived.map((note) => {
                                const bg = NOTE_COLORS[note.noteColor as NoteColor] ?? '#FFF9C4'
                                return (
                                    <li key={note.id} className="archive-item" style={{ borderLeft: `4px solid ${bg}` }}>
                                        <div className="archive-item-info">
                                            <span className="archive-item-title">{note.title}</span>
                                            {note.archivedAt && (
                                                <span className="archive-item-date">
                                                    {new Date(note.archivedAt).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })}
                                                </span>
                                            )}
                                        </div>
                                        <div className="archive-item-actions">
                                            <button
                                                className="archive-btn archive-btn--restore"
                                                onClick={() => handleRestore(note.id)}
                                                title="Restaurar a To Do"
                                            >
                                                ↩ Restaurar
                                            </button>
                                            <button
                                                className="archive-btn archive-btn--delete"
                                                onClick={() => handleDelete(note.id)}
                                                title="Eliminar permanentemente"
                                            >
                                                🗑
                                            </button>
                                        </div>
                                    </li>
                                )
                            })}
                        </ul>
                    )}
                </div>
            </div>

            <style>{`
                .archive-backdrop {
                    position: fixed; inset: 0;
                    background: rgba(0,0,0,0.4);
                    backdrop-filter: blur(2px);
                    z-index: 300;
                    display: flex; align-items: center; justify-content: center;
                }
                .archive-modal {
                    background: var(--color-bg);
                    width: 520px; max-width: 90vw;
                    max-height: 70vh;
                    border-radius: 14px;
                    box-shadow: var(--shadow-panel);
                    display: flex; flex-direction: column;
                    overflow: hidden;
                    animation: fade-in 0.18s ease;
                }
                .archive-header {
                    display: flex; align-items: center; gap: 10px;
                    padding: 16px 20px;
                    border-bottom: 1px solid var(--color-border);
                    flex-shrink: 0;
                }
                .archive-header h2 { font-size: 15px; margin: 0; flex: 1; }
                .archive-count {
                    font-size: 11px; font-weight: 600;
                    background: var(--color-count-bg); color: var(--color-count-text);
                    padding: 2px 8px; border-radius: 20px;
                }
                .archive-close {
                    background: none; border: none; cursor: pointer;
                    font-size: 14px; color: var(--color-muted);
                    padding: 4px 8px; border-radius: 6px;
                    transition: background 0.12s;
                }
                .archive-close:hover { background: rgba(0,0,0,0.07); color: var(--color-text); }
                .archive-body {
                    flex: 1; overflow-y: auto;
                    padding: 12px 16px;
                }
                .archive-empty {
                    color: var(--color-muted); font-size: 13px;
                    text-align: center; padding: 32px 0;
                }
                .archive-empty-state {
                    display: flex; flex-direction: column; align-items: center;
                    gap: 12px; padding: 40px 0;
                    color: var(--color-muted);
                }
                .archive-empty-state span { font-size: 32px; }
                .archive-empty-state p { font-size: 13px; margin: 0; }
                .archive-list {
                    display: flex; flex-direction: column; gap: 8px;
                    list-style: none; padding: 0; margin: 0;
                }
                .archive-item {
                    display: flex; align-items: center; justify-content: space-between;
                    gap: 12px;
                    padding: 10px 12px;
                    border-radius: 8px;
                    background: var(--color-column-bg);
                    border: 1px solid var(--color-border);
                    transition: background 0.1s;
                }
                .archive-item:hover { background: var(--color-sidebar-bg); }
                .archive-item-info {
                    flex: 1; min-width: 0;
                    display: flex; flex-direction: column; gap: 3px;
                }
                .archive-item-title {
                    font-size: 13px; font-weight: 500;
                    color: var(--color-text);
                    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
                }
                .archive-item-date {
                    font-size: 11px; color: var(--color-muted);
                }
                .archive-item-actions {
                    display: flex; gap: 6px; flex-shrink: 0;
                }
                .archive-btn {
                    border: none; border-radius: 6px; cursor: pointer;
                    font-size: 12px; font-weight: 500;
                    padding: 5px 10px;
                    transition: background 0.15s;
                    font-family: var(--font-sans);
                }
                .archive-btn--restore {
                    background: rgba(74,144,217,0.12);
                    color: var(--color-primary);
                }
                .archive-btn--restore:hover {
                    background: rgba(74,144,217,0.25);
                }
                .archive-btn--delete {
                    background: rgba(239,68,68,0.1);
                    color: var(--color-danger);
                    padding: 5px 8px;
                }
                .archive-btn--delete:hover {
                    background: rgba(239,68,68,0.2);
                }
            `}</style>
        </div>
    )
}
