import type { CastMember, Scene, ShootDay } from '../types'

interface FieldsProps<T> {
  value: T
  change: (value: T) => void
}

export function DayFields({ value, change }: {
  value: ShootDay
  change: (changes: Partial<ShootDay>) => void
}) {
  function field(key: keyof ShootDay, label: string, placeholder = '', type = 'text') {
    return (
      <label>
        {label}
        <input type={type} placeholder={placeholder} value={value[key]}
          onChange={event => change({ [key]: event.target.value })} />
      </label>
    )
  }

  return (
    <div className="fields day-fields">
      {field('title', 'Production title', 'Untitled production')}
      {field('day', 'Shoot day', 'Day 1 of 3')}
      {field('date', 'Date', '', 'date')}
      {field('generalCall', 'General call', '', 'time')}
      {field('location', 'Location', 'Location name')}
      <label>Address &amp; parking (optional)
        <textarea rows={2} value={value.parking} placeholder="Address, directions or parking notes"
          onChange={event => change({ parking: event.target.value })} />
      </label>
    </div>
  )
}

export function CastFields({ value, change }: FieldsProps<CastMember>) {
  return (
    <div className="fields">
      <label>Actor name
        <input required value={value.actor}
          onChange={event => change({ ...value, actor: event.target.value })} />
      </label>
      <label>Character name
        <input required value={value.character}
          onChange={event => change({ ...value, character: event.target.value })} />
      </label>
      <label>Call time
        <input type="time" required value={value.time}
          onChange={event => change({ ...value, time: event.target.value })} />
      </label>
      <label>Notes (optional)
        <input value={value.notes} placeholder="Wardrobe, hair & makeup"
          onChange={event => change({ ...value, notes: event.target.value })} />
      </label>
    </div>
  )
}

export function SceneFields({ value, change }: FieldsProps<Scene>) {
  return (
    <div className="fields scene-fields">
      <label>Scene number
        <input required className="font-mono" value={value.number} placeholder="3A"
          onChange={event => change({ ...value, number: event.target.value })} />
      </label>
      <label>Scheduled time
        <input type="time" required value={value.time}
          onChange={event => change({ ...value, time: event.target.value })} />
      </label>
      <label>INT/EXT (optional)
        <select value={value.tag}
          onChange={event => change({ ...value, tag: event.target.value as Scene['tag'] })}>
          <option value="">None</option>
          <option>INT</option>
          <option>EXT</option>
        </select>
      </label>
      <label>Description
        <input required value={value.description} placeholder="Short scene description"
          onChange={event => change({ ...value, description: event.target.value })} />
      </label>
    </div>
  )
}
