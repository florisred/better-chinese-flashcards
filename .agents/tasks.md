# tasks.md

## Done
- [x] Go back button: undoes the last grade after a misclick (`captureGradeUndo` snapshot before `rate()`, `applyGradeUndo` restores card state, session counts, today's log entry and completed-session record; queue position restored and the card returns on its final side for re-grading). Button on the card and on the “Done for now” screen, plus Backspace/U. Cleared on `buildQueue()`/`restartSession()`. Verified in browser: Again → Go back restored 1 of 20, Good → Backspace restored it.
- [x] Pronunciation: best-Mandarin-voice picking (local/enhanced/zh-CN ranked, explicit voice choice, speed Slow/Normal/Faster, optional example sentence, P shortcut, Speaking… state + no-Mandarin-voice warning). Old saves default to Automatic/0.95/example-on via normalizeSettings.
- [x] Continue after the daily lesson: “Continue with more cards” on the Done screen starts a fresh real session ignoring the new-per-day cap (`buildQueue(true)` / `newBatchSize()`), drawing the next batch of up to `newPerDay` new cards plus due cards; grades schedule/log normally and the button reappears after each extra batch until no new/due cards remain. `maybeRebuildQueue()` no longer rebuilds a finished same-day session into an empty queue, so the Done screen survives tab switches. Verified in browser (cap 2 → introduced 4, two sessions recorded).
- [x] Randomised study order: `buildQueue()` and `restartSession()` now Fisher–Yates shuffle the combined due + new queue (`shuffleQueue()`, injectable RNG for tests) instead of due-date / creation order, reshuffled on every build and restart. Docs updated.
- [x] Release gate: `tools/release-check.js` + `npm run release:check` / `release:template` + CI tag gate. No release without a committed, ticked `.agents/release-review.md` for the exact version/commit, a clean tree, syntax/test/forbidden-pattern/id/script-order checks. First full-code review found and fixed 6 bugs: secondary-save fallback never read back, malformed saved data reseeded over progress (now `sanitizeLoadedState`/`acceptParsed`), `SEED_DECKS` aliasing, backup preview accepted files restore rejected, Stats “Most due” mutated by largest-deck sort, Add/Edit reported “Saved.” for a stale edit / archived-deck fallback.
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
