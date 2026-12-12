import type { Sheet } from '../types'

export function newId() {
  return crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)
}

// A paste can use the same row IDs as an earlier import.
export function mergeSheet(current: Sheet, incoming: Sheet): Sheet {
  return {
    title: incoming.title || current.title,
    day: incoming.day || current.day,
    date: incoming.date || current.date,
    location: incoming.location || current.location,
    parking: incoming.parking || current.parking,
    generalCall: incoming.generalCall || current.generalCall,
    cast: [...current.cast, ...incoming.cast.map(member => ({ ...member, id: newId() }))],
    scenes: [...current.scenes, ...incoming.scenes.map(scene => ({ ...scene, id: newId() }))],
  }
}
