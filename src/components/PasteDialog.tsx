import { useEffect, useRef, useState } from 'react'
import { Check, ChevronRight, ClipboardPaste, Cpu } from 'lucide-react'
import { generate, watchLocalAI, type AIStatus } from '../lib/ai/client'
import { enhanceSheet, noteLimit } from '../lib/ai/extract'
import { messyExample, parseSchedule } from '../lib/parser'
import { mergeSheet } from '../lib/import'
import { formatTime } from '../lib/time'
import { sheetReducer } from '../state/reducer'
import type { Sheet } from '../types'
import { CastFields, DayFields, SceneFields } from './Fields'
import { Dialog } from './Dialog'

interface PasteProps {
  current: Sheet
  apply: (sheet: Sheet) => void
  close: () => void
}

export function PasteDialog({ current, apply, close }: PasteProps) {
  const [text, setText] = useState('')
  const [{ sheet, unparsed }, setPreview] = useState(() => parseSchedule(''))
  const [merge, setMerge] = useState(true)
  const [ai, setAI] = useState<AIStatus>({ type: 'loading', progress: 0 })
  const [beforeAI, setBeforeAI] = useState<Sheet | null>(null)
  const [unchanged, setUnchanged] = useState(false)
  const revision = useRef(0)
  const hasData = Object.values(sheet).some(field => field.length > 0)

  useEffect(() => {
    const unsubscribe = watchLocalAI(setAI)
    return () => {
      revision.current++
      unsubscribe()
    }
  }, [])

  function parse(value: string) {
    revision.current++
    setBeforeAI(null)
    setUnchanged(false)
    setText(value)
    setPreview(parseSchedule(value))
  }

  function update(next: Sheet) {
    revision.current++
    setPreview({ sheet: next, unparsed })
  }

  async function enhance() {
    const startingRevision = revision.current
    const output = await generate(text.slice(0, noteLimit))
    if (startingRevision !== revision.current) return
    const next = enhanceSheet(sheet, output, text)
    if (next === sheet) {
      setUnchanged(true)
      return
    }
    setBeforeAI(sheet)
    update(next)
  }

  return (
    <Dialog title="Paste Plain Text" close={close} wide>
      <div className="dialog-body">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <label htmlFor="paste-text">Schedule text</label>
          <button className="text-button" onClick={() => parse(messyExample)}>
            <ClipboardPaste size={16} />Load messy example
          </button>
        </div>
        <textarea id="paste-text" rows={6} placeholder="Paste an email or message. One item per line works best…"
          value={text} onChange={event => parse(event.target.value)} />
        <div className="local-ai flex items-center justify-between flex-wrap gap-2 text-xs text-muted">
          {ai.type === 'loading' ? <>
            <span className="flex items-center gap-2"><Cpu size={15} />Loading local AI · 137 MB on first use</span>
            <progress aria-label="Loading local AI" value={ai.progress} max={100} />
            <span className="font-mono">{ai.progress}%</span>
          </> : ai.type === 'failed' || ai.type === 'unsupported' ? (
            <span>Local AI {ai.type === 'unsupported' ? 'unsupported' : 'unavailable'} · Standard parser active</span>
          ) : <>
            <span className="ai-badge" role="status">
              {ai.type === 'running'
                ? <><Cpu size={14} />Reading notes locally…</>
                : <><Check size={14} />Local AI ready · offline</>}
            </span>
            {beforeAI ? (
              <button className="text-button text-ink" onClick={() => {
                update(beforeAI)
                setBeforeAI(null)
              }}>Restore earlier preview</button>
            ) : (
              <button className="text-button text-ink" disabled={!text.trim() || ai.type !== 'ready'}
                onClick={enhance}>Enhance with local AI</button>
            )}
          </>}
        </div>
        {text.length > noteLimit && (ai.type === 'ready' || ai.type === 'running') &&
          <p className="text-xs text-muted">Local AI reads the first {noteLimit} characters. The standard parser reads everything.</p>}
        {unchanged && ai.type === 'ready' &&
          <p role="status" className="text-xs text-muted">No additional details found. Your preview is unchanged.</p>}
        {text.trim() && <section className="preview" aria-label="Preview">
          <h3 className="flex items-baseline justify-between gap-2">Preview
            <span role="status" className="text-sm text-muted font-medium">
              {sheet.cast.length} cast · {sheet.scenes.length} {sheet.scenes.length === 1 ? 'scene' : 'scenes'}
            </span>
          </h3>
          {beforeAI && <p className="text-sm text-muted" role="status">Local AI added details. Check names and times before applying.</p>}
          {unparsed.length > 0 && <div className="unparsed">
            <strong>{beforeAI ? 'Check against the original' : 'Couldn’t parse'} ({unparsed.length})</strong>
            {unparsed.map((line, index) => <p key={index}>{line}</p>)}
          </div>}
          <DayFields value={sheet} change={changes => update({ ...sheet, ...changes })} />
          {sheet.cast.map(member => (
            <details key={member.id}>
              <summary>
                <time>{formatTime(member.time)}</time>
                <span>{member.actor}{member.character && ' as ' + member.character}</span>
                <ChevronRight size={17} />
              </summary>
              <CastFields value={member}
                change={member => update(sheetReducer(sheet, { type: 'updateCast', member }))} />
            </details>
          ))}
          {sheet.scenes.map(scene => (
            <details key={scene.id}>
              <summary>
                <time>{formatTime(scene.time)}</time>
                <span><b className="font-mono">SC {scene.number}</b> {scene.tag} {scene.description}</span>
                <ChevronRight size={17} />
              </summary>
              <SceneFields value={scene}
                change={scene => update(sheetReducer(sheet, { type: 'updateScene', scene }))} />
            </details>
          ))}
        </section>}
      </div>
      <footer className="dialog-actions paste-actions">
        <div className="mr-auto">
          <div className="flex gap-4">
            <label><input type="radio" name="mode" checked={merge} onChange={() => setMerge(true)} /> Merge</label>
            <label><input type="radio" name="mode" checked={!merge} onChange={() => setMerge(false)} /> Replace</label>
          </div>
          <p className="mt-1 text-xs text-muted">{merge
            ? 'Update filled details and append cast and scenes.'
            : 'Replace this entire sheet with the preview.'}</p>
        </div>
        <button className="btn primary" disabled={!hasData}
          onClick={() => apply(merge ? mergeSheet(current, sheet) : sheet)}>Apply to sheet</button>
      </footer>
    </Dialog>
  )
}
