# agents.md — Better Chinese Flashcards

## What this is
Web app split into `index.html` (markup only), `css/app.css`, and classic scripts in `js/` (`core`, `study`, `browse`, `add`, `decks`, `stats`, `io`, `xlsx`, `docs-init`), loaded in that order — they share one global scope, so load order matters. Electron shell: `main.js` + `preload.js` (IPC bridge, `window.store`). No build step, no dependencies. Storage: Electron writes `data.json` (atomic, `.bak` previous copy) in `app.getPath('userData')` via main-process IPC; plain-browser fallback is localStorage key `better-chinese-flashcards-v1` (migrated once into the file store on first Electron launch).

## Conventions
- Keep the app dependency-free: no npm packages for the page itself; Excel reading/writing is hand-written ZIP/XML.
- Never use `alert()` for user feedback; use the `…Msg` divs / header pills.
- Preserve stored data shape (`decks`, `cards`, `settings`, `log`, `sessions`, `session`). Migrate with `normalizeSettings` / load normalisation, not by dropping fields.
- Deck selection has one source of truth: `state.settings.selectedDecks` (`['all']` or ids; `[]` = none). Only the Decks page checkboxes write it; Study shows a read-only summary and a “Choose decks” link to Decks.
- Commit before and after a task when asked; keep tasks separated (docs vs bugfixing).
- Verify UI changes in a real browser before claiming they work.

## Docs
- User-facing documentation lives in the **Docs tab** (`#view-docs`) in `index.html`. Keep it updated when features change.
- Agent working docs live in `.agents/` (`agents.md`, `lessons.md`, `tasks.md`). Do not add personal names, email addresses, or local paths to tracked files.
