import type { Command, Reply } from './worker'

export type AIStatus =
  | { type: 'loading', progress: number }
  | { type: 'ready' | 'running' | 'unsupported' | 'failed' }

type Listener = (status: AIStatus) => void
const listeners = new Set<Listener>()
let status: AIStatus = { type: 'loading', progress: 0 }
let worker: Worker | undefined
let pending: { text: string, resolve: (output: string) => void } | undefined
let timeout: number

function setStatus(next: AIStatus) {
  status = next
  window.clearTimeout(timeout)
  if (next.type === 'loading' || next.type === 'running') {
    timeout = window.setTimeout(fail, 180_000)
  }
  listeners.forEach(listener => listener(next))
}

function fail() {
  worker?.terminate()
  worker = undefined
  pending?.resolve('')
  pending = undefined
  setStatus({ type: 'failed' })
}

function send(command: Command) {
  try {
    worker!.postMessage(command)
  } catch {
    fail()
  }
}

function start(wasmOnly = false) {
  if (typeof Worker === 'undefined') {
    setStatus({ type: 'unsupported' })
    return
  }
  setStatus({ type: 'loading', progress: 0 })
  try {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.onerror = worker.onmessageerror = fail
    worker.onmessage = ({ data }: MessageEvent<Reply>) => {
      switch (data.type) {
        case 'loading':
          setStatus(data)
          break
        case 'ready':
          if (pending) {
            setStatus({ type: 'running' })
            send({ type: 'extract', text: pending.text })
          } else setStatus(data)
          break
        case 'result':
          pending?.resolve(data.output)
          pending = undefined
          setStatus({ type: 'ready' })
          break
        case 'retry-wasm':
          worker?.terminate()
          start(true)
          break
        case 'failed':
          fail()
      }
    }
    send({ type: 'load', wasmOnly })
  } catch {
    fail()
  }
}

async function cacheSite() {
  try {
    await navigator.serviceWorker?.register('./offline.js')
  } catch {
    // Storage can be blocked independently of worker support.
  }
}

// Share one model across opens, including React StrictMode's second effect.
export function watchLocalAI(listener: Listener) {
  if (import.meta.env.PROD && !worker) void cacheSite()
  listeners.add(listener)
  if (worker) listener(status)
  else start()
  return () => { listeners.delete(listener) }
}

export function generate(text: string): Promise<string> {
  if (!worker || status.type !== 'ready') return Promise.resolve('')
  return new Promise(resolve => {
    pending = { text, resolve }
    setStatus({ type: 'running' })
    send({ type: 'extract', text })
  })
}
