import type { Sheet } from '../types'

export const STORAGE_KEY = 'paulyjr.callsheet.v1'

function hasStrings(value: unknown, ...keys: string[]): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false
  return keys.every(key => typeof Reflect.get(value, key) === 'string')
}

function uniqueIds(rows: Record<string, unknown>[]) {
  const ids = rows.map(row => row.id)
  return ids.every(id => typeof id === 'string' && id.trim()) && new Set(ids).size === ids.length
}

// Both browser storage and shared links can contain arbitrary JSON.
export function isSheet(value: unknown): value is Sheet {
  if (!hasStrings(value, 'title', 'day', 'date', 'location', 'parking', 'generalCall')) return false
  const { scenes, cast } = value
  return (
    Array.isArray(scenes) &&
    scenes.every(scene =>
      hasStrings(scene, 'number', 'time', 'description') &&
      (scene.tag === '' || scene.tag === 'INT' || scene.tag === 'EXT')
    ) &&
    uniqueIds(scenes) &&
    Array.isArray(cast) &&
    cast.every(member => hasStrings(member, 'actor', 'character', 'time', 'notes')) &&
    uniqueIds(cast)
  )
}

export function loadSheet(): Sheet | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const sheet: unknown = JSON.parse(raw)
    return isSheet(sheet) ? sheet : null
  } catch {
    return null
  }
}

export function saveSheet(sheet: Sheet): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sheet))
    return true
  } catch {
    return false
  }
}
