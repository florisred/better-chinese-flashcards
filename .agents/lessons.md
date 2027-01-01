# lessons.md — pitfalls learned the hard way

Add one line per lesson, newest first. Do not turn this into a changelog.

## 2027-01-01 — speechSynthesis voices arrive late, and .seg handlers assume data-side
- `getVoices()` may return [] until `voiceschanged` fires, so populate the voice select on both events and cache the list; never assume a zh voice exists — fall back to `zh-CN`/`zh-TW` by script and warn. The generic `.seg` click/sync handlers dereference `seg.dataset.side`, so a side-less seg (pronunciation speed) must be guarded in both places or it throws / gets reset.

## 2027-01-01 — Restart session rebuilt an empty queue
- `buildQueue()` recomputes due + new, so right after a session it is always empty (graded cards are no longer due, today's new cap is spent) — Restart looked dead. Restart now repeats the previous queue as a `practice` pass (`restartSession()`/`dedupeQueue()`), and `rate()` skips `gradeCard()`/logging while `practice` is true, so a repeat cannot re-schedule or double-count cards.

## 2026-12-31 — 3-sided mode: keep the permutation, swap on pick
- Disabling already-used fields on Side 1–3 made reordering awkward (changing one side alone was impossible). Instead, picking a field used by another side swaps the two sides, so `side1/side2/side3` always stay a permutation of Chinese/Pinyin/English; `normalizeSettings` repairs duplicates the same way. Study state is now `stage` (0..maxStage) rather than a `flipped` boolean — grades only on the final stage.
- Session setup folds via `setupCollapsed` + `.study-panel.collapsed .study-body{display:none}`; the summary and Hide/Show toggle stay visible.

## 2026-12-31 — Per-deck export/import
- Export now takes a deck picker + combined/separate mode + column toggles; import previews the file's decks and imports only the ticked ones. Duplicate detection is simplified+deck only — requiring matching `meaning` too let changed-meaning rows through as duplicates. Progress-off JSON must strip `state` explicitly (`{...c}` still carries it); blob URLs are revoked after 500 ms, so browser tests must capture the Blob, not fetch the href.

## 2026-12-31 — Study panel: one panel, exclusive sides, chips
- Replaced the flex row of mismatched boxes + dropdown + Decks-tab detour with one “Session setup” grid: deck chips on Study, segmented Front/Back controls, global Script, presets. `Main`/`Also show` can never be equal — the duplicate option is disabled and changing Main to the current Also-show resets it to None; legacy duplicates are coerced in `normalizeSettings`.
- Verified in browser: disabled-state flips correctly, chip toggle rebuilds the queue (HSK 2 off → 103 new total), presets set all four fields and re-render the current card.

## 2026-12-31 — Stats page died silently: top-level null listener
- A top-level `getElementById('editSelectionBtn').addEventListener` on a button that does not exist threw, killing the whole script — function declarations were hoisted so `renderStats` existed, but every `let` after the throw (e.g. `statsWired`) was uninitialized and stats rendered empty. Guard optional listeners with `?.`, and wrap `localStorage` access in `load()`/`save()` (a throwing `setItem` on first seed also killed the script).
- Stats now records grade-level log fields (`again/hard/good/easy`) and completed sessions (`state.sessions`) going forward; older log entries only had `reviews`/`correct`, so grade mix for those days must be shown as unavailable, not invented.

## 2026-12-31 — Compact Study picker + deck archiving
- With many decks the Study checkbox list became unwieldy. Study now has a single dropdown (All decks / one deck) plus an “Edit selection…” button to the Decks tab, where the multi-deck checkboxes live.
- Archiving (`archived` flag) hides a deck from every selection (Study dropdown, Decks checkboxes, Browse/Add filters, queue pool) but keeps its cards; unarchiving restores it. “All” means all *active* decks.

## 2026-12-31 — Multi-deck selection was buggy
- The “All decks” checkbox dominated: unchecking one deck while All was checked did nothing (handler saw `all` among checked boxes and reset to `['all']`), and Decks-view changes never rebuilt the queue, so Study kept the old selection.
- Fix: individual checkboxes are authoritative; “All” only *selects* all when checked (unchecking it keeps individual state). One `setSelectedDecks()` normalizes a full set to `['all']`, and every change rebuilds the queue immediately. An empty selection means “no decks selected”, not “all”.

## 2026-12-31 — Next card flipped to the back after grading
- Cause: grade buttons contain a `<small>` interval label. Clicking it bubbled to the card's click-to-flip listener *after* `rate()` had reset `flipped=false`, flipping the next card to the back. The listener only checked `tagName !== 'BUTTON'`.
- Fix: use `!e.target.closest('button')`, and `blur()` the focused grade button in `rate()` so a following Space press cannot re-trigger it.

## 2026-12-31 — .xlsx import/export is hand-written, no library
- ZIP writer bug: EOCD fields were written at wrong offsets (`setUint32(10, centralSize)` / `setUint32(14, offset)`) and the central-directory local-header offset at 38 instead of 42. Fixed offsets: EOCD size at 12, offset at 16; central local offset at 42.
- Deflate: ZIP uses raw deflate, not zlib — use `DecompressionStream('deflate-raw')`, and iterate the stream with `for await` (a `Response(stream)` wrapper failed in this Chrome).
- Writer must include `r="A1"` cell refs, or the reader collapses every cell into column `''`.
- Verified: stored roundtrip, a real deflated shared-strings file, and Python `zipfile` reading the export.

## 2026-12-31 — Front-display settings must be live
- Toggling pinyin/meaning/script only changed the *next* card. Fix: `applyFrontSettings()` unflips (`flipped=false`) and re-renders the current card; `newPerDay` rebuilds the queue. Same pattern now used for the configurable front/back fields.

## 2026-12-30 — `alert()` blocked automated verification
- A blocking `alert('Saved.')` hung the browser test for 30s. All feedback is now inline (`#formMsg`). Never reintroduce `alert()`.

## 2026-12-30 — Electron install / build gotchas
- `npm install` blocked the Electron postinstall; run `node node_modules/electron/install.js` (or `npm install-scripts approve electron`). The cached `electron-v32.3.3-linux-x64.zip` had to be unzipped manually into `node_modules/electron/dist` + `path.txt`.
- `electron-builder` needs an `author` object and Linux `maintainer`/`description` in `package.json` (no `homepage`/email needed — verified by a Linux build after removing both).
- Only Linux was built locally; macOS/Windows depend on the GitHub Actions matrix. Say plainly which artifacts were actually built.

## General
- Rebuilding `<select>` option lists silently resets values if you compare with `prev in opts` (string vs array) — use `opts.some(d => d.id === prev)` and restore each select's own prior value.
- Inline `onclick` handlers embedding user text break on quotes — use `data-*` + delegation (see `data-speak`).
- Seed counts from pattern greps (e.g. 139 `['hs`) are not authoritative; the browser showed 162 cards.
