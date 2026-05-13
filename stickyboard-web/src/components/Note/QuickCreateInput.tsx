import { useState, useCallback, useRef, useEffect } from 'react'
import { useBoardStore } from '../../store/boardStore'
import { db } from '../../db/dal'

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
                await db.notes.create({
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
          padding: 10px 12px;
          border-radius: var(--radius-btn);
          border: 2px solid var(--color-primary);
          background: var(--color-bg);
          font-family: var(--font-sans);
          font-size: 14px;
          font-weight: 500;
          color: var(--color-text);
          outline: none;
          box-shadow: 0 0 0 4px rgba(74,144,217,0.1);
          width: 100%;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .quick-create-input::placeholder {
          color: var(--color-placeholder);
        }
        .quick-create-hint {
          font-size: 11px;
          font-weight: 500;
          color: var(--color-muted);
          text-align: center;
          margin-top: 2px;
        }
      `}</style>
        </div>
    )
}
