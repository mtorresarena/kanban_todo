import { useState, useEffect, useRef } from 'react'
import { useInboxStore } from '../../store/inboxStore'
import { useUIStore } from '../../store/uiStore'
import { useBoardStore } from '../../store/boardStore'
import { NOTE_COLORS, NoteColor } from '../../types/domain'

export default function InboxPanel() {
    const { isInboxOpen, closeInbox } = useUIStore()
    const { items, isLoading, loadInbox, createItem, moveToBoard } = useInboxStore()
    const { boards, columns } = useBoardStore()
    
    const [inputValue, setInputValue] = useState('')
    const [selectedItemForMove, setSelectedItemForMove] = useState<string | null>(null)
    const [selectedBoardId, setSelectedBoardId] = useState<string>('')
    const inputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        if (isInboxOpen) {
            loadInbox()
            setTimeout(() => inputRef.current?.focus(), 100)
        } else {
            setSelectedItemForMove(null)
            setInputValue('')
        }
    }, [isInboxOpen, loadInbox])

    const handleCreate = async () => {
        if (!inputValue.trim()) return
        await createItem(inputValue.trim())
        setInputValue('')
        inputRef.current?.focus()
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault()
            handleCreate()
        }
    }

    const handleMove = async (columnId: string) => {
        if (!selectedItemForMove || !selectedBoardId) return
        await moveToBoard(selectedItemForMove, selectedBoardId, columnId)
        setSelectedItemForMove(null)
    }

    if (!isInboxOpen) return null

    // Helper: get columns for the selected board
    // Since columns in useBoardStore are only for the *active* board, 
    // we need to make sure we fetch all boards' columns or handle it.
    // Wait, useBoardStore currently only holds columns for `activeBoardId`.
    // We should either fetch the columns for the selected board here, or just allow moving to the active board for now to keep it simple and robust.
    // Let's default to moving to the activeBoardId.
    
    return (
        <>
            <div className="inbox-backdrop" onClick={closeInbox} />
            <aside className="inbox-panel">
                <div className="inbox-header">
                    <h2>📥 Bandeja de Entrada</h2>
                    <span className="inbox-badge">{items.length}</span>
                    <button className="inbox-close" onClick={closeInbox}>✕</button>
                </div>

                <div className="inbox-input-area">
                    <input
                        ref={inputRef}
                        type="text"
                        placeholder="Captura rápida... (Enter para guardar)"
                        className="inbox-input"
                        value={inputValue}
                        onChange={e => setInputValue(e.target.value)}
                        onKeyDown={handleKeyDown}
                        maxLength={120}
                    />
                </div>

                <div className="inbox-list">
                    {isLoading ? (
                        <p className="inbox-empty">Cargando...</p>
                    ) : items.length === 0 ? (
                        <div className="inbox-empty-state">
                            <span className="inbox-empty-icon">✨</span>
                            <p>Bandeja vacía</p>
                            <span className="inbox-empty-hint">Todo está organizado.</span>
                        </div>
                    ) : (
                        items.map(item => (
                            <div key={item.id} className="inbox-item" style={{ borderLeftColor: NOTE_COLORS[item.noteColor as NoteColor] || NOTE_COLORS.yellow }}>
                                <div className="inbox-item-content">
                                    <p className="inbox-item-title">{item.title}</p>
                                    <span className="inbox-item-date">
                                        {new Date(item.createdAt).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                                
                                {selectedItemForMove === item.id ? (
                                    <div className="inbox-move-actions">
                                        {/* For simplicity, we move to the active board's columns */}
                                        <p className="inbox-move-hint">Mover a {boards.find(b => b.id === useBoardStore.getState().activeBoardId)?.name}:</p>
                                        <div className="inbox-move-columns">
                                            {columns.map(col => (
                                                <button 
                                                    key={col.id} 
                                                    className="inbox-btn-column"
                                                    onClick={() => handleMove(col.id)}
                                                >
                                                    {col.name}
                                                </button>
                                            ))}
                                        </div>
                                        <button className="inbox-btn-cancel" onClick={() => setSelectedItemForMove(null)}>Cancelar</button>
                                    </div>
                                ) : (
                                    <button 
                                        className="inbox-btn-move"
                                        onClick={() => {
                                            setSelectedItemForMove(item.id)
                                            setSelectedBoardId(useBoardStore.getState().activeBoardId || boards[0]?.id)
                                        }}
                                        title="Clasificar"
                                    >
                                        →
                                    </button>
                                )}
                            </div>
                        ))
                    )}
                </div>
            </aside>

            <style>{`
                .inbox-backdrop {
                    position: fixed; inset: 0;
                    z-index: 150;
                    background: rgba(0,0,0,0.2);
                    backdrop-filter: blur(2px);
                    animation: fade-in 0.2s ease;
                }
                .inbox-panel {
                    position: fixed; top: 0; left: 0; bottom: 0;
                    width: 320px;
                    background: var(--color-bg);
                    box-shadow: 4px 0 24px rgba(0,0,0,0.1);
                    z-index: 151;
                    display: flex; flex-direction: column;
                    animation: slide-in-left 0.25s ease;
                }
                .inbox-header {
                    display: flex; align-items: center; gap: 8px;
                    padding: 16px 20px;
                    border-bottom: 1px solid var(--color-border);
                    background: var(--color-sidebar-bg);
                }
                .inbox-header h2 { font-size: 16px; margin: 0; flex: 1; font-weight: 700; color: var(--color-text); }
                .inbox-badge {
                    background: var(--color-primary); color: white;
                    font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 20px;
                }
                .inbox-close {
                    background: none; border: none; cursor: pointer;
                    font-size: 14px; color: var(--color-muted); padding: 4px 8px; border-radius: 6px;
                }
                .inbox-close:hover { background: rgba(0,0,0,0.06); color: var(--color-text); }
                
                .inbox-input-area {
                    padding: 16px;
                    border-bottom: 1px solid var(--color-border);
                    background: var(--color-bg);
                }
                .inbox-input {
                    width: 100%;
                    padding: 12px 14px;
                    border-radius: 8px;
                    border: 2px solid var(--color-border);
                    background: var(--color-column-bg);
                    font-family: var(--font-sans);
                    font-size: 14px;
                    color: var(--color-text);
                    outline: none;
                    transition: all 0.2s;
                }
                .inbox-input:focus {
                    border-color: var(--color-primary);
                    box-shadow: 0 0 0 3px rgba(74, 144, 217, 0.1);
                    background: var(--color-bg);
                }
                
                .inbox-list {
                    flex: 1; overflow-y: auto;
                    padding: 16px;
                    display: flex; flex-direction: column; gap: 10px;
                }
                .inbox-empty { text-align: center; color: var(--color-muted); font-size: 13px; margin-top: 32px; }
                .inbox-empty-state {
                    display: flex; flex-direction: column; align-items: center; justify-content: center;
                    padding: 40px 0; color: var(--color-muted); text-align: center;
                }
                .inbox-empty-icon { font-size: 32px; margin-bottom: 12px; opacity: 0.6; }
                .inbox-empty-state p { font-weight: 600; font-size: 14px; color: var(--color-text); margin-bottom: 4px; }
                .inbox-empty-hint { font-size: 12px; }
                
                .inbox-item {
                    background: var(--color-column-bg);
                    border: 1px solid var(--color-border);
                    border-left-width: 4px;
                    border-radius: 8px;
                    padding: 12px;
                    display: flex; flex-direction: column; gap: 8px;
                    box-shadow: 0 1px 2px rgba(0,0,0,0.04);
                    transition: transform 0.15s, box-shadow 0.15s;
                }
                .inbox-item:hover { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
                .inbox-item-content { display: flex; flex-direction: column; gap: 4px; }
                .inbox-item-title { font-size: 14px; font-weight: 500; color: var(--color-text); line-height: 1.4; }
                .inbox-item-date { font-size: 11px; color: var(--color-muted); }
                
                .inbox-btn-move {
                    align-self: flex-end;
                    background: rgba(74, 144, 217, 0.1); color: var(--color-primary);
                    border: none; border-radius: 6px; padding: 4px 12px;
                    font-size: 14px; font-weight: bold; cursor: pointer; transition: background 0.15s;
                }
                .inbox-btn-move:hover { background: rgba(74, 144, 217, 0.2); }
                
                .inbox-move-actions {
                    display: flex; flex-direction: column; gap: 8px;
                    background: var(--color-sidebar-bg); padding: 10px; border-radius: 6px;
                    margin-top: 4px;
                }
                .inbox-move-hint { font-size: 11px; font-weight: 600; color: var(--color-muted); text-transform: uppercase; }
                .inbox-move-columns { display: flex; flex-direction: column; gap: 4px; }
                .inbox-btn-column {
                    background: var(--color-bg); border: 1px solid var(--color-border);
                    padding: 6px 10px; border-radius: 4px; font-size: 12px;
                    cursor: pointer; text-align: left; transition: all 0.15s;
                }
                .inbox-btn-column:hover { border-color: var(--color-primary); color: var(--color-primary); }
                .inbox-btn-cancel {
                    background: none; border: none; font-size: 11px; color: var(--color-muted);
                    cursor: pointer; padding: 4px; margin-top: 4px;
                }
                .inbox-btn-cancel:hover { color: var(--color-text); text-decoration: underline; }
                
                [data-theme='dark'] .inbox-item { background: #1E1E1E; }
                [data-theme='dark'] .inbox-btn-column { background: #2A2A2A; border-color: #444; color: #E0E0E0; }
                [data-theme='dark'] .inbox-move-actions { background: #1A1A1A; }
            `}</style>
        </>
    )
}
