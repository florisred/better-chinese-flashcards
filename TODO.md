# TODO.md

## Done (committed)
- [x] Single-file web app: study queue (due-first, new-per-day cap), Again/Hard/Good/Easy, Browse, Add/Edit, Decks, Stats, JSON/CSV import-export.
- [x] Live front/back settings (Chinese / Pinyin / English, main + extra field) applied to the current card.
- [x] Multi-deck study sessions: pick several decks (Decks view), study them together; Study page uses a compact single-deck dropdown + “Edit selection…” link.
- [x] Archive a deck (cards kept, hidden from all selections) / unarchive.
- [x] Excel (.xlsx) import/export, hand-written ZIP/XML reader/writer, deck column auto-creates decks.
- [x] Per-deck export/import: deck picker (combined or one file per deck), CSV/XLSX column selection, JSON progress/metadata toggles; import previews decks in the file and imports only selected ones, with destination (file decks vs one existing deck vs a new named deck), duplicate handling (skip/update/keep), and progress preservation.
- [x] Electron packaging + launchers for macOS/Linux/Windows; Linux AppImage + .deb built locally; CI matrix prepared.
- [x] Git repo on `main` (initial + Excel feature + flip fix).

## Unverified / open
- [ ] macOS and Windows binaries have never been built (host is Linux). Verify the GitHub Actions workflow actually produces artifacts, or build on a Mac/Windows machine.
- [ ] Exported `.xlsx` was verified with Python `zipfile` and the in-app parser, but not opened in real Excel / LibreOffice. Test in a real spreadsheet app once.
- [ ] Import of an Excel file with a real `example_zh`/`example_en` header row has not been end-to-end tested (only header-less / 5-column files).
- [ ] No automated test suite — verification is manual browser runs. Consider a small scripted check if the app grows.
- [ ] `dist/` artifacts are gitignored; decide whether release binaries should be published as GitHub Releases.
- [ ] Seed data accuracy (162 cards) was spot-checked, not fully audited. Review pinyin/script variants before adding more decks.
