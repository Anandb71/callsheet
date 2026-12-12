import { CalendarDays, CarFront, Clapperboard, Clock3, Layers, MapPin, Users } from 'lucide-react'
import { sampleSheet } from '../lib/sample'
import { buildTimeline, byTime } from '../lib/sort'
import { formatTime } from '../lib/time'
import type { Sheet } from '../types'

function calendarDate(date: string) {
  const localDay = new Date(date + 'T00:00:00')
  if (!Number.isFinite(localDay.valueOf())) return 'Date TBD'
  return localDay.toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
}

function Masthead({ sheet }: { sheet: Sheet }) {
  return (
    <header>
      <div className="masthead">
        <div className="production">
          <div>
            <p className="eyebrow flex items-center gap-3"><span className="stripes" />Call Sheet</p>
            <h1>{sheet.title || 'Untitled production'}</h1>
          </div>
          <div className="shoot-meta flex flex-wrap items-center">
            <span><CalendarDays />{calendarDate(sheet.date)}</span>
            <span><Layers />{sheet.day || 'Day TBD'}</span>
          </div>
        </div>
        {sheet.title === sampleSheet.title && (
          <img className="artwork" src={import.meta.env.BASE_URL + 'ferry.svg'} alt="" />
        )}
        <div className="general-call">
          <div className="eyebrow flex items-center justify-center gap-2">
            <span className="call-dot" />General Call
          </div>
          <time>{formatTime(sheet.generalCall)}</time>
        </div>
      </div>
      <div className="location-strip">
        <div>
          <MapPin />
          <div><h2 className="label">Location</h2><p>{sheet.location || 'To be confirmed'}</p></div>
        </div>
        {sheet.parking && <div>
          <CarFront />
          <div><h2 className="label">Address &amp; Parking</h2><p>{sheet.parking}</p></div>
        </div>}
      </div>
    </header>
  )
}

function RunOfShow({ sheet }: { sheet: Sheet }) {
  const events = buildTimeline(sheet)
  return (
    <section className="run-of-show" aria-labelledby="timeline-heading">
      <h2 id="timeline-heading" className="section-title"><Clock3 />Run of Show</h2>
      <ol>
        {events.map(entry => {
          const key = entry.kind === 'scene' ? entry.scene.id : entry.kind === 'cast' ? entry.member.id : ''
          return (
            <li key={entry.kind + key} className={'event ' + entry.kind}>
              <time>{formatTime(entry.time)}</time>
              <span className="track" aria-hidden="true" />
              {entry.kind === 'general' && <strong>General Call</strong>}
              {entry.kind === 'cast' && <>
                <span className="event-type">Cast</span>
                <span>{entry.member.actor}</span>
              </>}
              {entry.kind === 'scene' && <>
                <span className="event-type">Sc {entry.scene.number}</span>
                <span>{entry.scene.description || 'Scene ' + entry.scene.number}</span>
              </>}
            </li>
          )
        })}
      </ol>
      {!events.length && <p className="empty">No calls or scenes scheduled.</p>}
    </section>
  )
}

function CastCall({ sheet }: { sheet: Sheet }) {
  return (
    <section className="cast-table" aria-labelledby="cast-heading">
      <h2 className="section-title" id="cast-heading"><Users />Cast Call</h2>
      {sheet.cast.length ? <table aria-labelledby="cast-heading">
        <thead><tr><th>Call</th><th>Actor</th><th>Character</th><th>Notes</th></tr></thead>
        <tbody>{byTime(sheet.cast).map(member => (
          <tr key={member.id}>
            <td><time>{formatTime(member.time)}</time></td>
            <td className="font-semibold">{member.actor}</td>
            <td>{member.character || '—'}</td>
            <td className="notes">{member.notes || '—'}</td>
          </tr>
        ))}</tbody>
      </table> : <p className="empty">No cast calls yet.</p>}
    </section>
  )
}

function SceneSchedule({ sheet }: { sheet: Sheet }) {
  return (
    <section className="scene-table" aria-labelledby="scene-heading">
      <h2 className="section-title" id="scene-heading"><Clapperboard />Scene Schedule</h2>
      {sheet.scenes.length ? <table aria-labelledby="scene-heading">
        <thead><tr><th>Time</th><th>Scene</th><th>Int/Ext</th><th>Description</th></tr></thead>
        <tbody>{byTime(sheet.scenes).map(scene => (
          <tr key={scene.id}>
            <td><time>{formatTime(scene.time)}</time></td>
            <td className="font-mono font-semibold">{scene.number}</td>
            <td>{scene.tag ? <span className="tag">{scene.tag}</span> : '—'}</td>
            <td>{scene.description || '—'}</td>
          </tr>
        ))}</tbody>
      </table> : <p className="empty">No scenes yet.</p>}
    </section>
  )
}

export function CallSheet({ sheet }: { sheet: Sheet }) {
  return (
    <article className="call-sheet">
      <Masthead sheet={sheet} />
      <div className="schedule">
        <RunOfShow sheet={sheet} />
        <div className="tables">
          <CastCall sheet={sheet} />
          <SceneSchedule sheet={sheet} />
        </div>
      </div>
    </article>
  )
}
