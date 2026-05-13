import { useState } from 'react'
import { useBoardStore } from '../../store/boardStore'
import { getContrastColor } from '../../types/domain'

interface Props {
    isOpen: boolean
    onClose: () => void
}

const PRESET_COLORS = [
    '#EF4444', '#F97316', '#F59E0B', '#10B981', '#14B8A6',
    '#3B82F6', '#6366F1', '#8B5CF6', '#D946EF', '#F43F5E',
    '#64748B', '#1E293B', '#FCE4EC', '#E8F5E9', '#E3F2FD'
]

export default function LabelManagerModal({ isOpen, onClose }: Props) {
    const { labels, createLabel, updateLabel, deleteLabel } = useBoardStore()

    const [editingId, setEditingId] = useState<string | null>(null)
    const [editName, setEditName] = useState('')
    const [editColor, setEditColor] = useState('#3B82F6')

    if (!isOpen) return null

    const handleStartEdit = (label: any) => {
        setEditingId(label.id)
        setEditName(label.name)
        setEditColor(label.color)
    }

    const handleCancelEdit = () => {
        setEditingId(null)
        setEditName('')
    }

    const handleSaveEdit = async () => {
        if (!editName.trim() || !editingId) return
        await updateLabel(editingId, editName.trim(), editColor)
        setEditingId(null)
    }

    const handleCreateNew = async () => {
        if (!editName.trim() || editingId) return
        await createLabel(editName.trim(), editColor)
        setEditName('')
    }

    return (
        <div className="label-modal-backdrop" onClick={onClose}>
            <div className="label-modal-content" onClick={e => e.stopPropagation()}>
                <header className="label-modal-header">
                    <h2>Gestor de Etiquetas</h2>
                    <button className="panel-close" onClick={onClose}>✕</button>
                </header>

                <div className="label-modal-body">
                    {/* List of existing labels */}
                    <ul className="label-list">
                        {labels.length === 0 && <p className="label-empty">No hay etiquetas creadas en este tablero.</p>}
                        {labels.map(label => (
                            <li key={label.id} className="label-list-item">
                                {editingId === label.id ? (
                                    <div className="label-edit-form">
                                        <input
                                            autoFocus
                                            className="label-input"
                                            value={editName}
                                            onChange={e => setEditName(e.target.value)}
                                            onKeyDown={e => { if (e.key === 'Enter') handleSaveEdit(); if (e.key === 'Escape') handleCancelEdit() }}
                                        />
                                        <div className="color-presets">
                                            {PRESET_COLORS.map(c => (
                                                <button
                                                    key={c}
                                                    type="button"
                                                    className={`label-color-btn ${editColor === c ? 'active' : ''}`}
                                                    style={{ background: c }}
                                                    onClick={() => setEditColor(c)}
                                                />
                                            ))}
                                        </div>
                                        <div className="label-actions">
                                            <button className="label-action-btn primary" onClick={handleSaveEdit}>Guardar</button>
                                            <button className="label-action-btn" onClick={handleCancelEdit}>Cancelar</button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <div className="label-preview">
                                            <span className="label-chip-preview" style={{ background: label.color, color: getContrastColor(label.color) }}>
                                                {label.name}
                                            </span>
                                        </div>
                                        <div className="label-row-actions">
                                            <button className="label-icon-btn" title="Editar" onClick={() => handleStartEdit(label)}>✎</button>
                                            <button className="label-icon-btn danger" title="Borrar" onClick={() => {
                                                if (confirm(`¿Seguro que quieres borrar la etiqueta "${label.name}"? Se quitará de todas las notas.`)) {
                                                    deleteLabel(label.id)
                                                }
                                            }}>🗑</button>
                                        </div>
                                    </>
                                )}
                            </li>
                        ))}
                    </ul>

                    {/* Create new label form (only if not editing) */}
                    {!editingId && (
                        <div className="label-create-section">
                            <h3>Crear nueva etiqueta</h3>
                            <div className="label-edit-form">
                                <input
                                    className="label-input"
                                    placeholder="Nombre de etiqueta..."
                                    value={editName}
                                    onChange={e => setEditName(e.target.value)}
                                    onKeyDown={e => { if (e.key === 'Enter') handleCreateNew() }}
                                />
                                <div className="color-presets">
                                    {PRESET_COLORS.map(c => (
                                        <button
                                            key={c}
                                            type="button"
                                            className={`label-color-btn ${editColor === c ? 'active' : ''}`}
                                            style={{ background: c }}
                                            onClick={() => setEditColor(c)}
                                        />
                                    ))}
                                </div>
                                <button className="label-action-btn primary full-width" onClick={handleCreateNew} disabled={!editName.trim()}>
                                    Añadir Etiqueta
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <style>{`
        .label-modal-backdrop {
          position: fixed; inset: 0; z-index: 999;
          background: rgba(0,0,0,0.4); backdrop-filter: blur(2px);
          display: flex; align-items: center; justify-content: center;
          animation: fade-in 0.2s ease;
        }
        .label-modal-content {
          background: #fff; border-radius: 16px; width: 360px; max-width: 90vw;
          box-shadow: 0 16px 48px rgba(0,0,0,0.2);
          display: flex; flex-direction: column; overflow: hidden;
        }
        .label-modal-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 16px 20px; border-bottom: 1px solid var(--color-border);
        }
        .label-modal-header h2 { font-size: 16px; font-weight: 600; color: var(--color-text); }
        .label-modal-body { padding: 20px; max-height: 60vh; overflow-y: auto; }
        
        .label-list { list-style: none; display: flex; flex-direction: column; gap: 8px; margin-bottom: 24px; }
        .label-list-item { 
          display: flex; align-items: center; justify-content: space-between; 
          padding: 8px 10px; border: 1px solid transparent; border-radius: 8px;
        }
        .label-list-item:hover { background: #f9f9f9; border-color: rgba(0,0,0,0.05); }
        
        .label-preview { flex: 1; }
        .label-chip-preview {
          font-size: 11px; font-weight: 600; padding: 3px 10px; border-radius: 20px;
          display: inline-block;
        }
        
        .label-row-actions { display: flex; gap: 4px; opacity: 0; transition: opacity 0.2s; }
        .label-list-item:hover .label-row-actions { opacity: 1; }
        .label-icon-btn {
          background: none; border: none; cursor: pointer; font-size: 12px;
          color: var(--color-muted); padding: 4px; border-radius: 4px;
        }
        .label-icon-btn:hover { background: #E5E3DD; color: var(--color-text); }
        .label-icon-btn.danger:hover { background: #FEE2E2; color: var(--color-danger); }
        
        .label-create-section { border-top: 1px dashed var(--color-border); padding-top: 20px; }
        .label-create-section h3 { font-size: 12px; font-weight: 600; color: var(--color-muted); margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
        
        .label-edit-form { display: flex; flex-direction: column; gap: 12px; width: 100%; padding: 8px 0; }
        .label-input { 
          width: 100%; border: 1px solid var(--color-border); border-radius: 8px; 
          padding: 8px 12px; font-size: 13px; outline: none; transition: border-color 0.15s;
          color: var(--color-text); background: var(--color-bg); font-family: var(--font-sans);
        }
        .label-input::placeholder { color: var(--color-muted); opacity: 0.7; }
        .label-input:focus { border-color: var(--color-primary); }
        
        .color-presets { display: flex; flex-wrap: wrap; gap: 6px; }
        .label-color-btn {
          width: 20px; height: 20px; border-radius: 50%; border: 2px solid transparent;
          cursor: pointer; transition: transform 0.1s; box-shadow: 0 1px 2px rgba(0,0,0,0.1);
        }
        .label-color-btn:hover { transform: scale(1.15); }
        .label-color-btn.active { border-color: var(--color-text); transform: scale(1.15); }
        
        .label-actions { display: flex; gap: 8px; margin-top: 4px; }
        .label-action-btn { 
          flex: 1; padding: 8px 12px; border-radius: 6px; font-size: 13px; font-weight: 600;
          cursor: pointer; background: #E5E3DD; border: none; color: #404040;
          font-family: var(--font-sans); transition: background 0.15s, color 0.15s;
        }
        .label-action-btn:hover { background: #D4D0C8; color: #1A1A1A; }
        .label-action-btn.primary { background: var(--color-primary); color: white; }
        .label-action-btn.primary:hover { filter: brightness(0.9); }
        .label-action-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .full-width { width: 100%; }
        .label-empty { font-size: 12px; color: var(--color-muted); font-style: italic; }

        /* Dark Mode Overrides */
        [data-theme='dark'] .label-modal-content { background: #1A1A1A; border: 1px solid var(--color-border); }
        [data-theme='dark'] .label-list-item:hover { background: #262626; }
        [data-theme='dark'] .label-icon-btn:hover { background: #333333; }
        [data-theme='dark'] .label-icon-btn.danger:hover { background: rgba(239, 68, 68, 0.2); }
        [data-theme='dark'] .label-action-btn { background: #333333; color: #E5E5E5; }
        [data-theme='dark'] .label-action-btn:hover { background: #404040; color: #FFFFFF; }
        [data-theme='dark'] .label-action-btn.primary { background: var(--color-primary); color: white; }
      `}</style>
        </div>
    )
}
