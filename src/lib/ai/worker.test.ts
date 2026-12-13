import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Command } from './worker'

const { env, pipeline } = vi.hoisted(() => ({
  env: { backends: { onnx: { wasm: {} } } },
  pipeline: vi.fn(),
}))
vi.mock('@huggingface/transformers', () => ({ env, pipeline }))

const postMessage = vi.fn()

beforeEach(async () => {
  vi.resetModules()
  vi.clearAllMocks()
  vi.stubGlobal('self', { crossOriginIsolated: false, postMessage })
  await import('./worker')
})

afterEach(() => { vi.unstubAllGlobals() })

async function send(data: Command) {
  await self.onmessage!(new MessageEvent('message', { data }))
}

it('uses one thread on Pages, reports progress for weights only and returns the generated JSON', async () => {
  vi.stubGlobal('navigator', {})
  const generate = Object.assign(vi.fn().mockResolvedValue([{ generated_text: '"location":"Old pier"}' }]), {
    tokenizer: { apply_chat_template: vi.fn().mockReturnValue('chat') },
  })
  pipeline.mockImplementationOnce(async (_task, _model, options) => {
    options.progress_callback({ status: 'progress', file: 'config.json', loaded: 800, total: 800 })
    options.progress_callback({ status: 'progress', file: 'onnx/model_quantized.onnx', loaded: 70_000_000, total: 137_147_981 })
    return generate
  })
  await send({ type: 'load', wasmOnly: false })
  expect(env).toMatchObject({
    allowLocalModels: false, useBrowserCache: true,
    backends: { onnx: { wasm: { numThreads: 1 } } },
  })
  expect(pipeline).toHaveBeenCalledWith('text-generation', 'HuggingFaceTB/SmolLM2-135M-Instruct',
    expect.objectContaining({ dtype: 'q8', device: 'wasm' }))
  expect(postMessage.mock.calls).toEqual([[{ type: 'loading', progress: 51 }], [{ type: 'ready' }]])
  await send({ type: 'extract', text: 'Meet at the Old pier' })
  expect(generate).toHaveBeenCalledWith('chat{', expect.objectContaining({ do_sample: false, return_full_text: false }))
  expect(postMessage).toHaveBeenLastCalledWith({ type: 'result', output: '{"location":"Old pier"}' })
})

it('requests a fresh WASM worker if WebGPU fails and reports failure if WASM also fails', async () => {
  vi.stubGlobal('navigator', { gpu: {} })
  pipeline.mockRejectedValue(new Error('Session unavailable'))
  await send({ type: 'load', wasmOnly: false })
  expect(pipeline.mock.calls[0][2].device).toBe('webgpu')
  expect(postMessage).toHaveBeenLastCalledWith({ type: 'retry-wasm' })
  await send({ type: 'load', wasmOnly: true })
  expect(pipeline.mock.calls[1][2].device).toBe('wasm')
  expect(postMessage).toHaveBeenLastCalledWith({ type: 'failed' })
})
