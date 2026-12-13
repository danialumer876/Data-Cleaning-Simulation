import { useState, useRef, useEffect, useCallback } from 'react'
import type { DataRow } from '../data/dataset'
import { COLUMNS, COLUMN_LABELS } from '../data/dataset'

const EDIT_COLS = COLUMNS.filter(c => c !== 'id')

interface Props {
  data: DataRow[]
  onChange: (data: DataRow[]) => void
  onClose?: () => void
}

function cellFlag(val: unknown, col: string): string {
  if (val === null || val === undefined) return 'cell-null'
  if (col === 'email' && typeof val === 'string' && !val.includes('@')) return 'cell-warn'
  if (col === 'join_date' && typeof val === 'string' && !/^\d{4}-\d{2}-\d{2}$/.test(val)) return 'cell-warn'
  if (col === 'rating' && typeof val === 'number' && val < 0) return 'cell-warn'
  if (col === 'salary' && typeof val === 'number' && val > 200000) return 'cell-warn'
  return ''
}

export default function DataEditor({ data, onChange, onClose }: Props) {
  const isBlank = data.length <= 1 && EDIT_COLS.every(c => data[0]?.[c as keyof DataRow] === null || data[0]?.[c as keyof DataRow] === undefined)
  const [editing, setEditing] = useState<{ r: number; c: string } | null>(null)
  const [val, setVal] = useState('')
  const [showImport, setShowImport] = useState(isBlank)
  const [csv, setCsv] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const textRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editing])

  useEffect(() => {
    if (showImport) textRef.current?.focus()
  }, [showImport])

  const startEdit = (r: number, c: string) => {
    const v = data[r][c as keyof DataRow]
    setEditing({ r, c })
    setVal(v === null || v === undefined ? '' : String(v))
  }

  const commit = useCallback(() => {
    if (!editing) return
    const { r, c } = editing
    const newData = [...data]
    const row = { ...newData[r] }
    if (val === '' || val.toLowerCase() === 'null') {
      (row as Record<string, unknown>)[c] = null
    } else if (['age', 'salary', 'rating'].includes(c)) {
      const n = Number(val)
      ;(row as Record<string, unknown>)[c] = isNaN(n) ? null : (c === 'rating' ? parseFloat(n.toFixed(1)) : Math.round(n))
    } else {
      (row as Record<string, unknown>)[c] = val
    }
    newData[r] = row as DataRow
    onChange(newData)
    setEditing(null)
  }, [editing, val, data, onChange])

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') { commit(); return }
    if (e.key === 'Escape') { setEditing(null); return }
    if (e.key === 'Tab') {
      e.preventDefault()
      commit()
      if (!editing) return
      const ci = EDIT_COLS.indexOf(editing.c)
      let nr = editing.r
      let nc = ci + (e.shiftKey ? -1 : 1)
      if (nc >= EDIT_COLS.length) { nc = 0; nr = Math.min(nr + 1, data.length - 1) }
      if (nc < 0) { nc = EDIT_COLS.length - 1; nr = Math.max(nr - 1, 0) }
      setTimeout(() => startEdit(nr, EDIT_COLS[nc]), 0)
    }
  }

  const addRow = () => {
    const id = data.length > 0 ? Math.max(...data.map(r => r.id)) + 1 : 1
    onChange([...data, { id, name: null, age: null, salary: null, department: null, email: null, join_date: null, rating: null }])
  }

  const deleteRow = (i: number) => {
    if (data.length <= 1) return
    onChange(data.filter((_, idx) => idx !== i))
  }

  const importCsv = () => {
    const lines = csv.trim().split('\n').filter(l => l.trim())
    if (lines.length < 2) return
    const hdrs = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/"/g, '').replace(/\s+/g, '_'))
    const map: Record<number, keyof DataRow> = {}
    hdrs.forEach((h, i) => {
      const m = (COLUMNS as string[]).find(c =>
        c === h || COLUMN_LABELS[c as keyof typeof COLUMN_LABELS].toLowerCase().replace(/\s+/g, '_') === h
      )
      if (m) map[i] = m as keyof DataRow
    })

    const rows: DataRow[] = []
    for (let li = 1; li < lines.length; li++) {
      const vals = lines[li].split(',').map(v => v.trim().replace(/^"|"$/g, ''))
      const row: DataRow = { id: li, name: null, age: null, salary: null, department: null, email: null, join_date: null, rating: null }
      for (const [ci, col] of Object.entries(map)) {
        if (col === 'id') continue
        const v = vals[Number(ci)]
        if (!v || v === '' || v.toLowerCase() === 'null' || v.toLowerCase() === 'nan' || v === 'NA') {
          (row as Record<string, unknown>)[col] = null
        } else if (['age', 'salary', 'rating'].includes(col)) {
          const n = Number(v)
          ;(row as Record<string, unknown>)[col] = isNaN(n) ? v : n
        } else {
          (row as Record<string, unknown>)[col] = v
        }
      }
      rows.push(row)
    }
    if (rows.length > 0) {
      onChange(rows)
      setShowImport(false)
      setCsv('')
    }
  }

  const nullCount = data.reduce((n, row) => {
    for (const c of EDIT_COLS) {
      const v = row[c as keyof DataRow]
      if (v === null || v === undefined) n++
    }
    return n
  }, 0)

  return (
    <div className="data-editor">
      <div className="editor-toolbar">
        <div className="editor-toolbar-left">
          <button className="editor-btn" onClick={addRow}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            Add Row
          </button>
          <button className={`editor-btn${showImport ? ' active' : ''}`} onClick={() => setShowImport(!showImport)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
            Import CSV
          </button>
        </div>
        <div className="editor-toolbar-right">
          <span className="editor-info">{data.length} rows</span>
          {nullCount > 0 && <span className="editor-null-count">{nullCount} nulls</span>}
          {onClose && (
            <button className="editor-btn editor-close-btn" onClick={onClose}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              Close Editor
            </button>
          )}
        </div>
      </div>

      {showImport && (
        <div className="import-panel">
          <div className="import-header">
            <span className="import-label">Paste CSV Data</span>
            <button className="import-close" onClick={() => { setShowImport(false); setCsv('') }}>&times;</button>
          </div>
          <textarea
            ref={textRef}
            className="import-textarea"
            placeholder={"name,age,salary,department,email,join_date,rating\nJohn Smith,28,55000,Sales,john@corp.com,2021-03-15,4.2\nJane Doe,,62000,Marketing,jane@corp.com,2021-07-22,3.8"}
            value={csv}
            onChange={e => setCsv(e.target.value)}
            rows={6}
          />
          <div className="import-actions">
            <button className="editor-btn primary" onClick={importCsv} disabled={!csv.trim()}>
              Import {csv.trim() ? `(${csv.trim().split('\n').length - 1} rows)` : ''}
            </button>
            <span className="import-hint">Columns: name, age, salary, department, email, join_date, rating</span>
          </div>
        </div>
      )}

      <div className="editor-table-wrap">
        <table className="editor-table">
          <thead>
            <tr>
              <th className="col-num">#</th>
              {EDIT_COLS.map(c => (
                <th key={c}>{COLUMN_LABELS[c as keyof typeof COLUMN_LABELS]}</th>
              ))}
              <th className="col-act"></th>
            </tr>
          </thead>
          <tbody>
            {data.map((row, ri) => (
              <tr key={`${row.id}-${ri}`}>
                <td className="col-num">{ri + 1}</td>
                {EDIT_COLS.map(c => {
                  const v = row[c as keyof DataRow]
                  const isEd = editing?.r === ri && editing?.c === c
                  return (
                    <td
                      key={c}
                      className={`ed-cell ${cellFlag(v, c)}`}
                      onClick={() => !isEd && startEdit(ri, c)}
                    >
                      {isEd ? (
                        <input
                          ref={inputRef}
                          className="cell-input"
                          value={val}
                          onChange={e => setVal(e.target.value)}
                          onKeyDown={onKey}
                          onBlur={commit}
                        />
                      ) : (
                        <span className="cell-val">
                          {v === null || v === undefined
                            ? <span className="null-tag">NULL</span>
                            : String(v)}
                        </span>
                      )}
                    </td>
                  )
                })}
                <td className="col-act">
                  <button
                    className="row-del"
                    onClick={() => deleteRow(ri)}
                    title="Delete row"
                    disabled={data.length <= 1}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="editor-hint">
        Click cell to edit &middot; Leave empty for NULL &middot; Tab to navigate &middot; Double-click table tab to rename
      </div>
    </div>
  )
}
