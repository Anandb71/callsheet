export const clock = /\b(?:\d{1,2}[:.]?\d{2}(?:\s*[ap]\.?m\.?)?|\d{1,2}\s*[ap]\.?m\.?)(?!\w)/i

/** Convert handwritten and 24 hour times into the value used by a time input. */
export function normalizeTime(value: string): string | null {
  const match = /^(\d{1,2})(?:[:.]?(\d{2}))?\s*([ap]\.?m\.?)?$/i.exec(value.trim())
  if (!match) return null

  const [, hours, minutes, period] = match
  if (!minutes && !period) return null
  if (minutes && Number(minutes) > 59) return null

  let hour = Number(hours)
  if (period) {
    if (hour < 1 || hour > 12) return null
    hour = (hour % 12) + (/^p/i.test(period) ? 12 : 0)
  } else if (hour > 23) {
    return null
  }

  return String(hour).padStart(2, '0') + ':' + (minutes ?? '00')
}

export function formatTime(value: string): string {
  return normalizeTime(value) ?? '—'
}

export function compareTimes(a: string, b: string): number {
  // Fixed width HH:mm sorts chronologically. Missing times follow the last minute.
  const left = normalizeTime(a) ?? '24:00'
  const right = normalizeTime(b) ?? '24:00'
  return left === right ? 0 : left < right ? -1 : 1
}
