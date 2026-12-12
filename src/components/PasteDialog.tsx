import { useState } from 'react'
import { ChevronRight, ClipboardPaste } from 'lucide-react'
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
  const hasData = Object.values(sheet).some(field => field.length > 0)

  function parse(value: string) {
    setText(value)
    setPreview(parseSchedule(value))
  }

  function update(next: Sheet) {
    setPreview({ sheet: next, unparsed })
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
        <textarea id="paste-text" rows={6} placeholder="Paste an email or message, one item per line…"
          value={text} onChange={event => parse(event.target.value)} />
        {text.trim() && <section className="preview" aria-label="Preview">
          <h3 className="flex items-baseline justify-between gap-2">Preview
            <span role="status" className="text-sm text-muted font-medium">
              {sheet.cast.length} cast · {sheet.scenes.length} {sheet.scenes.length === 1 ? 'scene' : 'scenes'}
            </span>
          </h3>
          {unparsed.length > 0 && <div className="unparsed">
            <strong>Couldn’t parse ({unparsed.length})</strong>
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
