import { useState, useRef, useEffect } from 'react'

interface Tab {
  id: string
  name: string
}

interface Props {
  tabs: Tab[]
  activeId: string
  editMode: boolean
  onSelect: (id: string) => void
  onAdd: (type: 'blank' | 'sample' | 'csv') => void
  onDelete: (id: string) => void
  onRename: (id: string, name: string) => void
  onToggleEdit: () => void
}

export default function TableTabs({
  tabs, activeId, editMode,
  onSelect, onAdd, onDelete, onRename, onToggleEdit,
}: Props) {
  const [showMenu, setShowMenu] = useState(false)
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 })
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameVal, setRenameVal] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const addBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (renamingId) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [renamingId])

  useEffect(() => {
    if (!showMenu) return
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setShowMenu(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [showMenu])

  const commitRename = () => {
    if (renamingId && renameVal.trim()) onRename(renamingId, renameVal.trim())
    setRenamingId(null)
  }

  return (
    <div className="table-tabs">
      <div className="tabs-scroll">
        {tabs.map(tab => (
          <div
            key={tab.id}
            className={`ttab${tab.id === activeId ? ' active' : ''}`}
            onClick={() => onSelect(tab.id)}
            onDoubleClick={() => { setRenamingId(tab.id); setRenameVal(tab.name) }}
          >
            <svg className="ttab-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="M3 9h18M9 21V9" />
            </svg>
            {renamingId === tab.id ? (
              <input
                ref={inputRef}
                className="ttab-rename"
                value={renameVal}
                onChange={e => setRenameVal(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') setRenamingId(null) }}
                onBlur={commitRename}
                onClick={e => e.stopPropagation()}
              />
            ) : (
              <span className="ttab-name">{tab.name}</span>
            )}
            {tabs.length > 1 && (
              <button
                className="ttab-close"
                onClick={e => { e.stopPropagation(); onDelete(tab.id) }}
              >
                &times;
              </button>
            )}
          </div>
        ))}

        <div className="ttab-add-wrap" ref={menuRef}>
          <button ref={addBtnRef} className="ttab-add" onClick={() => {
            if (!showMenu && addBtnRef.current) {
              const r = addBtnRef.current.getBoundingClientRect()
              setMenuPos({ top: r.bottom + 4, left: r.left })
            }
            setShowMenu(!showMenu)
          }} title="New table">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
          {showMenu && (
            <div className="ttab-menu" style={{ position: 'fixed', top: menuPos.top, left: menuPos.left }}>
              <button onClick={() => { onAdd('blank'); setShowMenu(false) }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M12 8v8M8 12h8" /></svg>
                Blank Table
              </button>
              <button onClick={() => { onAdd('sample'); setShowMenu(false) }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
                Sample Data
              </button>
              <button onClick={() => { onAdd('csv'); setShowMenu(false) }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
                Paste CSV
              </button>
            </div>
          )}
        </div>
      </div>

      <button className={`mode-toggle${editMode ? ' editing' : ''}`} onClick={onToggleEdit}>
        {editMode ? (
          <>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            Simulate
          </>
        ) : (
          <>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
            Edit Data
          </>
        )}
      </button>
    </div>
  )
}
