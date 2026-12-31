# tasks.md

## Done
- [x] Split `index.html` (150 KB, one script block) into markup + `css/app.css` + 9 classic scripts in `js/` (core, study, browse, add, decks, stats, io, xlsx, docs-init) — verbatim relocation, no code changes; tests now extract from `js/*.js`; `package.json` build files include `css/` + `js/`. Verified in browser over HTTP and `file://` (162 seeds, all tabs render).
- [x] Pre-commit baseline of uncommitted per-deck export/import + study panel work.
- [x] Docs page: separate **Docs tab** (`#view-docs`) documenting every feature (Study, scheduling, Browse, Add/Edit, Decks, Stats (15 panels), Import/Export, settings/storage, seeds, running, keyboard, internal function reference) + search filter.
- [x] Bugfix run: all 26 previously inventoried items fixed (XSS escaping + delegation, id sanitisation, corrupt-state backup, save warnings, session preservation, import/XLSX hardening, undo/rename, stats fixes, full backup export/restore); `npm test` added (17 checks).
- [x] Optional 3-sided study mode (Mode: 2-sided / 3-sided; Side 1–3 each one of Chinese/Pinyin/English, picking a used field swaps the two sides; progressive reveal, grades only on Side 3) + foldable Session setup (Hide/Show setup, persisted `setupCollapsed`). Verified in browser.
- [x] Electron storage: `data.json` in `userData` via preload IPC (atomic write, `.bak`, corrupt backup); localStorage fallback + one-time migration.
- [x] Optional due date for decks (exam deadline reminder).

## Next
- [ ] Verify macOS and Windows binaries via GitHub Actions (never built locally — host is Linux).
- [ ] Open an exported `.xlsx` in a real spreadsheet app (Excel / LibreOffice); only verified via Python `zipfile` and the in-app parser so far.
- [ ] End-to-end test import of an Excel file with a real `example_zh`/`example_en` header row.
- [ ] Audit seed data accuracy (162 cards spot-checked only).
- [ ] Keep the Docs tab in sync with any behaviour changes.
