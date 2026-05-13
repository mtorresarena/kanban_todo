import { useUIStore } from '../../store/uiStore'
import { db } from '../../db/dal'

export default function SettingsView() {
  const { theme, toggleTheme } = useUIStore()

  const handleExportDatabase = async () => {
    try {
      const data = await db.export()
      // data is expected to be Uint8Array
      const blob = new Blob([data], { type: 'application/x-sqlite3' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `stickyboard_backup_${new Date().toISOString().split('T')[0]}.sqlite`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (e) {
      console.error("Error exporting database:", e)
      alert("Error al exportar la base de datos.")
    }
  }

  return (
    <div className="settings-view dot-grid">
      <header className="board-header">
        <div className="board-header-left">
          <h1 className="board-title">Configuración</h1>
        </div>
      </header>

      <div className="settings-content">
        <div className="settings-section">
          <h2 className="settings-section-title">General</h2>

          <div className="settings-row">
            <div className="settings-row-text">
              <span className="settings-label">Atajo de Captura Rápida</span>
              <span className="settings-desc">Ctrl+Shift+N (Global)</span>
            </div>
            <button className="settings-btn" disabled>Cambiar</button>
          </div>

          <div className="settings-row">
            <div className="settings-row-text">
              <span className="settings-label">Tema de la Interfaz</span>
              <span className="settings-desc">
                {theme === 'light' ? 'Modo Claro' : 'Modo Oscuro'}
              </span>
            </div>
            <button
              className="settings-btn settings-btn--active"
              onClick={toggleTheme}
            >
              {theme === 'light' ? '🌙 Cambiar a Oscuro' : '☀️ Cambiar a Claro'}
            </button>
          </div>
        </div>

        <div className="settings-section">
          <h2 className="settings-section-title">Datos Locales (SQLite)</h2>

          <div className="settings-row">
            <div className="settings-row-text">
              <span className="settings-label">Modo WAL</span>
              <span className="settings-desc">Activado para alto rendimiento</span>
            </div>
            <span className="settings-badge">Activo</span>
          </div>

          <div className="settings-row">
            <div className="settings-row-text">
              <span className="settings-label">Directorio de datos</span>
              <span className="settings-desc">Origin Private File System (Navegador)</span>
            </div>
          </div>

          <div className="settings-row">
            <div className="settings-row-text">
              <span className="settings-label">Copia de Seguridad</span>
              <span className="settings-desc">Exporta un volcado completo .sqlite</span>
            </div>
            <button
              className="settings-btn settings-btn--active"
              onClick={handleExportDatabase}
              title="Guardar archivo .sqlite en tu PC"
            >
              📥 Exportar
            </button>
          </div>
        </div>

        <div className="settings-footer">
          <p>StickyBoard v1.0.0 — MVP Core</p>
        </div>
      </div>

      <style>{`
        .settings-view {
          display: flex; flex-direction: column;
          height: 100%; width: 100%;
          background: var(--color-bg);
          overflow-y: auto;
        }
        .settings-content {
          padding: 24px;
          max-width: 600px; margin: 0 auto; width: 100%;
          display: flex; flex-direction: column; gap: 32px;
        }
        .settings-section-title {
          font-size: 13px; font-weight: 700; color: var(--color-muted);
          text-transform: uppercase; letter-spacing: 0.5px;
          margin-bottom: 12px; padding-left: 4px;
        }
        .settings-row {
          background: var(--color-column-bg); padding: 16px;
          border-radius: 12px; border: 1px solid var(--color-border);
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 8px; box-shadow: var(--shadow-card);
        }
        .settings-row-text {
          display: flex; flex-direction: column; gap: 4px;
        }
        .settings-label { font-size: 14px; font-weight: 600; color: var(--color-text); }
        .settings-desc { font-size: 12px; color: var(--color-muted); }
        .settings-btn {
          padding: 6px 12px; border-radius: 6px;
          border: 1px solid var(--color-border); background: var(--color-bg);
          font-size: 12px; font-weight: 500; cursor: not-allowed;
          color: var(--color-muted); transition: all 0.2s;
        }
        .settings-btn--active {
            cursor: pointer;
            color: var(--color-text);
        }
        .settings-btn--active:hover {
            background: var(--color-primary);
            color: #fff;
            border-color: var(--color-primary);
        }
        .settings-badge {
          background: var(--color-success); color: #fff;
          font-size: 10px; font-weight: 700; padding: 2px 8px;
          border-radius: 20px; text-transform: uppercase;
        }
        .settings-footer {
          text-align: center; margin-top: 32px;
          font-size: 12px; color: var(--color-muted);
        }
      `}</style>
    </div>
  )
}
