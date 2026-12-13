import { useState, useCallback, useEffect, useMemo } from 'react'
import Sidebar from './components/Sidebar'
import SimCanvas from './components/SimCanvas'
import HUD from './components/HUD'
import DataEditor from './components/DataEditor'
import TableTabs from './components/TableTabs'
import LiveDataPanel from './components/LiveDataPanel'
import CleanDataView from './components/CleanDataView'
import {
  MESSY_DATA,
  imputeMean,
  imputeMedian,
  forwardFill,
  dropRowsWithMissing,
  removeDuplicates,
  capOutliers,
  computeIQR,
  fixTypes,
  applyMinMax,
} from './data/dataset'
import type { DataRow } from './data/dataset'
import './App.css'

interface PipelineState {
  missingDone: boolean
  missingStrategy: string | null
  missingResult: DataRow[] | null
  duplicatesDone: boolean
  duplicatesResult: DataRow[] | null
  outliersDone: boolean
  outliersResult: DataRow[] | null
  typesDone: boolean
  typesResult: DataRow[] | null
  normDone: boolean
  normResult: DataRow[] | null
}

const INIT_PIPE: PipelineState = {
  missingDone: false, missingStrategy: null, missingResult: null,
  duplicatesDone: false, duplicatesResult: null,
  outliersDone: false, outliersResult: null,
  typesDone: false, typesResult: null,
  normDone: false, normResult: null,
}

interface TableState {
  id: string
  name: string
  data: DataRow[]
  pipeline: PipelineState
  stage: number
  completed: Set<number>
  strategy: string | null
}

let _tid = 0
function tid() { return `t${++_tid}` }

function blankRow(id: number): DataRow {
  return { id, name: null, age: null, salary: null, department: null, email: null, join_date: null, rating: null }
}

function newTable(name: string, data: DataRow[]): TableState {
  return { id: tid(), name, data, pipeline: { ...INIT_PIPE }, stage: 1, completed: new Set(), strategy: null }
}

function getStageData(t: TableState, s: number): DataRow[] {
  const p = t.pipeline
  switch (s) {
    case 1: case 2: return t.data
    case 3: return p.missingResult ?? t.data
    case 4: return p.duplicatesResult ?? p.missingResult ?? t.data
    case 5: return p.outliersResult ?? p.duplicatesResult ?? p.missingResult ?? t.data
    case 6: return p.typesResult ?? p.outliersResult ?? p.duplicatesResult ?? p.missingResult ?? t.data
    case 7: return p.normResult ?? p.typesResult ?? p.outliersResult ?? p.duplicatesResult ?? p.missingResult ?? t.data
    default: return t.data
  }
}

function computeStageResult(stg: number, data: DataRow[], strategy: string | null): DataRow[] | null {
  switch (stg) {
    case 1: return data
    case 2: {
      if (!strategy) return null
      switch (strategy) {
        case 'Impute Median': return imputeMedian(data)
        case 'Forward Fill': return forwardFill(data)
        case 'Drop Rows': return dropRowsWithMissing(data)
        default: return imputeMean(data)
      }
    }
    case 3: return removeDuplicates(data)
    case 4: {
      try {
        const { lower, upper } = computeIQR(data, 'salary')
        let res = capOutliers(data, 'salary', lower, upper)
        const r2 = computeIQR(res, 'rating')
        return capOutliers(res, 'rating', r2.lower, r2.upper)
      } catch { return [...data] }
    }
    case 5: return fixTypes(data)
    case 6: {
      try {
        let res = applyMinMax(data, 'salary')
        return applyMinMax(res, 'rating')
      } catch { return [...data] }
    }
    case 7: return data
    default: return null
  }
}

function App() {
  const [tables, setTables] = useState<TableState[]>(() => [
    newTable('Employee Data', MESSY_DATA.map(r => ({ ...r }))),
  ])
  const [activeId, setActiveId] = useState(tables[0].id)
  const [editMode, setEditMode] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [darkMode, setDarkMode] = useState(true)
  const [reviewMode, setReviewMode] = useState(false)

  const active = tables.find(t => t.id === activeId) ?? tables[0]
  const stageData = getStageData(active, active.stage)
  const stageResult = useMemo(
    () => computeStageResult(active.stage, stageData, active.strategy),
    [active.stage, stageData, active.strategy],
  )

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    document.documentElement.classList.toggle('light', !darkMode)
  }, [darkMode])

  const updateTable = useCallback((id: string, fn: (t: TableState) => TableState) => {
    setTables(prev => prev.map(t => t.id === id ? fn(t) : t))
  }, [])

  const handleSimComplete = useCallback(() => {
    setPlaying(false)
    setTables(prev => prev.map(t => {
      if (t.id !== activeId) return t
      const data = getStageData(t, t.stage)
      const p = { ...t.pipeline }
      switch (t.stage) {
        case 2: {
          let res: DataRow[]
          switch (t.strategy) {
            case 'Impute Median': res = imputeMedian(data); break
            case 'Forward Fill': res = forwardFill(data); break
            case 'Drop Rows': res = dropRowsWithMissing(data); break
            default: res = imputeMean(data)
          }
          p.missingDone = true; p.missingStrategy = t.strategy; p.missingResult = res
          break
        }
        case 3: p.duplicatesDone = true; p.duplicatesResult = removeDuplicates(data); break
        case 4: {
          try {
            const { lower, upper } = computeIQR(data, 'salary')
            let res = capOutliers(data, 'salary', lower, upper)
            const r2 = computeIQR(res, 'rating')
            res = capOutliers(res, 'rating', r2.lower, r2.upper)
            p.outliersDone = true; p.outliersResult = res
          } catch {
            p.outliersDone = true; p.outliersResult = [...data]
          }
          break
        }
        case 5: p.typesDone = true; p.typesResult = fixTypes(data); break
        case 6: {
          try {
            let res = applyMinMax(data, 'salary')
            res = applyMinMax(res, 'rating')
            p.normDone = true; p.normResult = res
          } catch {
            p.normDone = true; p.normResult = [...data]
          }
          break
        }
      }
      const completed = new Set(t.completed)
      completed.add(t.stage)
      return { ...t, pipeline: p, completed }
    }))
  }, [activeId])

  const handleStageSelect = useCallback((id: number) => {
    if (id < 1 || id > 7) return
    if (id !== 1 && !active.completed.has(id - 1)) return
    updateTable(activeId, t => ({ ...t, stage: id }))
    setPlaying(false)
    setProgress(0)
  }, [active.completed, activeId, updateTable])

  const handleNext = useCallback(() => {
    if (active.stage < 7) {
      updateTable(activeId, t => ({ ...t, stage: t.stage + 1 }))
      setPlaying(false)
      setProgress(0)
    }
  }, [active.stage, activeId, updateTable])

  const handleDataChange = useCallback((newData: DataRow[]) => {
    updateTable(activeId, t => ({
      ...t,
      data: newData,
      pipeline: { ...INIT_PIPE },
      stage: 1,
      completed: new Set(),
      strategy: null,
    }))
    setPlaying(false)
    setProgress(0)
  }, [activeId, updateTable])

  const handleAddTable = useCallback((type: 'blank' | 'sample' | 'csv') => {
    const count = tables.length + 1
    let t: TableState
    if (type === 'sample') {
      t = newTable(`Sample ${count}`, MESSY_DATA.map(r => ({ ...r })))
    } else {
      t = newTable(type === 'csv' ? `Import ${count}` : `Table ${count}`, [blankRow(1)])
    }
    setTables(prev => [...prev, t])
    setActiveId(t.id)
    setPlaying(false)
    setProgress(0)
    if (type === 'csv' || type === 'blank') setEditMode(true)
  }, [tables.length])

  const handleDeleteTable = useCallback((id: string) => {
    setTables(prev => {
      if (prev.length <= 1) return prev
      const next = prev.filter(t => t.id !== id)
      if (activeId === id) setActiveId(next[0].id)
      return next
    })
    setPlaying(false)
    setProgress(0)
  }, [activeId])

  const handleSelectTable = useCallback((id: string) => {
    if (id === activeId) return
    setActiveId(id)
    setPlaying(false)
    setProgress(0)
  }, [activeId])

  const handleRestart = useCallback(() => {
    updateTable(activeId, t => ({
      ...t,
      pipeline: { ...INIT_PIPE },
      stage: 1,
      completed: new Set(),
      strategy: null,
    }))
    setPlaying(false)
    setProgress(0)
    setReviewMode(false)
  }, [activeId, updateTable])

  return (
    <div className="app">
      <Sidebar
        currentStage={active.stage}
        completedStages={active.completed}
        onStageSelect={handleStageSelect}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode(!darkMode)}
        editMode={editMode}
      />
      <div className="main-area">
        <TableTabs
          tabs={tables.map(t => ({ id: t.id, name: t.name }))}
          activeId={activeId}
          editMode={editMode}
          onSelect={handleSelectTable}
          onAdd={handleAddTable}
          onDelete={handleDeleteTable}
          onRename={(id, name) => updateTable(id, t => ({ ...t, name }))}
          onToggleEdit={() => { setEditMode(!editMode); setPlaying(false) }}
        />
        <div className="viewport">
          {editMode ? (
            <DataEditor data={active.data} onChange={handleDataChange} onClose={() => setEditMode(false)} />
          ) : reviewMode ? (
            <CleanDataView
              data={stageData}
              tableName={active.name}
              onRestart={handleRestart}
              onEditData={() => { setEditMode(true); setReviewMode(false); setPlaying(false) }}
              onNewData={() => { handleAddTable('blank'); setReviewMode(false) }}
              onClose={() => setReviewMode(false)}
            />
          ) : (
            <>
              <SimCanvas
                stage={active.stage}
                playing={playing}
                speed={speed}
                data={stageData}
                onComplete={handleSimComplete}
                onProgress={setProgress}
              />
              <HUD
                stage={active.stage}
                playing={playing}
                progress={progress}
                speed={speed}
                data={stageData}
                completed={active.completed}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onSpeedChange={setSpeed}
                onStageComplete={handleNext}
                strategy={active.strategy}
                onStrategyChange={s => updateTable(activeId, t => ({ ...t, strategy: s }))}
                onEditData={() => { setEditMode(true); setPlaying(false) }}
                onRestart={handleRestart}
                onReviewData={() => setReviewMode(true)}
              />
              <LiveDataPanel
                stage={active.stage}
                progress={progress}
                playing={playing}
                dataBefore={stageData}
                dataAfter={stageResult}
              />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default App
