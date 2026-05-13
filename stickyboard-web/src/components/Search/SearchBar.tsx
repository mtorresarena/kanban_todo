import { useState, useCallback, useRef, useEffect } from 'react'
import { useBoardStore } from '../../store/boardStore'
import { useUIStore } from '../../store/uiStore'
import { db } from '../../db/dal'

interface SearchResult {
    id: string
    title: string
    columnName: string
    matchedField: 'title' | 'description'
}

export default function SearchBar() {
    const [results, setResults] = useState<SearchResult[]>([])
    const [isSearching, setIsSearching] = useState(false)
    const { searchQuery, setSearchQuery, isSearchOpen, closeSearch } = useUIStore()
    const { activeBoardId, columns, notes } = useBoardStore()
    const inputRef = useRef<HTMLInputElement>(null)
    const debounceRef = useRef<ReturnType<typeof setTimeout>>()

    useEffect(() => {
        if (isSearchOpen) inputRef.current?.focus()
    }, [isSearchOpen])

    const handleChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const q = e.target.value
            setSearchQuery(q)

            clearTimeout(debounceRef.current)
            if (!q.trim() || !activeBoardId) {
                setResults([])
                return
            }

            setIsSearching(true)
            debounceRef.current = setTimeout(async () => {
                const found = await db.notes.search(activeBoardId, q)
                const colMap = columns.reduce<Record<string, string>>(
                    (acc, c) => { acc[c.id] = c.name; return acc },
                    {}
                )
                setResults(
                    found.map((n) => ({
                        id: n.id,
                        title: n.title,
                        columnName: colMap[n.columnId] ?? '—',
                        matchedField:
                            n.title.toLowerCase().includes(q.toLowerCase()) ? 'title' : 'description'
                    }))
                )
                setIsSearching(false)
            }, 300)
        },
        [activeBoardId, columns, setSearchQuery]
    )

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Escape') closeSearch()
        },
        [closeSearch]
    )

    if (!isSearchOpen) return null

    return (
        <div className="search-overlay" onClick={closeSearch}>
            <div className="search-container" onClick={(e) => e.stopPropagation()}>
                <div className="search-input-row">
                    <span className="search-icon">🔍</span>
                    <input
                        ref={inputRef}
                        className="search-input"
                        placeholder="Buscar notas… (label:nombre para filtrar)"
                        value={searchQuery}
                        onChange={handleChange}
                        onKeyDown={handleKeyDown}
                    />
                    {searchQuery && (
                        <button className="search-clear" onClick={() => { setSearchQuery(''); setResults([]) }}>
                            ✕
                        </button>
                    )}
                </div>

                {isSearching && <p className="search-status">Buscando…</p>}

                {!isSearching && searchQuery && results.length === 0 && (
                    <p className="search-status">Sin resultados para «{searchQuery}»</p>
                )}

                {results.length > 0 && (
                    <ul className="search-results">
                        {results.map((r) => (
                            <li key={r.id} className="search-result-item">
                                <span className="search-result-title">
                                    {highlightMatch(r.title, searchQuery)}
                                </span>
                                <span className="search-result-col">{r.columnName}</span>
                            </li>
                        ))}
                    </ul>
                )}

                <p className="search-hint">Esc para cerrar</p>
            </div>

            <style>{`
        .search-overlay {
          position: fixed; inset: 0;
          background: rgba(0,0,0,0.3);
          backdrop-filter: blur(4px);
          z-index: 1000;
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding-top: 80px;
          animation: fade-in 0.15s ease;
        }
        .search-container {
          width: 560px;
          background: #fff;
          border-radius: 16px;
          box-shadow: 0 24px 48px rgba(0,0,0,0.2);
          overflow: hidden;
          padding-bottom: 8px;
        }
        .search-input-row {
          display: flex; align-items: center;
          padding: 16px 16px 8px;
          gap: 10px;
          border-bottom: 1px solid var(--color-border);
        }
        .search-icon { font-size: 16px; }
        .search-input {
          flex: 1; border: none; outline: none;
          font-size: 15px; font-family: var(--font-sans);
          color: var(--color-text);
        }
        .search-clear {
          background: none; border: none; cursor: pointer;
          color: var(--color-muted); font-size: 12px;
          padding: 4px 6px; border-radius: 4px;
        }
        .search-clear:hover { background: #f0f0f0; }
        .search-results { list-style: none; max-height: 320px; overflow-y: auto; }
        .search-result-item {
          display: flex; align-items: center; justify-content: space-between;
          padding: 10px 16px; cursor: pointer; gap: 12px;
          transition: background 0.1s;
        }
        .search-result-item:hover { background: #f7f6f3; }
        .search-result-title { font-size: 13px; color: var(--color-text); flex: 1; }
        .search-result-col {
          font-size: 11px; color: var(--color-muted);
          background: #EEE; padding: 2px 8px; border-radius: 20px;
        }
        .search-result-highlight { background: #FFF9C4; border-radius: 2px; padding: 0 1px; }
        .search-status { padding: 12px 16px; font-size: 13px; color: var(--color-muted); }
        .search-hint {
          font-size: 10px; color: var(--color-muted);
          text-align: center; padding: 6px 0 2px;
        }
      `}</style>
        </div>
    )
}

function highlightMatch(text: string, query: string): React.ReactNode {
    if (!query) return text
    const idx = text.toLowerCase().indexOf(query.toLowerCase())
    if (idx === -1) return text
    return (
        <>
            {text.slice(0, idx)}
            <mark className="search-result-highlight">{text.slice(idx, idx + query.length)}</mark>
            {text.slice(idx + query.length)}
        </>
    )
}
