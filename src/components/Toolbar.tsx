import { useEffect, useRef, useState } from 'react'
import {
  ClipboardPaste, Ellipsis, FilePlus2, FileText, Film, Link2, Pencil, Printer,
} from 'lucide-react'

export type Tool = 'new' | 'sample' | 'paste'

interface ToolbarProps {
  editing: boolean
  shared: boolean
  setEditing: (edit: boolean) => void
  openTool: (tool: Tool) => void
  share: () => void
}

function MoreActions({ openTool }: Pick<ToolbarProps, 'openTool'>) {
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    function closeOutside(event: Event) {
      if (!menu.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
    }
  }, [open])

  function choose(tool: Tool) {
    trigger.current?.focus()
    setOpen(false)
    openTool(tool)
  }

  return (
    <div ref={menu} className="relative" onKeyDown={event => {
      if (event.key === 'Escape') {
        setOpen(false)
        trigger.current?.focus()
      }
    }}>
      <button className="btn icon-btn" ref={trigger} aria-label="More actions" aria-expanded={open}
        onClick={() => setOpen(!open)}><Ellipsis /></button>
      {open && <div className="more-menu">
        <button onClick={() => choose('paste')}><ClipboardPaste />Paste Plain Text</button>
        <button onClick={() => choose('new')}><FilePlus2 />New Blank Sheet</button>
        <button onClick={() => choose('sample')}><Film />Load Sample</button>
      </div>}
    </div>
  )
}

export function Toolbar({ editing, shared, setEditing, openTool, share }: ToolbarProps) {
  return (
    <header className="toolbar">
      <div className="page-width flex items-center justify-between gap-3">
        <div className="brand flex items-center gap-2">
          <img src={import.meta.env.BASE_URL + 'slate.svg'} alt="" width="32" height="32" />
          Callsheet
        </div>
        {!shared && <div className="switcher" role="group" aria-label="View">
          <button aria-pressed={!editing} onClick={() => setEditing(false)}><FileText />Sheet</button>
          <button aria-pressed={editing} onClick={() => setEditing(true)}><Pencil />Edit</button>
        </div>}
        <nav className="actions flex items-center gap-2" aria-label="Sheet actions">
          <button className="btn" aria-label="Print / Save PDF" title="Print / Save PDF" onClick={() => window.print()}>
            <Printer /><span>Print / Save PDF</span>
          </button>
          <button className="btn primary" aria-label="Share Link" title="Share Link" onClick={share}>
            <Link2 /><span>Share Link</span>
          </button>
          {!shared && <MoreActions openTool={openTool} />}
        </nav>
      </div>
    </header>
  )
}
