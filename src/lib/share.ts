import LZString from 'lz-string'
import type { Sheet } from '../types'
import { isSheet } from './storage'

const prefix = '#sheet='

export function encodeSheet(sheet: Sheet): string {
  return prefix + LZString.compressToEncodedURIComponent(JSON.stringify(sheet))
}

export function decodeSheet(hash: string): Sheet | null {
  if (!hash.startsWith(prefix)) return null
  try {
    const payload = hash.slice(prefix.length)
    const json = LZString.decompressFromEncodedURIComponent(payload)
    // The decoder can silently ignore a damaged suffix.
    if (!json || LZString.compressToEncodedURIComponent(json) !== payload) return null
    const sheet: unknown = JSON.parse(json)
    return isSheet(sheet) ? sheet : null
  } catch {
    return null
  }
}
