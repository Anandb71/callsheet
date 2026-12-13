import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './',
  worker: { format: 'es' },
  // Keep ONNX's import.meta.url next to its WASM binary in development.
  optimizeDeps: { exclude: ['@huggingface/transformers', 'onnxruntime-web'] },
  plugins: [react(), tailwindcss(), {
    name: 'offline-assets',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const files = [...Object.keys(bundle), 'slate.svg', 'ferry.svg']
      this.emitFile({
        type: 'asset',
        fileName: 'offline.js',
        source: `const files = ${JSON.stringify(files)}\n` + readFileSync('src/offline.js', 'utf8'),
      })
    },
  }],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
  },
})
