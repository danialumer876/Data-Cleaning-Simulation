import { chapters } from '../data/chapters'

interface Props {
  currentStage: number
  completedStages: Set<number>
  onStageSelect: (id: number) => void
  darkMode: boolean
  onToggleDark: () => void
  editMode?: boolean
}

const STAGE_ICONS = ['🔍', '🩹', '♊', '📊', '🔧', '⚖️', '✅']

export default function Sidebar({
  currentStage,
  completedStages,
  onStageSelect,
  darkMode,
  onToggleDark,
  editMode,
}: Props) {
  const completedCount = completedStages.size
  const progress = (completedCount / chapters.length) * 100
  const isAccessible = (id: number) => id === 1 || completedStages.has(id - 1)

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="var(--accent)" strokeWidth="2" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="var(--accent-red)" strokeWidth="2" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="var(--accent-blue)" strokeWidth="2" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" stroke="var(--accent)" strokeWidth="2" />
            <path d="M6.5 6.5h0M17.5 6.5h0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <div className="sidebar-brand">
            <span className="brand-name">Data Cleaning Clinic</span>
            <span className="brand-sub">3D Simulation</span>
          </div>
        </div>
        <button
          className="sidebar-theme-btn"
          onClick={onToggleDark}
          title={darkMode ? 'Light mode' : 'Dark mode'}
        >
          {darkMode ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="5" />
              <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
        </button>
      </div>

      <nav className={`sidebar-chapters${editMode ? ' dimmed' : ''}`}>
        <div className="sidebar-section-label">Simulation Stages</div>
        {chapters.map((ch, i) => {
          const accessible = isAccessible(ch.id)
          const completed = completedStages.has(ch.id)
          const active = ch.id === currentStage

          return (
            <button
              key={ch.id}
              className={`sidebar-chapter ${active ? 'active' : ''} ${completed ? 'completed' : ''} ${!accessible ? 'locked' : ''}`}
              onClick={() => accessible && onStageSelect(ch.id)}
              disabled={!accessible}
            >
              <span className="ch-indicator">
                {completed ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                ) : !accessible ? (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                ) : (
                  <span className="ch-icon">{STAGE_ICONS[i]}</span>
                )}
              </span>
              <span className="ch-info">
                <span className="ch-title">{ch.title}</span>
                <span className="ch-duration">{ch.duration}</span>
              </span>
            </button>
          )
        })}
      </nav>

      <div className="sidebar-progress">
        <div className="progress-label">
          <span>{completedCount} of {chapters.length} complete</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </aside>
  )
}
