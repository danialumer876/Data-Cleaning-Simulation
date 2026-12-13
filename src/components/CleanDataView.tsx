import type { DataRow } from '../data/dataset'

interface Props {
  data: DataRow[]
  tableName: string
  onRestart: () => void
  onEditData: () => void
  onNewData: () => void
  onClose: () => void
}

const COLS: { key: keyof DataRow; label: string }[] = [
  { key: 'id', label: 'ID' },
  { key: 'name', label: 'Name' },
  { key: 'age', label: 'Age' },
  { key: 'salary', label: 'Salary' },
  { key: 'department', label: 'Dept' },
  { key: 'email', label: 'Email' },
  { key: 'join_date', label: 'Join Date' },
  { key: 'rating', label: 'Rating' },
]

function fmt(v: unknown): string {
  if (v == null) return '—'
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : v.toFixed(4)
  return String(v)
}

export default function CleanDataView({ data, tableName, onRestart, onEditData, onNewData, onClose }: Props) {
  return (
    <div className="cdv">
      <div className="cdv-header">
        <div className="cdv-badge">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </div>
        <div className="cdv-header-text">
          <h2 className="cdv-title">Pipeline Complete</h2>
          <p className="cdv-sub">{tableName} — {data.length} clean rows, all stages applied</p>
        </div>
      </div>

      <div className="cdv-actions">
        <button className="cdv-btn close" onClick={onClose}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
          Close
        </button>
        <button className="cdv-btn restart" onClick={onRestart}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M1 4v6h6" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
          Restart Pipeline
        </button>
        <button className="cdv-btn edit" onClick={onEditData}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
          Edit Data
        </button>
        <button className="cdv-btn new" onClick={onNewData}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New Table
        </button>
      </div>

      <div className="cdv-table-wrap">
        <table className="cdv-table">
          <thead>
            <tr>
              <th className="cdv-rn">#</th>
              {COLS.map(c => <th key={c.key}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {data.map((row, i) => (
              <tr key={row.id ?? i} className="cdv-row">
                <td className="cdv-rn">{i + 1}</td>
                {COLS.map(c => (
                  <td key={c.key} className="cdv-td">
                    {fmt(row[c.key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="cdv-footer">
        <span className="cdv-footer-stat">{data.length} rows</span>
        <span className="cdv-footer-stat">{COLS.length} columns</span>
        <span className="cdv-footer-stat">0 issues</span>
      </div>
    </div>
  )
}
