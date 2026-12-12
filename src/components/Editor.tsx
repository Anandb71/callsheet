import { useState, type Dispatch } from 'react'
import { Check, Clapperboard, ClipboardPaste, Pencil, Plus, Trash2, Users } from 'lucide-react'
import type { CastMember, Scene, Sheet } from '../types'
import type { Action } from '../state/reducer'
import { newId } from '../lib/import'
import { byTime } from '../lib/sort'
import { formatTime } from '../lib/time'
import { Dialog } from './Dialog'
import { CastFields, DayFields, SceneFields } from './Fields'

type Row = { kind: 'scene', value: Scene } | { kind: 'cast', value: CastMember }

function RowEditor({ initial, dispatch, close }: {
  initial: Row
  dispatch: Dispatch<Action>
  close: () => void
}) {
  const [row, setRow] = useState(initial)
  const [deleting, setDeleting] = useState(false)
  const isNew = !row.value.id
  const label = row.kind === 'scene' ? 'scene' : 'cast member'

  function save() {
    const id = row.value.id || newId()
    if (row.kind === 'scene') {
      dispatch({ type: isNew ? 'addScene' : 'updateScene', scene: { ...row.value, id } })
    } else {
      dispatch({ type: isNew ? 'addCast' : 'updateCast', member: { ...row.value, id } })
    }
    close()
  }

  function remove() {
    dispatch({ type: row.kind === 'scene' ? 'removeScene' : 'removeCast', id: row.value.id })
    close()
  }

  return (
    <Dialog title={(isNew ? 'Add ' : 'Edit ') + label} close={close}>
      <form onSubmit={event => { event.preventDefault(); save() }}>
        <div className="dialog-body">
          {row.kind === 'scene'
            ? <SceneFields value={row.value} change={value => setRow({ kind: 'scene', value })} />
            : <CastFields value={row.value} change={value => setRow({ kind: 'cast', value })} />}
        </div>
        <footer className="dialog-actions">
          {!isNew && <button className="btn mr-auto" type="button"
            onClick={() => deleting ? remove() : setDeleting(true)}>
            <Trash2 />{deleting ? 'Confirm delete' : 'Delete'}
          </button>}
          <button className="btn" type="button" onClick={close}>Cancel</button>
          <button className="btn primary" type="submit">{isNew ? 'Add' : 'Save'}</button>
        </footer>
      </form>
    </Dialog>
  )
}

interface EditorProps {
  sheet: Sheet
  dispatch: Dispatch<Action>
  paste: () => void
  done: () => void
  saved: boolean
}

export function Editor({ sheet, dispatch, paste, done, saved }: EditorProps) {
  const [row, setRow] = useState<Row | null>(null)

  return (
    <div className="editor">
      <div className="editor-title flex items-center justify-between flex-wrap gap-3">
        <h1>Edit sheet</h1>
        <div className="flex items-center gap-2">
          <button className="btn" onClick={paste}><ClipboardPaste />Paste Plain Text</button>
          <button className="btn primary" onClick={done}><Check />Done</button>
        </div>
      </div>
      <div className="editor-columns">
        <section>
          <h2 className="section-title">Shoot Day</h2>
          <DayFields value={sheet} change={changes => dispatch({ type: 'updateDay', changes })} />
          {saved && <p className="mt-5 text-sm text-muted flex items-center gap-2"><Check size={16} />Saved on this device</p>}
        </section>
        <div>
          <section>
            <h2 className="section-title"><Users />Cast Call
              <button className="btn ml-auto" onClick={() => setRow({
                kind: 'cast', value: { id: '', actor: '', character: '', time: '', notes: '' },
              })}><Plus />Add cast</button>
            </h2>
            {byTime(sheet.cast).map(member => (
              <button key={member.id} className="edit-row" onClick={() => setRow({ kind: 'cast', value: member })}>
                <time>{formatTime(member.time)}</time><span>{member.actor}</span>
                <span className="text-muted">{member.character}</span><Pencil />
              </button>
            ))}
            {!sheet.cast.length && <p className="empty">Add an actor and their call time.</p>}
          </section>
          <section>
            <h2 className="section-title"><Clapperboard />Scene Schedule
              <button className="btn ml-auto" onClick={() => setRow({
                kind: 'scene', value: { id: '', number: '', description: '', time: '', tag: '' },
              })}><Plus />Add scene</button>
            </h2>
            {byTime(sheet.scenes).map(scene => (
              <button key={scene.id} className="edit-row" onClick={() => setRow({ kind: 'scene', value: scene })}>
                <time>{formatTime(scene.time)}</time><span className="font-mono">SC {scene.number}</span>
                <span>{scene.description}</span><Pencil />
              </button>
            ))}
            {!sheet.scenes.length && <p className="empty">Add a scene and its scheduled time.</p>}
          </section>
        </div>
      </div>
      {row && <RowEditor initial={row} dispatch={dispatch} close={() => setRow(null)} />}
    </div>
  )
}
