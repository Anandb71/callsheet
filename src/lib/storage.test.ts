import { afterEach, describe, expect, it, vi } from 'vitest'
import { blankSheet, sampleSheet } from './sample'
import { loadSheet, saveSheet, STORAGE_KEY } from './storage'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('local sheet', () => {
  it('distinguishes a first visit from an intentionally blank sheet', () => {
    expect(loadSheet()).toBeNull()
    expect(saveSheet(blankSheet)).toBe(true)
    expect(loadSheet()).toEqual(blankSheet)
  })

  it('reloads all fields and overwrites the previous draft', () => {
    saveSheet(sampleSheet)
    expect(loadSheet()).toEqual(sampleSheet)
    const next = { ...sampleSheet, location: 'കൊച്ചി', cast: [] }
    saveSheet(next)
    expect(loadSheet()).toEqual(next)
  })

  it('ignores broken JSON without discarding the original', () => {
    localStorage.setItem(STORAGE_KEY, '{')
    expect(loadSheet()).toBeNull()
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{')
  })

  it('rejects malformed fields, invalid rows and duplicate identifiers', () => {
    const scene = sampleSheet.scenes[0]
    const member = sampleSheet.cast[0]
    for (const patch of [
      { day: 1 },
      { scenes: null },
      { scenes: [{ ...scene, tag: 'OUT' }] },
      { scenes: [scene, scene] },
      { cast: [null] },
      { cast: [{ ...member, notes: false }] },
      { cast: [{ ...member, id: '' }] },
    ]) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...sampleSheet, ...patch }))
      expect(loadSheet()).toBeNull()
    }
  })

  it('handles blocked reads and reports failed saves', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('Blocked') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Quota exceeded') })
    expect(loadSheet()).toBeNull()
    expect(saveSheet(sampleSheet)).toBe(false)
  })
})
