export default function HomeView() {
    return (
        <div className="home-view dot-grid">
            <header className="board-header">
                <h1 className="board-title">Inicio</h1>
            </header>

            <div className="home-content">
                <div className="welcome-section">
                    <h2>Hola 👋</h2>
                    <p>Este es tu resumen diario. Aquí verás métricas y notas destacadas.</p>
                </div>

                <div className="stats-grid">
                    <div className="stat-card">
                        <h3>Notas Activas</h3>
                        <span className="stat-value">--</span>
                    </div>
                    <div className="stat-card">
                        <h3>Vencen Hoy</h3>
                        <span className="stat-value overdue">0</span>
                    </div>
                    <div className="stat-card">
                        <h3>Completadas esta semana</h3>
                        <span className="stat-value success">--</span>
                    </div>
                </div>

                <div className="empty-state-home">
                    <p>Selecciona la pestaña <strong>Board</strong> en la barra inferior para ir a tus tableros.</p>
                </div>
            </div>

            <style>{`
        .home-view {
          display: flex; flex-direction: column;
          height: 100%; width: 100%;
          background: var(--color-bg); padding-bottom: 80px;
          overflow-y: auto;
        }
        .home-content {
          padding: 32px 24px; max-width: 800px; margin: 0 auto; width: 100%;
          display: flex; flex-direction: column; gap: 32px;
        }
        .welcome-section h2 { font-size: 24px; margin-bottom: 8px; color: var(--color-text); }
        .welcome-section p { color: var(--color-muted); font-size: 14px; }
        .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
        .stat-card {
          background: #fff; padding: 20px; border-radius: 16px;
          border: 1px solid var(--color-border); box-shadow: var(--shadow-card);
          display: flex; flex-direction: column; gap: 12px;
        }
        .stat-card h3 { font-size: 12px; font-weight: 600; text-transform: uppercase; color: var(--color-muted); letter-spacing: 0.5px; }
        .stat-value { font-size: 32px; font-weight: 700; color: var(--color-text); }
        .stat-value.overdue { color: var(--color-danger); }
        .stat-value.success { color: var(--color-success); }
        .empty-state-home {
          margin-top: 48px; text-align: center; color: var(--color-muted);
          padding: 40px; border: 1px dashed var(--color-border); border-radius: 12px;
        }
      `}</style>
        </div>
    )
}
