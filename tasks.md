# tasks.md

## Done
- [x] Pre-commit baseline of uncommitted per-deck export/import + study panel work.
- [x] Docs page: separate **Docs tab** (`#view-docs`) documenting every feature (Study, scheduling, Browse, Add/Edit, Decks, Stats (15 panels), Import/Export, settings/storage, seeds, running, keyboard, internal function reference) + search filter.
- [x] `bugs_and_improvements.md`: inventory only, no fixes (High: XSS, imported-id injection, corrupt-state reseed, silent save failures; Medium/Low: session loss on rebuild, archived-deck inconsistency, import fallbacks, XLSX limits, BOM, tags, etc.).

## Next (separate bugfixing chat)
- [ ] Verify and fix the High items in `bugs_and_improvements.md` first (#1–#4), then Medium/Low in order.
- [ ] Add tests (`npm test`) for `nextInterval`, `parseCSV`, `rowsToCards` before/while fixing.
- [ ] Keep the Docs tab in sync with any behaviour changes.
