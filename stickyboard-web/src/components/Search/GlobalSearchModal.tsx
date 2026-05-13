import { useState, useEffect, useRef, useCallback } from 'react'
import { useUIStore } from '../../store/uiStore'
import { useBoardStore } from '../../store/boardStore'
import { useNoteStore } from '../../store/noteStore'
import { Note, NOTE_COLORS } from '../../types/domain'
import { db } from '../../db/dal'

export default function GlobalSearchModal() {
    const { isGlobalSearchOpen, closeGlobalSearch } = useUIStore()
    const { setActiveBoard, refresh } = useBoardStore()
    const { selectNote } = useNoteStore()

    const [query, setQuery] = useState('')
    const [results, setResults] = useState<Note[]>([])
    const [selectedIndex, setSelectedIndex] = useState(0)
    const [isLoading, setIsLoading] = useState(false)
    const inputRef = useRef<HTMLInputElement>(null)

    // Reset when opened
    useEffect(() => {
        if (isGlobalSearchOpen) {
            setQuery('')
            setResults([])
            setSelectedIndex(0)
            setTimeout(() => inputRef.current?.focus(), 50)
        }
    }, [isGlobalSearchOpen])

    // Search effect
    useEffect(() => {
        if (!query.trim()) {
            setResults([])
            return
        }

        setIsLoading(true)
        const t = setTimeout(async () => {
            try {
                const searchResults = await db.notes.searchAll(query.trim())
                setResults(searchResults)
                setSelectedIndex(0)
            } finally {
                setIsLoading(false)
            }
        }, 300) // Debounce

        return () => clearTimeout(t)
    }, [query])

    const handleSelect = useCallback(async (note: Note) => {
        closeGlobalSearch()
        // Switch to the correct board if we are not there
        const { activeBoardId } = useBoardStore.getState()
        if (note.boardId !== activeBoardId) {
            await setActiveBoard(note.boardId)
        }
        // Force a refresh of the notes just in case
        await refresh()

        // Let the board render, then select the note to open the DetailPanel
        setTimeout(() => {
            selectNote(note.id)
            useUIStore.getState().openPanel()
        }, 100)
    }, [closeGlobalSearch, setActiveBoard, selectNote, refresh])

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault()
                closeGlobalSearch()
            } else if (e.key === 'ArrowDown') {
                e.preventDefault()
                setSelectedIndex(prev => (prev + 1) % Math.max(1, results.length))
            } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setSelectedIndex(prev => (prev - 1 + results.length) % Math.max(1, results.length))
            } else if (e.key === 'Enter') {
                e.preventDefault()
                if (results[selectedIndex]) {
                    handleSelect(results[selectedIndex])
                }
            }
        },
        [results, selectedIndex, handleSelect, closeGlobalSearch]
    )

    if (!isGlobalSearchOpen) return null

    return (
        <div className="global-search-backdrop" onClick={closeGlobalSearch}>
            <div
                className="global-search-modal"
                onClick={e => e.stopPropagation()}
                onKeyDown={handleKeyDown}
            >
                <div className="global-search-header">
                    <span className="global-search-icon">🔍</span>
                    <input
                        ref={inputRef}
                        type="text"
                        className="global-search-input"
                        placeholder="Buscar tareas en todos los tableros... (Ctrl+K)"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                    />
                    <kbd className="global-search-esc">ESC</kbd>
                </div>

                {(query.trim() !== '' || isLoading) && (
                    <div className="global-search-results">
                        {isLoading && results.length === 0 ? (
                            <div className="global-search-empty">Buscando...</div>
                        ) : results.length > 0 ? (
                            results.map((note, index) => (
                                <div
                                    key={note.id}
                                    className={`global-search-item ${index === selectedIndex ? 'global-search-item--selected' : ''}`}
                                    onMouseEnter={() => setSelectedIndex(index)}
                                    onClick={() => handleSelect(note)}
                                >
                                    <div
                                        className="global-search-item-color"
                                        style={{ background: NOTE_COLORS[note.noteColor] }}
                                    />
                                    <div className="global-search-item-content">
                                        <div className="global-search-item-title">{note.title}</div>
                                        {note.description && (
                                            <div className="global-search-item-desc">
                                                {note.description.length > 70
                                                    ? note.description.substring(0, 70) + '...'
                                                    : note.description}
                                            </div>
                                        )}
                                    </div>
                                    <div className="global-search-item-meta">
                                        ↵
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="global-search-empty">No se encontraron resultados para "{query}"</div>
                        )}
                    </div>
                )}

                <div className="global-search-footer">
                    <span><kbd>↑</kbd> <kbd>↓</kbd> Navegar</span>
                    <span><kbd>↵</kbd> Abrir nota</span>
                </div>
            </div>

            <style>{`
                .global-search-backdrop {
                    position: fixed; inset: 0;
                    background: rgba(0, 0, 0, 0.4);
                    backdrop-filter: blur(2px);
                    z-index: 1000;
                    display: flex;
                    justify-content: center;
                    align-items: flex-start;
                    padding-top: 12vh;
                    animation: fade-in 0.15s ease-out;
                }
                .global-search-modal {
                    background: #fff;
                    width: 90%;
                    max-width: 600px;
                    border-radius: 12px;
                    box-shadow: 0 16px 32px rgba(0,0,0,0.2), 0 0 0 1px rgba(0,0,0,0.05);
                    overflow: hidden;
                    display: flex;
                    flex-direction: column;
                }
                .global-search-header {
                    display: flex;
                    align-items: center;
                    padding: 16px;
                    border-bottom: 1px solid var(--color-border);
                }
                .global-search-icon {
                    font-size: 20px;
                    margin-right: 12px;
                    opacity: 0.5;
                }
                .global-search-input {
                    flex: 1;
                    border: none;
                    outline: none;
                    background: transparent;
                    font-size: 18px;
                    font-family: var(--font-sans);
                    color: var(--color-text);
                }
                .global-search-input::placeholder {
                    color: #A0A0A0;
                }
                .global-search-esc {
                    font-size: 10px;
                    font-family: monospace;
                    background: #F0F0F0;
                    padding: 4px 8px;
                    border-radius: 4px;
                    color: #666;
                    font-weight: bold;
                }
                .global-search-results {
                    max-height: 400px;
                    overflow-y: auto;
                    padding: 8px;
                }
                .global-search-empty {
                    padding: 24px;
                    text-align: center;
                    color: var(--color-muted);
                    font-size: 14px;
                }
                .global-search-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 12px;
                    border-radius: 8px;
                    cursor: pointer;
                }
                .global-search-item--selected {
                    background: var(--color-primary);
                }
                .global-search-item--selected .global-search-item-title,
                .global-search-item--selected .global-search-item-desc,
                .global-search-item--selected .global-search-item-meta {
                    color: #fff;
                }
                .global-search-item-color {
                    width: 12px;
                    height: 12px;
                    border-radius: 50%;
                    flex-shrink: 0;
                    border: 1px solid rgba(0,0,0,0.1);
                }
                .global-search-item-content {
                    flex: 1;
                    min-width: 0;
                }
                .global-search-item-title {
                    font-weight: 600;
                    font-size: 14px;
                    color: var(--color-text);
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .global-search-item-desc {
                    font-size: 12px;
                    color: var(--color-muted);
                    margin-top: 4px;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .global-search-item-meta {
                    opacity: 0.5;
                    font-size: 18px;
                }
                .global-search-footer {
                    padding: 8px 16px;
                    background: #FAFAFA;
                    border-top: 1px solid var(--color-border);
                    display: flex;
                    gap: 16px;
                    font-size: 11px;
                    color: var(--color-muted);
                }
                .global-search-footer kbd {
                    font-family: monospace;
                    background: #E5E3DD;
                    padding: 2px 6px;
                    border-radius: 3px;
                    margin-right: 4px;
                    font-weight: bold;
                }
                @keyframes fade-in {
                    from { opacity: 0; transform: translateY(-10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}</style>
        </div>
    )
}
