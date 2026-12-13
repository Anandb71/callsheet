import { env, pipeline, type TextGenerationPipeline } from '@huggingface/transformers'
import { buildPrompt } from './extract'

export type Command = { type: 'load', wasmOnly: boolean } | { type: 'extract', text: string }
export type Reply =
  | { type: 'loading', progress: number }
  | { type: 'ready' }
  | { type: 'result', output: string }
  | { type: 'retry-wasm' | 'failed' }

const model = 'HuggingFaceTB/SmolLM2-135M-Instruct'
env.allowLocalModels = false
env.useBrowserCache = true

// Use the runtime bundled by Vite instead of fetching it from jsDelivr.
const wasm = env.backends.onnx.wasm!
wasm.wasmPaths = undefined
if (!self.crossOriginIsolated) wasm.numThreads = 1

function send(message: Reply) {
  self.postMessage(message)
}

let generator: TextGenerationPipeline
let useGPU = false

self.onmessage = async ({ data }: MessageEvent<Command>) => {
  try {
    if (data.type === 'load') {
      useGPU = !data.wasmOnly && 'gpu' in navigator && !!navigator.gpu
      if (!useGPU) wasm.numThreads = 1
      let last = 0
      generator = await pipeline<'text-generation'>('text-generation', model, {
        dtype: 'q8',
        device: useGPU ? 'webgpu' : 'wasm',
        progress_callback(event) {
          if (event.status !== 'progress' || !event.file.endsWith('.onnx')) return
          // Some hosts omit Content-Length. Use the published q8 file size then.
          const total = Math.max(event.total, 137_147_981)
          const progress = Math.min(99, Math.floor(100 * event.loaded / total))
          if (progress > last) {
            last = progress
            send({ type: 'loading', progress })
          }
        },
      })
      send({ type: 'ready' })
      return
    }

    // Start the assistant response with a brace to steer the small model into JSON.
    const prompt = generator.tokenizer.apply_chat_template(buildPrompt(data.text), {
      tokenize: false, add_generation_prompt: true,
    })
    const [result] = await generator(prompt + '{', {
      add_special_tokens: false, return_full_text: false, do_sample: false, max_new_tokens: 384,
    })
    const text = !Array.isArray(result) && typeof result.generated_text === 'string'
      ? result.generated_text.trimStart() : ''
    // A model may also start over and emit its own opening brace.
    send({ type: 'result', output: text.startsWith('"') ? '{' + text : text })
  } catch {
    // Transformers.js v3 retains the first ONNX session promise, even on rejection.
    // Start WASM in a fresh worker so a failed WebGPU session cannot poison it.
    send({ type: useGPU ? 'retry-wasm' : 'failed' })
  }
}
