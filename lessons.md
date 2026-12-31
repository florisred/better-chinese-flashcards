# lessons.md — pitfalls learned the hard way

Add one line per lesson, newest first. Do not turn this into a changelog.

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
- `electron-builder` needs an `author` object, `homepage`, and Linux `maintainer`/`description` in `package.json` — otherwise the build fails before packaging.
- Only Linux was built locally; macOS/Windows depend on the GitHub Actions matrix. Say plainly which artifacts were actually built.

## General
- Rebuilding `<select>` option lists silently resets values if you compare with `prev in opts` (string vs array) — use `opts.some(d => d.id === prev)` and restore each select's own prior value.
- Inline `onclick` handlers embedding user text break on quotes — use `data-*` + delegation (see `data-speak`).
- Seed counts from pattern greps (e.g. 139 `['hs`) are not authoritative; the browser showed 162 cards.
