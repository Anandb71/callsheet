import { useEffect, useReducer, useState } from 'react'
import { Copy, X } from 'lucide-react'
import { CallSheet } from './components/CallSheet'
import { Dialog } from './components/Dialog'
import { Editor } from './components/Editor'
import { PasteDialog } from './components/PasteDialog'
import { Toolbar, type Tool } from './components/Toolbar'
import { blankSheet, sampleSheet } from './lib/sample'
import { decodeSheet, encodeSheet } from './lib/share'
import { loadSheet, saveSheet } from './lib/storage'
import { sheetReducer } from './state/reducer'
import type { Sheet } from './types'

function readHash() {
  const sheet = decodeSheet(location.hash)
  return { sheet, invalid: location.hash.startsWith('#sheet=') && !sheet }
}

function App() {
  const [local, dispatch] = useReducer(sheetReducer, null, () => loadSheet() ?? sampleSheet)
  const [shared, setShared] = useState(readHash)
  const [saved, setSaved] = useState(true)
  const [editing, setEditing] = useState(false)
  const [tool, setTool] = useState<Tool | null>(null)
  const [fallback, setFallback] = useState('')
  const [toast, setToast] = useState('')
  const sheet = shared.sheet ?? local

  useEffect(() => {
    if (!shared.sheet) setSaved(saveSheet(local))
  }, [local, shared.sheet])

  useEffect(() => {
    const onHashChange = () => {
      setShared(readHash())
      setEditing(false)
      setTool(null)
      setFallback('')
      setToast('')
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(''), 3200)
    return () => window.clearTimeout(id)
  }, [toast])

  function changeView(edit: boolean) {
    setEditing(edit)
    window.scrollTo(0, 0)
  }

  function replace(next: Sheet, edit = false) {
    dispatch({ type: 'replace', sheet: next })
    setTool(null)
    changeView(edit)
  }

  function clearLink() {
    history.replaceState(null, '', location.pathname + location.search)
    setShared({ sheet: null, invalid: false })
  }

  function saveCopy() {
    if (shared.sheet && saveSheet(shared.sheet)) {
      replace(shared.sheet)
      clearLink()
      setToast('Copy saved on this device')
    } else {
      setToast('Couldn’t save a copy. Check browser storage.')
    }
  }

  async function share() {
    const link = new URL(location.href)
    link.hash = encodeSheet(sheet)
    try {
      await navigator.clipboard.writeText(link.href)
      setToast('Share link copied')
    } catch {
      setFallback(link.href)
    }
  }

  return (
    <>
      <Toolbar editing={editing} shared={!!shared.sheet} setEditing={changeView}
        openTool={setTool} share={share} />
      <main className="page-width">
        {shared.sheet && <div className="banner">
          <div>
            <p>Viewing shared call sheet. Save a copy to edit</p>
            <p className="text-xs text-muted mt-1">Saving replaces the sheet on this device.</p>
          </div>
          <button className="btn primary" onClick={saveCopy}><Copy />Save a copy</button>
        </div>}
        {shared.invalid && <div className="banner" role="alert">
          This link is damaged. Showing your local sheet.
          <button className="icon-btn" aria-label="Dismiss" onClick={clearLink}><X /></button>
        </div>}
        {!saved && !shared.sheet && <div className="banner" role="alert">
          Browser storage is unavailable. Copy a share link to keep your changes.
        </div>}
        {editing && <Editor sheet={local} dispatch={dispatch} paste={() => setTool('paste')}
          done={() => changeView(false)} saved={saved} />}
        <div className={editing ? 'print-only' : ''}>
          <CallSheet sheet={sheet} />
        </div>
      </main>

      {tool === 'paste' && <PasteDialog current={local} close={() => setTool(null)}
        apply={next => { replace(next); setToast('Schedule applied') }} />}
      {(tool === 'new' || tool === 'sample') &&
        <Dialog title={tool === 'new' ? 'New Blank Sheet' : 'Load Sample'} close={() => setTool(null)}>
          <p className="dialog-body">This will replace the sheet saved on this device. To keep a copy, cancel and use Share Link first.</p>
          <footer className="dialog-actions">
            <button className="btn" onClick={() => setTool(null)}>Cancel</button>
            <button className="btn primary" onClick={() => tool === 'new' ? replace(blankSheet, true) : replace(sampleSheet)}>
              {tool === 'new' ? 'Create blank sheet' : 'Load sample'}
            </button>
          </footer>
        </Dialog>}
      {fallback && <Dialog title="Copy share link" close={() => setFallback('')}>
        <div className="dialog-body">
          <p className="mb-4">Automatic copying is unavailable. Select and copy the link below.</p>
          <textarea aria-label="Share link" readOnly value={fallback} rows={4}
            onFocus={event => event.target.select()} onClick={event => event.currentTarget.select()}
            onCopy={event => {
              // Supply the text before closing the dialog removes the selection.
              event.clipboardData.setData('text/plain', fallback)
              event.preventDefault()
              setFallback('')
              setToast('Share link copied')
            }} />
        </div>
      </Dialog>}
      {toast && <div role="status" className="toast">{toast}</div>}
    </>
  )
}

export default App
