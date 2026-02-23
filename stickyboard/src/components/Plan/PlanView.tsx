import { useBoardStore } from '../../store/boardStore'
import { useNoteStore } from '../../store/noteStore'
import { useUIStore } from '../../store/uiStore'

export default function PlanView() {
  const { notes } = useBoardStore()
  const { selectNote } = useNoteStore()
  const { openPanel } = useUIStore()

  // Filter notes with dueDate and sort them
  const datedNotes = notes
    .filter(n => n.dueDate != null && n.dueDate !== '')
    .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())

  const todayStr = new Date().toISOString().split('T')[0]

  const overdue = datedNotes.filter(n => n.dueDate! < todayStr)
  const today = datedNotes.filter(n => n.dueDate! === todayStr)
  const upcoming = datedNotes.filter(n => n.dueDate! > todayStr)

  const handleNoteClick = (id: string) => {
    selectNote(id)
    openPanel()
  }

  const renderNoteGroup = (title: string, group: typeof notes, colorClass: string) => {
    if (group.length === 0) return null
    return (
      <div className="plan-group">
        <h3 className={`plan-group-title ${colorClass}`}>{title} <span className="plan-badge">{group.length}</span></h3>
        <div className="plan-list">
          {group.map(note => (
            <div key={note.id} className="plan-note-card" onClick={() => handleNoteClick(note.id)}>
              <div className="plan-note-date">{note.dueDate}</div>
              <div className="plan-note-title" style={{ borderLeftColor: `var(--color-${note.noteColor || 'yellow'})` }}>
                {note.title}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="plan-view dot-grid">
      <header className="board-header">
        <h1 className="board-title">Planificación</h1>
      </header>

      <div className="plan-content">
        {datedNotes.length === 0 ? (
          <div className="timeline-placeholder">
            <div className="timeline-icon">📅</div>
            <h2>Sin tareas programadas</h2>
            <p>Añade una fecha límite (Due Date) a tus notas para que aparezcan organizadas aquí de forma cronológica.</p>
          </div>
        ) : (
          <div className="plan-board">
            {renderNoteGroup('⚠️ Atrasadas', overdue, 'color-danger')}
            {renderNoteGroup('📍 Para Hoy', today, 'color-primary')}
            {renderNoteGroup('📅 Próximas', upcoming, 'color-success')}
          </div>
        )}
      </div>

      <style>{`
        .plan-view {
          display: flex; flex-direction: column;
          height: 100%; width: 100%;
          background: var(--color-bg); padding-bottom: 80px;
          overflow-y: auto;
        }
        .plan-content {
          padding: 32px 24px; max-width: 800px; margin: 0 auto; width: 100%;
          height: 100%; display: flex; flex-direction: column; gap: 32px;
        }
        
        /* Placeholder */
        .timeline-placeholder {
          text-align: center; margin: auto;
          background: #fff; padding: 48px 32px;
          border-radius: 24px; border: 1px dashed var(--color-border);
          box-shadow: var(--shadow-card); width: 100%; max-width: 400px;
        }
        .timeline-icon { font-size: 48px; margin-bottom: 16px; opacity: 0.8; }
        .timeline-placeholder h2 { font-size: 20px; font-weight: 700; color: var(--color-text); margin-bottom: 8px; }
        .timeline-placeholder p { color: var(--color-muted); font-size: 14px; }

        /* Actual content */
        .plan-board { display: flex; flex-direction: column; gap: 32px; width: 100%; }
        .plan-group { background: transparent; }
        .plan-group-title {
          font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;
          margin-bottom: 16px; display: flex; align-items: center; gap: 8px;
        }
        .plan-badge { background: #E5E3DD; color: #717171; padding: 2px 8px; border-radius: 20px; font-size: 11px; }
        .color-danger { color: var(--color-danger); }
        .color-primary { color: var(--color-primary); }
        .color-success { color: var(--color-success); }
        
        .plan-list { display: flex; flex-direction: column; gap: 12px; }
        .plan-note-card {
          display: flex; align-items: stretch; background: #fff; padding: 12px 16px;
          border-radius: 12px; border: 1px solid var(--color-border);
          box-shadow: var(--shadow-sm); cursor: pointer; transition: transform 0.15s, box-shadow 0.15s;
        }
        .plan-note-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-card); }
        .plan-note-date { font-weight: 600; font-size: 12px; color: var(--color-muted); min-width: 90px; display: flex; align-items: center; }
        .plan-note-title { 
            font-size: 14px; font-weight: 500; color: var(--color-text);
            padding-left: 12px; border-left: 3px solid transparent;
            flex: 1; display: flex; align-items: center;
        }
      `}</style>
    </div>
  )
}
