# tasks.md

## Done
- [x] Split `index.html` (150 KB, one script block) into markup + `css/app.css` + 9 classic scripts in `js/` (core, study, browse, add, decks, stats, io, xlsx, docs-init) — verbatim relocation, no code changes; tests now extract from `js/*.js`; `package.json` build files include `css/` + `js/`. Verified in browser over HTTP and `file://` (162 seeds, all tabs render).
- [x] Pre-commit baseline of uncommitted per-deck export/import + study panel work.
- [x] Docs page: separate **Docs tab** (`#view-docs`) documenting every feature (Study, scheduling, Browse, Add/Edit, Decks, Stats (15 panels), Import/Export, settings/storage, seeds, running, keyboard, internal function reference) + search filter.
- [x] `bugs_and_improvements.md`: inventory only, no fixes (High: XSS, imported-id injection, corrupt-state reseed, silent save failures; Medium/Low: session loss on rebuild, archived-deck inconsistency, import fallbacks, XLSX limits, BOM, tags, etc.).
- [x] Optional 3-sided study mode (Mode: 2-sided / 3-sided; Side 1–3 each one of Chinese/Pinyin/English, picking a used field swaps the two sides; progressive reveal, grades only on Side 3) + foldable Session setup (Hide/Show setup, persisted `setupCollapsed`). Verified in browser.

## Next (separate bugfixing chat)
- [ ] Verify and fix the High items in `bugs_and_improvements.md` first (#1–#4), then Medium/Low in order.
- [ ] Add tests (`npm test`) for `nextInterval`, `parseCSV`, `rowsToCards` before/while fixing.
- [ ] Keep the Docs tab in sync with any behaviour changes.
