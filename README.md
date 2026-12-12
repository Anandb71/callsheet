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

Vitest covers time formats, sorting, parsing, storage, sharing and reducer changes. Testing Library exercises the rendered sheet, preview and shared view.

## How it’s organized

| File | Job |
| --- | --- |
| `src/App.tsx` | Switch views and keep shared data separate from the local sheet |
| `src/types.ts`, `src/state/reducer.ts` | Define the sheet and apply edits |
| `src/components/` | Render the schedule, forms, toolbar and dialogs |
| `src/lib/time.ts`, `sort.ts` | Normalize times and build the run of show |
| `src/lib/parser.ts`, `import.ts` | Read plain text and merge the preview |
| `src/lib/sample.ts`, `storage.ts`, `share.ts` | Supply the sample, save locally and encode links |
| `src/index.css`, `editor.css`, `print.css` | Style the screen, editor and paper copy |

## Design notes

The timeline puts general call first in a tie, followed by cast, then scenes. Within each group, input order wins. Missing or invalid times go last. Inter and IBM Plex Mono ship with the app. Red marks general call. Print uses the two tables and drops the duplicate timeline so a typical day fits on A4 or Letter.

## Parser rules

Paste one item per line. Bullets and numbering are optional. The parser recognizes production, day, date, location, parking and general call labels. Dates can be ISO or written like `14 Mar 2027`. The calendar date takes precedence over a pasted weekday.

Use `Scene 3A` or `Sc 14B` with an optional INT or EXT. Cast lines can use `Maya Patel as Elena` or `Maya Patel (Elena)`. Times include `7:30 AM`, `7.30pm`, `0730` and `14:00`.

Review unmatched lines and expand any row to correct it. **Merge** updates filled day details and appends rows. **Replace** uses only the preview. Parsing stays in the browser.

## Share link format

`#sheet=` holds the full sheet as JSON compressed with `lz-string` using `compressToEncodedURIComponent`. Anyone with the link can read that snapshot. Later edits need a new link. **Save a copy** replaces the local sheet and clears the fragment.

## AI tools used

Built with Codex (GPT-6.3 Astra), then reviewed and hand-fixed.
