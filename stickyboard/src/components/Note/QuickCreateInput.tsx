import { useState, useCallback, useRef, useEffect } from 'react'
import { useBoardStore } from '../../store/boardStore'

interface Props {
    columnId: string
    onDone: () => void
}

export default function QuickCreateInput({ columnId, onDone }: Props) {
    const [title, setTitle] = useState('')
    const { activeBoardId } = useBoardStore()
    const inputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        inputRef.current?.focus()
    }, [])

    const handleKeyDown = useCallback(
        async (e: React.KeyboardEvent) => {
            if (e.key === 'Enter' && title.trim() && activeBoardId) {
                e.preventDefault()
                await window.api.notes.create({
                    boardId: activeBoardId,
                    columnId,
                    title: title.trim()
                })
                await useBoardStore.getState().refresh()
                setTitle('')
                inputRef.current?.focus()
            }
            if (e.key === 'Escape') {
                onDone()
            }
        },
        [title, columnId, activeBoardId, onDone]
    )

    return (
        <div className="quick-create">
            <input
                ref={inputRef}
                className="quick-create-input"
                placeholder="Título de la nota…"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={handleKeyDown}
                maxLength={120}
            />
            <p className="quick-create-hint">Enter para guardar · Esc para cancelar</p>
            <style>{`
        .quick-create {
          margin: 4px 10px 10px;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .quick-create-input {
          padding: 8px 10px;
          border-radius: var(--radius-btn);
          border: 1.5px solid var(--color-primary);
          background: #fff;
          font-family: var(--font-sans);
          font-size: 13px;
          color: var(--color-text);
          outline: none;
          box-shadow: 0 0 0 3px rgba(74,144,217,0.15);
          width: 100%;
        }
        .quick-create-hint {
          font-size: 10px;
          color: var(--color-muted);
          text-align: center;
        }
      `}</style>
        </div>
    )
}
