import { useState } from 'react'
import { useBoardStore } from '../../store/boardStore'
import { NOTE_COLORS, NoteColor } from '../../types/domain'

interface Props {
    boardId: string
    onClose: () => void
}

export default function ColumnManagerModal({ boardId, onClose }: Props) {
    const { columns, createColumn, updateColumn, deleteColumn, reorderColumns } = useBoardStore()

    // Create new column state
    const [newName, setNewName] = useState('')
    const [newColor, setNewColor] = useState<NoteColor>('yellow')

    // Editing existing column state
    const [editingId, setEditingId] = useState<string | null>(null)
    const [editName, setEditName] = useState('')
    const [editColor, setEditColor] = useState<NoteColor>('yellow')

    const availableColors = Object.keys(NOTE_COLORS) as NoteColor[]

    const handleCreate = async () => {
        if (!newName.trim()) return
        await createColumn(newName.trim(), newColor)
        setNewName('')
        setNewColor('yellow')
    }

    const startEditing = (col: any) => {
        setEditingId(col.id)
        setEditName(col.name)
        setEditColor(col.colorAccent || 'yellow')
    }

    const saveEdit = async () => {
        if (!editingId || !editName.trim()) return
        await updateColumn(editingId, editName.trim(), editColor)
        setEditingId(null)
    }

    const handleDelete = async (id: string) => {
        if (confirm('¿Seguro que quieres eliminar esta columna y todas sus notas?')) {
            await deleteColumn(id)
        }
    }

    // Basic reorder function moving item up or down
    const moveColumn = async (id: string, direction: -1 | 1) => {
        const idx = columns.findIndex(c => c.id === id)
        if (idx === -1) return
        const newIdx = idx + direction
        if (newIdx < 0 || newIdx >= columns.length) return

        const newCols = [...columns]
        const temp = newCols[idx]
        newCols[idx] = newCols[newIdx]
        newCols[newIdx] = temp

        await reorderColumns(newCols.map(c => c.id))
    }

    return (
        <div className="modal-backdrop" onClick={onClose}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Administrar Columnas</h2>
                    <button className="btn-close" onClick={onClose}>×</button>
                </div>

                <div className="column-list">
                    {columns.map((col, index) => (
                        <div key={col.id} className="column-item">
                            {editingId === col.id ? (
                                <div className="column-edit-form">
                                    <input
                                        className="column-edit-input"
                                        value={editName}
                                        onChange={e => setEditName(e.target.value)}
                                        autoFocus
                                    />
                                    <div className="color-picker">
                                        {availableColors.map(c => (
                                            <button
                                                key={c}
                                                className={`color-btn ${editColor === c ? 'color-btn--active' : ''}`}
                                                style={{ background: NOTE_COLORS[c] }}
                                                onClick={() => setEditColor(c)}
                                            />
                                        ))}
                                    </div>
                                    <div className="column-edit-actions">
                                        <button className="btn-save" onClick={saveEdit}>OK</button>
                                        <button className="btn-cancel" onClick={() => setEditingId(null)}>x</button>
                                    </div>
                                </div>
                            ) : (
                                <div className="column-view">
                                    <div className="column-view-left">
                                        <div
                                            className="column-color-indicator"
                                            style={{ background: NOTE_COLORS[(col.colorAccent as NoteColor) || 'yellow'] }}
                                        />
                                        <span className="column-view-name">{col.name}</span>
                                    </div>
                                    <div className="column-view-right">
                                        <button
                                            className="icon-btn"
                                            onClick={() => moveColumn(col.id, -1)}
                                            disabled={index === 0}
                                        >↑</button>
                                        <button
                                            className="icon-btn"
                                            onClick={() => moveColumn(col.id, 1)}
                                            disabled={index === columns.length - 1}
                                        >↓</button>
                                        <button className="icon-btn" onClick={() => startEditing(col)}>✎</button>
                                        <button className="icon-btn danger" onClick={() => handleDelete(col.id)}>🗑</button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                <div className="column-create">
                    <h4>Nueva Columna</h4>
                    <div className="column-create-form">
                        <input
                            className="column-create-input"
                            placeholder="Nombre..."
                            value={newName}
                            onChange={e => setNewName(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleCreate()}
                        />
                        <div className="color-picker">
                            {availableColors.map(c => (
                                <button
                                    key={c}
                                    title={c}
                                    className={`color-btn ${newColor === c ? 'color-btn--active' : ''}`}
                                    style={{ background: NOTE_COLORS[c] }}
                                    onClick={() => setNewColor(c)}
                                />
                            ))}
                        </div>
                        <button className="btn-add" onClick={handleCreate} disabled={!newName.trim()}>
                            Añadir
                        </button>
                    </div>
                </div>
            </div>

            <style>{`
                .modal-backdrop {
                    position: fixed; inset: 0; background: rgba(0,0,0,0.4);
                    backdrop-filter: blur(2px); z-index: 1000;
                    display: flex; align-items: center; justify-content: center;
                }
                .modal-content {
                    background: var(--color-bg); width: 420px;
                    border-radius: 12px;
                    box-shadow: var(--shadow-panel); overflow: hidden;
                    display: flex; flex-direction: column;
                }
                .modal-header {
                    display: flex; align-items: center; justify-content: space-between;
                    padding: 16px 20px; border-bottom: 1px solid var(--color-border);
                }
                .modal-header h2 { font-size: 15px; margin: 0; }
                .btn-close {
                    background: none; border: none; font-size: 20px;
                    cursor: pointer; color: var(--color-muted);
                }
                .column-list {
                    padding: 16px 20px; max-height: 300px;
                    overflow-y: auto; display: flex; flex-direction: column; gap: 8px;
                }
                .column-item {
                    border: 1px solid var(--color-border);
                    border-radius: 8px; background: #fff; padding: 10px;
                }
                [data-theme='dark'] .column-item { background: #1E1E1E; }
                
                .column-view {
                    display: flex; align-items: center; justify-content: space-between;
                }
                .column-view-left { display: flex; align-items: center; gap: 10px; flex: 1; }
                .column-color-indicator {
                    width: 14px; height: 14px; border-radius: 50%;
                    border: 1px solid rgba(0,0,0,0.1); flex-shrink: 0;
                }
                .column-view-name { font-size: 13px; font-weight: 500; }
                .column-view-right { display: flex; gap: 4px; }
                .icon-btn {
                    background: none; border: none; cursor: pointer;
                    width: 24px; height: 24px; border-radius: 4px;
                    display: flex; align-items: center; justify-content: center;
                    color: var(--color-muted); font-size: 12px;
                }
                .icon-btn:hover:not(:disabled) { background: #f0f0f0; color: var(--color-text); }
                [data-theme='dark'] .icon-btn:hover:not(:disabled) { background: #333; }
                .icon-btn:disabled { opacity: 0.3; cursor: default; }
                .icon-btn.danger:hover { background: #FEE2E2; color: var(--color-danger); }
                [data-theme='dark'] .icon-btn.danger:hover { background: #4a1212; }

                .column-edit-form {
                    display: flex; align-items: center; gap: 10px;
                }
                .column-edit-input, .column-create-input {
                    flex: 1; border: 1px solid var(--color-border); padding: 6px 8px;
                    border-radius: 6px; font-size: 13px; font-family: var(--font-sans);
                    background: transparent; color: var(--color-text); outline: none;
                }
                .column-edit-input:focus, .column-create-input:focus {
                    border-color: var(--color-primary);
                }
                .color-picker {
                    display: flex; gap: 4px; align-items: center;
                }
                .color-btn {
                    width: 16px; height: 16px; border-radius: 50%;
                    border: 1px solid rgba(0,0,0,0.1); cursor: pointer;
                    transition: transform 0.1s;
                }
                .color-btn--active {
                    transform: scale(1.3);
                    border: 1px solid var(--color-text);
                }
                .column-edit-actions { display: flex; gap: 4px; }
                .btn-save { background: var(--color-primary); color: #fff; border: none; border-radius: 4px; padding: 4px 8px; font-size: 11px; cursor: pointer; }
                .btn-cancel { background: transparent; color: var(--color-muted); border: 1px solid var(--color-border); border-radius: 4px; padding: 4px 8px; font-size: 11px; cursor: pointer; }

                .column-create {
                    padding: 16px 20px; border-top: 1px solid var(--color-border);
                    background: #fdfdfd; 
                }
                [data-theme='dark'] .column-create { background: var(--color-sidebar-bg); }
                .column-create h4 { font-size: 12px; color: var(--color-muted); margin: 0 0 10px 0; }
                .column-create-form {
                    display: flex; align-items: center; gap: 10px;
                }
                .btn-add {
                    background: var(--color-primary); border: none; color: #fff;
                    padding: 6px 12px; border-radius: 6px; font-size: 12px; font-weight: 600;
                    cursor: pointer;
                }
                .btn-add:disabled { opacity: 0.5; cursor: not-allowed; }
            `}</style>
        </div>
    )
}
