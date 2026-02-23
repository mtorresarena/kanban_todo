import { useEffect, useRef } from 'react'
import { useUndoStore } from '../../store/undoStore'

export function UndoToast() {
    const { pending, undo, dismiss } = useUndoStore()
    const barRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!pending || !barRef.current) return
        barRef.current.style.animation = 'none'
        barRef.current.offsetHeight // reflow
        barRef.current.style.animation = 'toast-progress 5s linear forwards'
    }, [pending])

    if (!pending) return null

    const label =
        pending.type === 'delete'
            ? 'Nota eliminada'
            : pending.type === 'move'
                ? 'Nota movida'
                : 'Nota archivada'

    return (
        <div className="undo-toast" role="status" aria-live="polite">
            <span className="undo-toast-label">{label}</span>
            <button className="undo-toast-btn" onClick={undo}>
                Deshacer
            </button>
            <button className="undo-toast-dismiss" onClick={dismiss} aria-label="Cerrar">
                ✕
            </button>
            <div ref={barRef} className="undo-toast-bar" />

            <style>{`
        .undo-toast {
          position: fixed;
          bottom: 24px;
          left: 50%;
          transform: translateX(-50%);
          background: #1A1A1A;
          color: #fff;
          border-radius: 10px;
          padding: 12px 16px;
          display: flex;
          align-items: center;
          gap: 12px;
          box-shadow: 0 8px 24px rgba(0,0,0,0.2);
          z-index: 9999;
          min-width: 280px;
          overflow: hidden;
          animation: fade-in 0.2s ease;
        }
        .undo-toast-label { font-size: 13px; flex: 1; }
        .undo-toast-btn {
          font-size: 13px; font-weight: 600;
          color: #7BBDF7;
          background: transparent; border: none; cursor: pointer;
          font-family: var(--font-sans);
        }
        .undo-toast-btn:hover { color: #fff; }
        .undo-toast-dismiss {
          font-size: 11px; color: #888; background: transparent;
          border: none; cursor: pointer;
        }
        .undo-toast-bar {
          position: absolute;
          bottom: 0; left: 0;
          height: 3px;
          background: var(--color-primary);
          width: 100%;
          animation: toast-progress 5s linear forwards;
        }
      `}</style>
        </div>
    )
}
