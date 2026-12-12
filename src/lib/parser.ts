import type { Sheet } from '../types'
import { blankSheet } from './sample'
import { normalizeTime } from './time'

export const messyExample = `Production: Low Tide
Day 2 of 3 • Sat 13 Mar 2027
Location: Fort Kochi, Old Ferry Jetty
Parking: Use the south gate. Vans only on the pier.
* General call 6:30am

CAST
• Cast: Maya Patel as Elena @ 6:45am — Blue jacket
- Joseph Mathew (Ravi) - 0730

SCENES
1. 7:30 AM Scene 3A - INT. KITCHEN - Elena packs a bag
2. Sc 14B • EXT. PIER - The last ferry leaves @ 14:00
3. 7.30pm Scene 15 - EXT. BEACH - Ravi lights a lantern

Can someone bring a spare umbrella?`

function trimEdges(text: string) {
  return text.replace(/^[\s•|,;:@–—-]+|[\s•|,;:@–—-]+$/g, '')
}

const months = 'january february march april may june july august september october november december'.split(' ')

// Treat a written weekday as a hint. Only the calendar date goes into the date input.
function parseDate(text: string): string {
  let iso = text.toLowerCase().replace(/^date\s*[:–—-]?\s*/, '')
    .replace(/^(mon|tue|wed|thu|fri|sat|sun)[a-z]*,?\s+/, '')
    .replace(/^([a-z]+) (\d{1,2}),? (\d{4})$/, '$2 $1 $3')
  const named = /^(\d{1,2}) ([a-z]{3,}) (\d{4})$/.exec(iso)
  if (named) {
    const [, day, name, year] = named
    const month = months.findIndex(month => month.startsWith(name)) + 1
    iso = [year, String(month).padStart(2, '0'), day.padStart(2, '0')].join('-')
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return ''
  const date = new Date(iso)
  return Number.isFinite(date.valueOf()) && date.toISOString().startsWith(iso) ? iso : ''
}

function readDetails(line: string, sheet: Sheet) {
  const field = /^(production(?: title)?|film|title|location|address|parking(?: note)?)\s*[:–—-]\s*(.+)$/i.exec(line)
  if (field) {
    const [, label, value] = field
    if (/location/i.test(label)) sheet.location = value
    else if (/address|parking/i.test(label)) sheet.parking = [sheet.parking, value].filter(Boolean).join(' · ')
    else sheet.title = value
    return true
  }

  const day = /\b(?:shoot )?day:?\s*(\d+)(?:\s*(?:of|\/)\s*(\d+))?\b/i.exec(line)
  const rest = day ? trimEdges(line.replace(day[0], '')) : line
  const date = parseDate(rest)
  if (rest && !date) return false
  if (date) sheet.date = date
  if (day) sheet.day = 'Day ' + day[1] + (day[2] ? ' of ' + day[2] : '')
  return true
}

const clock = /\b(?:\d{1,2}[:.]?\d{2}(?:\s*[ap]\.?m\.?)?|\d{1,2}\s*[ap]\.?m\.?)(?!\w)/i

function readEvent(line: string, sheet: Sheet) {
  // Remove the scene number first so a three digit number cannot become a time.
  const scene = /\bsc(?:ene)?\.?\s*[:#]?\s*(\d+[a-z]*)\b/i.exec(line)
  const text = scene ? line.replace(scene[0], '') : line
  const match = clock.exec(text)
  const time = match ? normalizeTime(match[0]) : ''
  if (time === null) return false
  const before = trimEdges(match ? text.slice(0, match.index).replace(/\bat\s*$/i, '') : text)
  const after = match ? trimEdges(text.slice(match.index + match[0].length)) : ''
  const body = [before, after].filter(Boolean).join(' ')

  if (scene) {
    const setting = /[(\[]?\b(int|ext)\b\.?[)\]]?/i.exec(body)
    const tag = setting?.[1].toUpperCase()
    sheet.scenes.push({
      id: 'scene-' + (sheet.scenes.length + 1),
      number: scene[1].toUpperCase(),
      description: setting ? trimEdges(body.replace(setting[0], '')) : body,
      tag: tag === 'INT' || tag === 'EXT' ? tag : '',
      time,
    })
    return true
  }

  if (/^(?:general call|crew call|call)(?: time)?$/i.test(body) && time) {
    sheet.generalCall = time
    return true
  }

  const castLabel = /^cast\b\s*[:–—-]?\s*/i
  const nameFirst = before.replace(castLabel, '')
  const person = nameFirst || after.replace(castLabel, '')
  const role = /^(.+?)\s*(?:\((.+?)\)|\s+(?:as|plays|playing)\s+(.+))$/i.exec(person)
  if (!person || (!role && !time)) return false
  if (!castLabel.test(body) && !(role && time)) return false
  sheet.cast.push({
    id: 'cast-' + (sheet.cast.length + 1),
    actor: role ? role[1].trim() : person,
    character: role ? (role[2] || role[3]).trim() : '',
    notes: nameFirst ? after : '',
    time,
  })
  return true
}

export function parseSchedule(text: string) {
  const sheet: Sheet = { ...blankSheet, scenes: [], cast: [] }
  const unparsed: string[] = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
      .replace(/\*/g, '')
      .replace(/^(?:[-•–—]|\d+[.)](?!\d))\s*/, '')
      .replace(/\s+/g, ' ').trim()
    if (!line || /^(?:cast(?: calls?)?|scenes?|scene schedule):?$/i.test(line)) continue
    if (!readDetails(line, sheet) && !readEvent(line, sheet)) unparsed.push(raw.trim())
  }
  return { sheet, unparsed }
}
