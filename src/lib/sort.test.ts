import { describe, expect, it } from 'vitest'
import type { CastMember, Scene, Sheet } from '../types'
import { buildTimeline, byTime } from './sort'

const blank: Sheet = {
  title: '', day: '', date: '', location: '', parking: '', generalCall: '', cast: [], scenes: [],
}
const member = (id: string, time: string): CastMember => ({
  id, time, actor: id, character: '', notes: '',
})
const scene = (id: string, time: string): Scene => ({
  id, time, number: id, tag: '', description: '',
})

describe('buildTimeline', () => {
  it('merges all events by time, even if someone is due before general call', () => {
    const sheet = {
      ...blank,
      generalCall: '06:30',
      cast: [member('Anna', '13:30'), member('Ben', '06:00')],
      scenes: [scene('2A', '7.30pm'), scene('1', '0730')],
    }
    expect(buildTimeline(sheet).map(({ kind, time }) => [kind, time])).toEqual([
      ['cast', '06:00'],
      ['general', '06:30'],
      ['scene', '0730'],
      ['cast', '13:30'],
      ['scene', '7.30pm'],
    ])
  })

  it('breaks ties by general, cast, scene, then input order', () => {
    const cast = [member('Zara', '07:30'), member('Ada', '7:30 AM')]
    const scenes = [scene('14B', '0730'), scene('1', '07:30')]
    expect(buildTimeline({ ...blank, generalCall: '7:30', cast, scenes })).toEqual([
      { kind: 'general', time: '7:30' },
      { kind: 'cast', time: '07:30', member: cast[0] },
      { kind: 'cast', time: '7:30 AM', member: cast[1] },
      { kind: 'scene', time: '0730', scene: scenes[0] },
      { kind: 'scene', time: '07:30', scene: scenes[1] },
    ])
  })

  it('omits an unset general call and keeps incomplete rows after timed rows', () => {
    expect(buildTimeline(blank)).toEqual([])
    const entries = buildTimeline({
      ...blank,
      cast: [member('Maya', '')],
      scenes: [scene('1', 'TBD'), scene('2', '23:59')],
    })
    expect(entries.map((entry) => entry.time)).toEqual(['23:59', '', 'TBD'])
  })
})

it('returns a sorted copy for each table and keeps input order intact', () => {
  const scenes = [scene('1', '13:30'), scene('2A', '6:00am'), scene('3', '0600')]
  expect(byTime(scenes).map((item) => item.number)).toEqual(['2A', '3', '1'])
  expect(scenes.map((item) => item.number)).toEqual(['1', '2A', '3'])
})
