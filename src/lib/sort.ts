import type { CastMember, Scene, Sheet } from '../types'
import { compareTimes } from './time'

export type TimelineEntry =
  | { kind: 'general'; time: string }
  | { kind: 'cast'; time: string; member: CastMember }
  | { kind: 'scene'; time: string; scene: Scene }

export function byTime<T extends { time: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => compareTimes(a.time, b.time))
}

export function buildTimeline(sheet: Sheet): TimelineEntry[] {
  // Stable sort keeps ties in this order, including input order within each group.
  const events: TimelineEntry[] = []
  if (sheet.generalCall.trim()) {
    events.push({ kind: 'general', time: sheet.generalCall })
  }
  for (const member of sheet.cast) {
    events.push({ kind: 'cast', time: member.time, member })
  }
  for (const scene of sheet.scenes) {
    events.push({ kind: 'scene', time: scene.time, scene })
  }
  return byTime(events)
}
