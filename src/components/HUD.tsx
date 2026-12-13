import { useState } from 'react'
import CodeSnippet from './CodeSnippet'
import { chapters } from '../data/chapters'
import type { DataRow } from '../data/dataset'
import {
  countMissing,
  findDuplicateIndices,
  findOutlierIndicesIQR,
  getTypeIssues,
} from '../data/dataset'

interface Props {
  stage: number
  playing: boolean
  progress: number
  speed: number
  data: DataRow[]
  completed: Set<number>
  onPlay: () => void
  onPause: () => void
  onSpeedChange: (s: number) => void
  onStageComplete: () => void
  strategy: string | null
  onStrategyChange: (s: string) => void
  onEditData: () => void
  onRestart: () => void
  onReviewData: () => void
}

const STAGE_CODES: Record<number, { pandas: string; sql: string }> = {
  2: {
    pandas: `# Handle missing values
df = df.fillna({
    'age': df['age'].mean(),
    'salary': df['salary'].mean(),
    'rating': df['rating'].mean(),
    'name': 'Unknown',
    'department': df['department'].mode()[0]
})`,
    sql: `-- Handle missing values
UPDATE employees SET
  age = COALESCE(age, (SELECT AVG(age) FROM employees)),
  salary = COALESCE(salary, (SELECT AVG(salary) FROM employees)),
  rating = COALESCE(rating, (SELECT AVG(rating) FROM employees)),
  name = COALESCE(name, 'Unknown'),
  department = COALESCE(department,
    (SELECT department FROM employees
     GROUP BY department ORDER BY COUNT(*) DESC LIMIT 1));`,
  },
  3: {
    pandas: `# Remove duplicates
df = df.drop_duplicates(
    subset=['name','age','department','email'],
    keep='first'
)
print(f"Removed {before - len(df)} rows")`,
    sql: `-- Remove duplicates (keep first occurrence)
DELETE FROM employees
WHERE id NOT IN (
  SELECT MIN(id) FROM employees
  GROUP BY name, age, department, email
);`,
  },
  4: {
    pandas: `# Cap outliers with IQR
for col in ['salary', 'rating']:
    Q1 = df[col].quantile(0.25)
    Q3 = df[col].quantile(0.75)
    IQR = Q3 - Q1
    df[col] = df[col].clip(
        Q1 - 1.5*IQR, Q3 + 1.5*IQR
    )`,
    sql: `-- Cap outliers with IQR method
WITH stats AS (
  SELECT
    PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY salary) AS q1,
    PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY salary) AS q3
  FROM employees
)
UPDATE employees SET
  salary = LEAST(GREATEST(salary, q1 - 1.5*(q3-q1)), q3 + 1.5*(q3-q1))
FROM stats;`,
  },
  5: {
    pandas: `# Fix type issues
df['join_date'] = pd.to_datetime(
    df['join_date'], format='mixed'
)
valid = df['email'].str.contains('@')
df.loc[~valid, 'email'] = None`,
    sql: `-- Fix type issues
UPDATE employees SET
  join_date = TRY_CAST(join_date AS DATE)
WHERE join_date IS NOT NULL;

UPDATE employees SET email = NULL
WHERE email NOT LIKE '%@%';`,
  },
  6: {
    pandas: `# Min-Max normalization
from sklearn.preprocessing import MinMaxScaler
scaler = MinMaxScaler()
df[['salary','rating']] = scaler.fit_transform(
    df[['salary','rating']]
)`,
    sql: `-- Min-Max normalization
WITH bounds AS (
  SELECT MIN(salary) AS mn, MAX(salary) AS mx
  FROM employees
)
UPDATE employees SET
  salary = (salary - mn) / NULLIF(mx - mn, 0)
FROM bounds;`,
  },
}

const STRATEGIES = [
  { key: 'Impute Mean', label: 'Impute Mean', desc: 'Fill gaps with column averages', icon: 'x̄' },
  { key: 'Impute Median', label: 'Impute Median', desc: 'Fill gaps with column medians', icon: 'x̃' },
  { key: 'Forward Fill', label: 'Forward Fill', desc: 'Copy previous row values', icon: '↓' },
  { key: 'Drop Rows', label: 'Drop Rows', desc: 'Remove rows with any missing', icon: '✗' },
]

function getStats(stage: number, data: DataRow[]): { label: string; value: string | number; bad?: boolean }[] {
  switch (stage) {
    case 1: {
      let outliers = 0
      for (const col of ['salary', 'rating'] as const) {
        try { outliers += findOutlierIndicesIQR(data, col).size } catch { /* skip */ }
      }
      return [
        { label: 'Rows', value: data.length },
        { label: 'Missing', value: countMissing(data), bad: true },
        { label: 'Duplicates', value: findDuplicateIndices(data).size, bad: true },
        { label: 'Outliers', value: outliers, bad: true },
        { label: 'Type Issues', value: getTypeIssues(data).size, bad: true },
      ]
    }
    case 2: return [
      { label: 'Missing Cells', value: countMissing(data), bad: countMissing(data) > 0 },
      { label: 'Rows', value: data.length },
    ]
    case 3: return [
      { label: 'Duplicate Rows', value: findDuplicateIndices(data).size, bad: findDuplicateIndices(data).size > 0 },
      { label: 'Total Rows', value: data.length },
    ]
    case 4: {
      let outliers = 0
      for (const col of ['salary', 'rating'] as const) {
        try { outliers += findOutlierIndicesIQR(data, col).size } catch { /* skip */ }
      }
      return [
        { label: 'Outliers', value: outliers, bad: outliers > 0 },
        { label: 'Rows', value: data.length },
      ]
    }
    case 5: return [
      { label: 'Type Issues', value: getTypeIssues(data).size, bad: getTypeIssues(data).size > 0 },
      { label: 'Rows', value: data.length },
    ]
    case 6: return [
      { label: 'Features', value: 3 },
      { label: 'Rows', value: data.length },
    ]
    case 7: return [
      { label: 'Clean Rows', value: data.length },
      { label: 'Missing', value: countMissing(data) },
      { label: 'Issues', value: 0 },
    ]
    default: return []
  }
}

export default function HUD({
  stage, playing, progress, speed, data, completed,
  onPlay, onPause, onSpeedChange, onStageComplete,
  strategy, onStrategyChange, onEditData, onRestart, onReviewData,
}: Props) {
  const [showCode, setShowCode] = useState(false)
  const [codeLang, setCodeLang] = useState<'pandas' | 'sql'>('pandas')

  const currentCode = STAGE_CODES[stage]?.[codeLang] ?? ''
  const chapter = chapters[stage - 1]
  const stats = getStats(stage, data)
  const isComplete = completed.has(stage)
  const canRun = stage === 1 || stage === 7 || stage === 3 || stage === 5
    || (stage === 2 && strategy !== null) || stage === 4 || stage === 6

  return (
    <div className="hud">
      {/* Stage info */}
      <div className="hud-info">
        <div className="hud-stage-num">Stage {stage}/7</div>
        <h2 className="hud-title">{chapter.title}</h2>
        <p className="hud-desc">{chapter.subtitle}</p>
      </div>

      {/* Stats */}
      <div className="hud-stats">
        {stats.map((s, i) => (
          <div key={i} className={`hud-stat${s.bad ? ' bad' : ''}`}>
            <span className="hud-stat-val">{s.value}</span>
            <span className="hud-stat-lbl">{s.label}</span>
          </div>
        ))}
      </div>

      {/* Strategy selector for missing values */}
      {stage === 2 && !isComplete && !playing && progress < 0.01 && (
        <div className="hud-config">
          <div className="hud-config-title">Select Strategy</div>
          <div className="hud-config-grid">
            {STRATEGIES.map(s => (
              <button
                key={s.key}
                className={`hud-strat-btn${strategy === s.key ? ' active' : ''}`}
                onClick={() => onStrategyChange(s.key)}
              >
                <span className="hud-strat-icon">{s.icon}</span>
                <span className="hud-strat-label">{s.label}</span>
                <span className="hud-strat-desc">{s.desc}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="hud-controls">
        {!isComplete ? (
          <>
            <div className="hud-ctrl-row">
              {playing ? (
                <button className="hud-btn" onClick={onPause}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg>
                  Pause
                </button>
              ) : (
                <button className="hud-btn primary" onClick={onPlay} disabled={!canRun}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                  {progress > 0.01 ? 'Resume' : 'Run Simulation'}
                </button>
              )}

              <div className="hud-speed-group">
                {[0.5, 1, 2].map(s => (
                  <button
                    key={s}
                    className={`hud-speed-btn${speed === s ? ' active' : ''}`}
                    onClick={() => onSpeedChange(s)}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>

            <div className="hud-progress-track">
              <div className="hud-progress-fill" style={{ width: `${progress * 100}%` }} />
            </div>
          </>
        ) : (
          <div className="hud-done-row">
            <span className="hud-done-badge">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M20 6L9 17l-5-5" /></svg>
              Stage Complete
            </span>
            {stage < 7 ? (
              <button className="hud-btn primary" onClick={onStageComplete}>
                Next Stage
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
              </button>
            ) : (
              <div className="hud-final-actions">
                <button className="hud-btn primary" onClick={onReviewData}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
                  Review Clean Data
                </button>
                <button className="hud-btn" onClick={onRestart}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 4v6h6" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></svg>
                  Restart Pipeline
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Code panel */}
      {/* Edit data button */}
      <button className="hud-edit-btn" onClick={onEditData}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
        Edit Data
      </button>

      {STAGE_CODES[stage] && (
        <>
          <button className="hud-code-toggle-btn" onClick={() => {
            setShowCode(true)
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>
            View Code
          </button>

          {showCode && (
            <div className="hud-code-overlay" onClick={e => { if (e.target === e.currentTarget) setShowCode(false) }}>
              <div className="hud-code-modal">
                <div className="hud-code-modal-header">
                  <span className="hud-code-modal-title">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>
                    Stage {stage} — {chapters[stage - 1]?.title}
                  </span>
                  <button className="hud-code-modal-close" onClick={() => setShowCode(false)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
                  </button>
                </div>
                <div className="hud-code-tabs">
                  <button className={`hud-code-tab${codeLang === 'pandas' ? ' active' : ''}`} onClick={() => setCodeLang('pandas')}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>
                    pandas
                  </button>
                  <button className={`hud-code-tab${codeLang === 'sql' ? ' active' : ''}`} onClick={() => setCodeLang('sql')}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 7c0 1.1 3.6 2 8 2s8-.9 8-2M4 7v5c0 1.1 3.6 2 8 2s8-.9 8-2V7M4 7c0-1.1 3.6-2 8-2s8 .9 8 2" /></svg>
                    SQL
                  </button>
                </div>
                <div className="hud-code-modal-body">
                  <CodeSnippet code={currentCode} language={codeLang === 'pandas' ? 'python' : 'sql'} />
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
