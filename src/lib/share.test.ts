import { describe, expect, it } from 'vitest'
import LZString from 'lz-string'
import { blankSheet, sampleSheet } from './sample'
import { decodeSheet, encodeSheet } from './share'

describe('share links', () => {
  it('stores the complete sheet as compressed JSON in a URL fragment', () => {
    const sheet = {
      ...sampleSheet,
      title: 'അവസാന ബോട്ട് • 朝霧 🎬',
      parking: 'Café #2 & Pier + Dock\nகாலை',
    }
    const link = new URL('https://example.org/shoot/' + encodeSheet(sheet))
    expect(link.hash).toMatch(/^#sheet=[a-zA-Z0-9+$-]+$/)
    const raw = LZString.decompressFromEncodedURIComponent(link.hash.slice('#sheet='.length))
    expect(JSON.parse(raw)).toEqual(sheet)
    expect(decodeSheet(link.hash)).toEqual(sheet)
  })

  it('preserves an intentionally empty sheet', () => {
    expect(decodeSheet(encodeSheet(blankSheet))).toEqual(blankSheet)
  })

  it('rejects missing, unrelated, damaged and truncated links', () => {
    const valid = encodeSheet(sampleSheet)
    for (const hash of ['', '#sheet=', '#scene=1', '#sheet=???', valid + 'A', valid.slice(0, -1)]) {
      expect(decodeSheet(hash)).toBeNull()
    }
  })

  it('rejects invalid JSON and incomplete sheet data after decompression', () => {
    for (const input of ['{', 'null', '{"title":"Missing fields"}', JSON.stringify({ ...sampleSheet, cast: [{}] })]) {
      expect(decodeSheet('#sheet=' + LZString.compressToEncodedURIComponent(input))).toBeNull()
    }
  })
})
