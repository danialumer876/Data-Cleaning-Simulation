import { useMemo, useRef, useEffect } from 'react'
import type { DataRow } from '../data/dataset'
import {
  COLUMN_LABELS,
  getMissingCells,
  findDuplicateIndices,
  findOutlierIndicesIQR,
  getTypeIssues,
} from '../data/dataset'

type ColKey = keyof DataRow

interface Props {
  stage: number
  progress: number
  playing: boolean
  dataBefore: DataRow[]
  dataAfter: DataRow[] | null
}

const STAGE_COLS: Record<number, ColKey[]> = {
  1: ['name', 'age', 'salary', 'department', 'rating'],
  2: ['name', 'age', 'salary', 'rating'],
  3: ['name', 'department', 'email'],
  4: ['name', 'salary', 'rating'],
  5: ['name', 'email', 'join_date'],
  6: ['name', 'salary', 'rating'],
  7: ['name', 'salary', 'email', 'rating'],
}

const STAGE_LABEL: Record<number, string> = {
  1: 'Scanning raw dataset',
  2: 'Imputing missing values',
  3: 'Removing duplicate records',
  4: 'Capping outlier values',
  5: 'Fixing type issues',
  6: 'Normalizing features',
  7: 'Final validation',
}

function fmt(v: unknown): string {
  if (v === null || v === undefined) return 'NULL'
  if (typeof v === 'number') {
    if (Math.abs(v) >= 1000 && v === Math.round(v)) return v.toLocaleString()
    if (v !== Math.round(v)) return Number(v.toFixed(3)).toString()
    return String(v)
  }
  const s = String(v)
  return s.length > 14 ? s.slice(0, 13) + '…' : s
}

export default function LiveDataPanel({ stage, progress, playing, dataBefore, dataAfter }: Props) {
  const cols = STAGE_COLS[stage] || STAGE_COLS[1]
  const rows = dataBefore.length
  const wrapRef = useRef<HTMLDivElement>(null)

  const problems = useMemo(() => {
    const missing = getMissingCells(dataBefore)
    const dupes = findDuplicateIndices(dataBefore)
    const seen = new Map<string, number>()
    const dupeSecond = new Set<number>()
    for (let i = 0; i < dataBefore.length; i++) {
      const k = JSON.stringify({ n: dataBefore[i].name, a: dataBefore[i].age, d: dataBefore[i].department, e: dataBefore[i].email })
      if (seen.has(k)) dupeSecond.add(i)
      else seen.set(k, i)
    }
    const outlierRows = new Set<number>()
    for (const col of ['salary', 'rating'] as const) {
      try { findOutlierIndicesIQR(dataBefore, col).forEach(i => outlierRows.add(i)) } catch { /* skip */ }
    }
    const typeIssues = getTypeIssues(dataBefore)
    return { missing, dupes, dupeSecond, outlierRows, typeIssues }
  }, [dataBefore])

  const P_START = 0.06
  const P_END = 0.9
  const rowStep = rows > 0 ? (P_END - P_START) / rows : 1
  const processedRow = rows > 0
    ? Math.min(rows - 1, Math.max(0, Math.floor((progress - P_START) / rowStep)))
    : -1

  function rowState(ri: number): 'wait' | 'scan' | 'done' {
    const t = P_START + ri * rowStep
    if (progress < t) return 'wait'
    if (progress < t + rowStep * 0.8) return 'scan'
    return 'done'
  }

  useEffect(() => {
    if (!playing || !wrapRef.current || processedRow < 0) return
    const el = wrapRef.current.querySelector(`[data-ri="${processedRow}"]`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [processedRow, playing])

  const changeLog = useMemo(() => {
    if (!dataAfter || stage === 1 || stage === 7) return []
    const out: { ri: number; col: string; bv: string; av: string }[] = []
    for (let r = 0; r < dataBefore.length; r++) {
      if (stage === 3 && problems.dupeSecond.has(r)) {
        out.push({ ri: r, col: 'row', bv: `Row ${r + 1}`, av: 'REMOVED' })
        continue
      }
      const ar = r < dataAfter.length ? dataAfter[r] : null
      if (!ar) continue
      for (const c of cols) {
        const b = dataBefore[r][c]
        const a = ar[c]
        if (b !== a) {
          out.push({ ri: r, col: String(c), bv: fmt(b), av: fmt(a) })
        }
      }
    }
    return out
  }, [dataBefore, dataAfter, cols, stage, problems.dupeSecond])

  const visLog = changeLog.filter(c => c.ri <= processedRow).slice(-5)

  if (progress < 0.005 && !playing) return null

  return (
    <div className={`live-panel${playing ? ' active' : ''}`}>
      <div className="lp-header">
        <div className="lp-badge">
          <span className={`lp-dot${playing ? ' on' : ''}`} />
          LIVE
        </div>
        <div className="lp-label">{STAGE_LABEL[stage]}</div>
      </div>

      <div className="lp-pbar">
        <div className="lp-pfill" style={{ width: `${progress * 100}%` }} />
      </div>

      <div className="lp-count">
        {Math.min(rows, Math.max(0, processedRow + 1))}/{rows} rows
      </div>

      <div className="lp-wrap" ref={wrapRef}>
        <table className="lp-table">
          <thead>
            <tr>
              <th className="lp-rn">#</th>
              {cols.map(c => <th key={c}>{COLUMN_LABELS[c]}</th>)}
            </tr>
          </thead>
          <tbody>
            {dataBefore.map((row, ri) => {
              const st = rowState(ri)
              const isRemoved = stage === 3 && problems.dupeSecond.has(ri) && st === 'done'
              const isDupe = stage === 3 && problems.dupes.has(ri)

              return (
                <tr
                  key={ri}
                  data-ri={ri}
                  className={`lp-row ${st}${isRemoved ? ' removed' : ''}${isDupe && st !== 'wait' ? ' flagged' : ''}`}
                >
                  <td className="lp-rn">{ri + 1}</td>
                  {cols.map(c => {
                    const bv = row[c]
                    const ar = dataAfter && ri < dataAfter.length ? dataAfter[ri] : null
                    const av = ar ? ar[c] : bv
                    const changed = ar ? bv !== av : false
                    const isNull = bv === null || bv === undefined
                    const prob =
                      stage === 1 ? (isNull || problems.dupes.has(ri) || problems.outlierRows.has(ri) || problems.typeIssues.has(`${ri}-${c}`))
                      : stage === 2 ? isNull
                      : stage === 3 ? isDupe
                      : stage === 4 ? (problems.outlierRows.has(ri) && (c === 'salary' || c === 'rating'))
                      : stage === 5 ? problems.typeIssues.has(`${ri}-${c}`)
                      : stage === 6 ? (c === 'salary' || c === 'rating')
                      : false

                    let cls = 'lp-td'
                    if (st !== 'wait') {
                      if (prob && st === 'scan') cls += ' scanning'
                      else if (prob && !changed) cls += ' prob'
                      if (changed && st === 'done') cls += ' fixed'
                    }

                    return (
                      <td key={c} className={cls}>
                        {st === 'done' && changed && !isRemoved ? (
                          <span className="lp-new">{fmt(av)}</span>
                        ) : (
                          <span className={`lp-val${isNull && st !== 'wait' ? ' nil' : ''}`}>
                            {st === 'wait' ? '—' : fmt(bv)}
                          </span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {visLog.length > 0 && (
        <div className="lp-log">
          <div className="lp-log-hd">Changes</div>
          {visLog.map((e, i) => (
            <div key={`${e.ri}-${e.col}-${i}`} className={`lp-li${e.av === 'REMOVED' ? ' del' : ''}`}>
              <span className="ll-r">R{e.ri + 1}</span>
              <span className="ll-c">
                {e.col === 'row' ? '' : (COLUMN_LABELS[e.col as ColKey] || e.col)}
              </span>
              <span className="ll-b">{e.bv}</span>
              <span className="ll-a">{e.av === 'REMOVED' ? '×' : '→'}</span>
              <span className={`ll-v${e.av === 'REMOVED' ? ' del' : ''}`}>{e.av}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
