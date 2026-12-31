# agents.md — Better Chinese Flashcards

## What this is
Single-file web app (`index.html`) + Electron shell (`main.js`). No build step for the web version. Storage key: `better-chinese-flashcards-v1`.

## Conventions
- Keep the app dependency-free: no npm packages for the page itself; Excel reading/writing is hand-written ZIP/XML.
- Never use `alert()` for user feedback; use the `…Msg` divs / header pills.
- Preserve stored data shape (`decks`, `cards`, `settings`, `log`, `sessions`, `session`). Migrate with `normalizeSettings` / load normalisation, not by dropping fields.
- Deck selection has one source of truth: `state.settings.selectedDecks` (`['all']` or ids; `[]` = none). Study chips and Decks checkboxes both write it.
- Commit before and after a task when asked; keep tasks separated (docs vs bugfixing).
- Verify UI changes in a real browser before claiming they work.

## Docs
- User-facing documentation lives in the **Docs tab** (`#view-docs`) in `index.html`. Keep it updated when features change.
- Known issues go in `bugs_and_improvements.md` — do not fix them during a docs pass.
