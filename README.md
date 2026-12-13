Live demo: https://anandb71.github.io/callsheet/

# Callsheet

## What it is

A call sheet for one day of filming. Open the sample, *The Last Ferry*, or choose **New Blank Sheet** from the three dot menu. Edit the day, add cast and scenes, then switch to **Sheet** to see the whole schedule. The browser keeps one editable sheet in localStorage.

## Run it

Use Node 22.12 or newer and npm.

```sh
npm install
npm run dev
```

`npm run build` checks TypeScript and writes the static site to `dist/`. Use `npm run preview` to check that build locally. Vite uses a relative base so the site can live in a subfolder.

## Test it

```sh
npm test
```

Vitest covers time formats, sorting, parsing, storage, sharing, reducer changes, local AI extraction and worker fallback. Testing Library exercises the rendered sheet, paste dialog and shared view. Tests use fixtures and mocks and never download weights.

## How it’s organized

| File | Job |
| --- | --- |
| `src/App.tsx` | Switch views and keep shared data separate from the local sheet |
| `src/types.ts`, `src/state/reducer.ts` | Define the sheet and apply edits |
| `src/components/` | Render the schedule, forms, toolbar and dialogs |
| `src/lib/time.ts`, `sort.ts` | Normalize times and build the run of show |
| `src/lib/parser.ts`, `import.ts` | Read plain text and merge the preview |
| `src/lib/ai/` | Run the model in a worker, validate suggestions and fill gaps in the preview |
| `src/offline.js`, `vite.config.ts` | Cache the production app and runtime under the site's relative base |
| `src/lib/sample.ts`, `storage.ts`, `share.ts` | Supply the sample, save locally and encode links |
| `src/index.css`, `editor.css`, `print.css` | Style the screen, editor and paper copy |

## Design notes

The timeline puts general call first in a tie, followed by cast, then scenes. Within each group, input order wins. Missing or invalid times go last. Inter and IBM Plex Mono ship with the app. Red marks general call. Print uses the two tables and drops the duplicate timeline so a typical day fits on A4 or Letter.

## Parser rules

Paste one item per line. Bullets and numbering are optional. The parser recognizes production, day, date, location, parking and general call labels. Dates can be ISO or written like `14 Mar 2027`. The calendar date takes precedence over a pasted weekday.

Use `Scene 3A` or `Sc 14B` with an optional INT or EXT. Cast lines can use `Maya Patel as Elena` or `Maya Patel (Elena)`. Times include `7:30 AM`, `7.30pm`, `0730` and `14:00`.

Review unmatched lines and expand any row to correct it. **Merge** updates filled day details and appends rows. **Replace** uses only the preview. Parsing stays in the browser.

## Local AI in Paste Plain Text

Opening the dialog starts a background download on first use. The line parser previews the entire paste immediately. For a casual message like “Everyone at West Pier by 6am, Maya in at 7am for wardrobe, shooting #3B outside at 9am”, choose **Enhance with local AI** once the model is ready. No API key is needed. The browser requests model files from Hugging Face. Your notes stay on your device.

The helper runs [HuggingFaceTB/SmolLM2-135M-Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct/tree/main/onnx) with Transformers.js v3 and ONNX Runtime Web in a module worker. The 135M model keeps the download manageable. Its `q8` file (`onnx/model_quantized.onnx`, about 137 MB) is smaller than its 182 MB `q4` file and works without the half-precision support needed by some GPU models. Allow for the tokenizer and the bundled WebAssembly runtime too (about 22 MB of WASM before transfer compression). The worker tries WebGPU where available and falls back to single-threaded WASM. GitHub Pages needs no extra isolation headers.

**Offline use** requires a first online load. Open the paste dialog and let the model and site finish caching. Transformers.js uses the browser Cache API for model files. On the production build a service worker also caches the app, AI worker and WASM for offline reloads at the same URL. Use HTTPS or localhost. Private browsing, storage limits, cleared or evicted caches and app updates can require another online load. The ready badge means the loaded model can run offline in this tab. If the browser, download or inference fails, the standard parser and editable preview still work.

**Review suggestions before applying.** This small model works best with short English notes. It reads up to 2,400 characters and generates at most 384 tokens. It can omit rows, confuse people or assign the wrong time. The helper checks the first JSON object against the notes, normalizes times, fills empty fields and matches existing rows by actor name or scene number. Check repeated calls especially. Invalid or incomplete JSON leaves the preview unchanged. Editing the text or preview during generation discards the pending suggestions. **Restore earlier preview** returns to the snapshot taken before enhancement, including undoing subsequent edits.

## Share link format

`#sheet=` holds the full sheet as JSON compressed with `lz-string` using `compressToEncodedURIComponent`. Anyone with the link can read that snapshot. Later edits need a new link. **Save a copy** replaces the local sheet and clears the fragment.

## AI tools used

The original app was built with Codex (GPT-6.3 Astra), then reviewed and hand-fixed. OpenAI Codex implemented the local AI helper, tests and documentation. The in-browser model is SmolLM2, separate from the coding assistant.
