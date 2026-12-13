import { afterEach, expect, it, vi } from 'vitest'
import { generate, watchLocalAI } from './client'
import { enhanceSheet } from './extract'
import { parseSchedule } from '../parser'
import type { Reply } from './worker'

class FakeWorker {
  static created: FakeWorker[] = []
  constructor() { FakeWorker.created.push(this) }
  postMessage = vi.fn()
  terminate = vi.fn()
  onmessage!: (event: { data: Reply }) => void
  onerror!: () => void
}

afterEach(() => {
  vi.unstubAllGlobals()
  FakeWorker.created = []
})

const notes = 'Location: Old Pier\nGeneral call 6am\nScene 5A'
const baseline = parseSchedule(notes).sheet

it('keeps the deterministic result when Worker is unavailable', async () => {
  vi.stubGlobal('Worker', undefined)
  const listener = vi.fn()
  const stop = watchLocalAI(listener)
  expect(listener).toHaveBeenCalledWith({ type: 'unsupported' })
  expect(enhanceSheet(baseline, await generate(notes), notes)).toBe(baseline)
  stop()
})

it('handles blocked worker construction', () => {
  vi.stubGlobal('Worker', class { constructor() { throw new Error('Blocked') } })
  const listener = vi.fn()
  const stop = watchLocalAI(listener)
  expect(listener).toHaveBeenLastCalledWith({ type: 'failed' })
  stop()
})

it('resolves in-flight work safely on a runtime error', async () => {
  vi.stubGlobal('Worker', FakeWorker)
  const listener = vi.fn()
  const stop = watchLocalAI(listener)
  const [worker] = FakeWorker.created
  worker.onmessage({ data: { type: 'ready' } })
  const output = generate(notes)
  worker.onerror()
  expect(enhanceSheet(baseline, await output, notes)).toBe(baseline)
  expect(listener).toHaveBeenLastCalledWith({ type: 'failed' })
  expect(worker.terminate).toHaveBeenCalled()
  stop()
})

it('shares a warm-up and retries a failed GPU request once in a fresh WASM worker', async () => {
  vi.stubGlobal('Worker', FakeWorker)
  const listener = vi.fn()
  watchLocalAI(listener)()
  const stop = watchLocalAI(listener)
  expect(FakeWorker.created).toHaveLength(1)
  const [gpu] = FakeWorker.created
  gpu.onmessage({ data: { type: 'ready' } })
  const output = generate(notes)
  gpu.onmessage({ data: { type: 'retry-wasm' } })
  expect(gpu.terminate).toHaveBeenCalled()
  const wasm = FakeWorker.created[1]
  expect(wasm.postMessage).toHaveBeenCalledWith({ type: 'load', wasmOnly: true })
  wasm.onmessage({ data: { type: 'ready' } })
  expect(wasm.postMessage).toHaveBeenLastCalledWith({ type: 'extract', text: notes })
  wasm.onmessage({ data: { type: 'result', output: '{}' } })
  expect(await output).toBe('{}')
  stop()
  wasm.onmessage({ data: { type: 'failed' } })
  expect(listener).toHaveBeenLastCalledWith({ type: 'ready' })
})
