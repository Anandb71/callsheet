import { describe, expect, it } from 'vitest'
import { blankSheet, sampleSheet } from '../lib/sample'
import { sheetReducer } from './reducer'

describe('sheetReducer', () => {
  it('patches only supplied day fields without changing the previous sheet', () => {
    const previous = structuredClone(sampleSheet)
    const changes = { day: 'Day 3 of 3', generalCall: '05:30', parking: '' }
    const next = sheetReducer(previous, { type: 'updateDay', changes })
    expect(next).toEqual({ ...sampleSheet, ...changes })
    expect(previous).toEqual(sampleSheet)
  })

  it('appends, updates and removes a scene by ID even if numbers repeat', () => {
    const first = sampleSheet.scenes[0]
    const scene = { ...first, id: 'new' }
    const initial = { ...blankSheet, scenes: [first] }
    const added = sheetReducer(initial, { type: 'addScene', scene })
    const edited = { ...scene, time: '06:00', description: 'Pickup' }
    const updated = sheetReducer(added, { type: 'updateScene', scene: edited })
    const removed = sheetReducer(updated, { type: 'removeScene', id: first.id })
    expect(initial.scenes).toEqual([first])
    expect(added.scenes).toEqual([first, scene])
    expect(updated.scenes).toEqual([first, edited])
    expect(removed.scenes).toEqual([edited])
  })

  it('appends, updates and removes a cast call by ID even if names repeat', () => {
    const first = sampleSheet.cast[0]
    const member = { ...first, id: 'new' }
    const initial = { ...blankSheet, cast: [first] }
    const added = sheetReducer(initial, { type: 'addCast', member })
    const edited = { ...member, time: '15:30', notes: 'Costume change' }
    const updated = sheetReducer(added, { type: 'updateCast', member: edited })
    const removed = sheetReducer(updated, { type: 'removeCast', id: member.id })
    expect(initial.cast).toEqual([first])
    expect(added.cast).toEqual([first, member])
    expect(updated.cast).toEqual([first, edited])
    expect(removed.cast).toEqual([first])
  })

  it('ignores repeated adds with the same ID', () => {
    expect(sheetReducer(sampleSheet, { type: 'addCast', member: sampleSheet.cast[0] })).toEqual(sampleSheet)
    expect(sheetReducer(sampleSheet, { type: 'addScene', scene: sampleSheet.scenes[0] })).toEqual(sampleSheet)
  })

  it('can replace an entire sheet, including clearing all rows', () => {
    expect(sheetReducer(sampleSheet, { type: 'replace', sheet: blankSheet })).toEqual(blankSheet)
    expect(sheetReducer(blankSheet, { type: 'replace', sheet: sampleSheet })).toEqual(sampleSheet)
  })
})
