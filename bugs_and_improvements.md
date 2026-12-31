# Bugs & improvements — Better Chinese Flashcards

Status: **fixed in the 2026-12-31 debug/improvement run** (verified with `npm test` — 17 checks — and a real browser: flip/grade, XSS escaping, delete-undo, inline rename). All 26 items below were addressed; see `git log` for the commit. Two judgement calls: corrupt-state reseed happens automatically but keeps a `…-backup` copy and shows a warning (no confirmation gate, so a broken stored state cannot block first launch); deck/card deletion still asks `confirm()` first, then offers a 10-second Undo bar.

Severity guide: **High** = data loss / security / wrong data; **Medium** = confusing or silently wrong behaviour; **Low** = cosmetic / edge-case / polish.

---

## High

### 1. Unescaped user/imported content rendered as HTML (stored XSS surface)
- Where: `renderStudy` (example, notes, meanings), `renderBrowse`, `renderDecks`, `renderDeckChips`, `renderStats` card lists, import previews.
- Evidence: values such as `c.exampleZh`, `c.notes`, deck `name`, and `meaning` are interpolated into `innerHTML` without escaping. `escHtml` exists but is only used in a few Stats panels.
- Impact: a card imported from a hostile XLSX/JSON/CSV file (or a deck renamed with HTML) can inject markup/script into the page.
- Suggested fix: escape all user/imported strings at render time (reuse `escHtml`), and use `textContent` / DOM construction for values that are not already trusted.

### 2. Imported card `id` is trusted verbatim, then embedded in `onclick="editCard('…')"` / `deleteCard('…')`
- Where: `importCards` keeps `raw.id` if it is unique; `renderBrowse` / `renderStudy` embed `c.id` in inline handlers.
- Impact: an imported id containing a quote or markup breaks the handler and re-opens the XSS hole in #1. IDs from other tools should be treated as untrusted.
- Suggested fix: sanitise/rehash imported ids (or always generate `uid()`), and replace inline handlers with `data-id` + event delegation.

### 3. Corrupt / malformed stored state is silently replaced by seeds
- Where: `load()` — `JSON.parse` failure falls back to `seedState()` and immediately `save()`s it, overwriting whatever was in `localStorage`.
- Impact: one corrupted entry destroys all progress with no warning or backup. A parseable-but-wrong shape (e.g. `cards` not an array) is also accepted and crashes later instead of being repaired.
- Suggested fix: validate shape before accepting; on failure, keep a backup copy (`…-backup`), show a warning, and only reseed when the user confirms.

### 4. `save()` swallows all storage errors
- Where: `save()` wraps `localStorage.setItem` in a bare `catch` and only refreshes the header.
- Impact: quota errors / storage-full failures are invisible — the user keeps studying while nothing persists.
- Suggested fix: surface a persistent warning (header pill / toast), and retry/backup to a secondary key when quota fails.

---

## Medium

### 5. Session is lost on any queue rebuild
- Where: `buildQueue()` resets `state.session` to `{done:0, total, correct:0}`; it is called from Study chips, New/day changes, presets (via render only — no), `deleteCard`, `importCards`, and `add` submit.
- Impact: a half-finished session that is rebuilt (deck change, card added/deleted, import) is never recorded in `state.sessions`, so Sessions stats undercount real work.
- Suggested fix: record the previous session when it has `done > 0` before resetting, or make `buildQueue` preserve in-progress counters.

### 6. Browse includes archived decks; the queue and filters exclude them
- Where: `renderBrowse` builds rows from **all** cards (no archived filter), while `activeDecks()` / `fillDeckSelects()` / `buildQueue()` exclude archived decks.
- Impact: archived cards appear in Browse under “All decks” and in search, contradicting the documented “archived = hidden from every selection”. Status filter “Due” also includes new cards, unlike the queue’s due definition.
- Suggested fix: decide and document one rule — either filter Browse by active decks, or label archived rows distinctly.

### 7. Import fallback silently picks the first active deck
- Where: `importCards` — when destination is “file”, a card whose `deck`/`deckId` matches neither an existing deck nor (when `createDecks` is on) a named new deck falls back to `activeDecks()[0]`. The same happens for JSON cards with a `deckId` that does not exist.
- Impact: cards land in the wrong deck with no warning; the preview groups by `deckId`/`'(no deck)'` but the import result does not report this fallback.
- Suggested fix: skip unresolvable cards (and report the count), or ask the user to pick a destination deck in the preview.

### 8. XLSX import reads only the first sheet; column order breaks beyond column AA
- Where: `parseXLSX` takes `sheet1.xml` only. `parseSheetXML` orders columns by the sum of char codes of the letters (`A=65 … Z=90`), so `AZ` (155) sorts after `BA` (131) — wrong for sheets with >27 columns.
- Impact: multi-sheet workbooks silently lose sheets; very wide sheets misalign columns.
- Suggested fix: iterate all `sheetN.xml` files (or warn that only sheet 1 is used); compute column index in proper base-26.

### 9. CSV import does not strip a UTF-8 BOM
- Where: `parseCSV` treats the first row as headers verbatim. A BOM makes the first header `\ufeffsimplified`, so the `simplified` mapping is lost and cards are skipped/mis-mapped.
- Suggested fix: strip a leading BOM (and normalise header whitespace/case consistently).

### 10. Header-less XLSX rows are guessed from only three header names
- Where: `rowsToCards` decides “header present” only if a row contains `simplified`, `meaning` or `pinyin`. A header using only `traditional`/`deck`/`hsk` is treated as data and shifted by one row.
- Suggested fix: detect headers by a broader alias set, or use the XLSX header row by default and only fall back to positional when there is no recognisable header.

### 11. Tag round-trip loses spaces
- Where: export joins tags with a space (`tags.join(' ')`); `rowsToCards` / `parseCSV` split tag strings on `/[,\s]+/`.
- Impact: a tag like “daily life” exported then re-imported becomes two tags (“daily”, “life”). CSV tags with spaces are ambiguous by construction.
- Suggested fix: use a comma (or pipe) as the tag delimiter on both export and import, and document it.

### 12. HSK 1 seed description says “first 150 core words”, but only 80 cards are seeded
- Where: `SEED_DECKS` (`hs1`) vs `SEED_CARDS` (80 `hs1` entries; total 162).
- Impact: misleading metadata; users expect 150 cards.
- Suggested fix: correct the description, or add the missing cards.

### 13. Add form can crash when there are no decks
- Where: submit handler uses `fDeck.value || state.decks[0].id` — with zero decks and an empty select this throws.
- Impact: the app breaks instead of showing “create a deck first”.
- Suggested fix: guard `state.decks.length === 0` and surface a message.

### 14. Space/Enter on a focused button may flip twice
- Where: the `keydown` handler flips on Space/Enter whenever the target is not an input/textarea/select — including a focused **button**. The button’s own `click` (Flip) then fires too.
- Impact: one Space press can flip forward then back (verify in browser). `rate()` blurs only after grading, not before flipping.
- Suggested fix: exclude `BUTTON` targets in the key handler, or blur the Flip button before flipping.

### 15. Native `prompt`/`confirm` dialogs for rename/delete
- Where: `renameDeck`, `deleteDeck`, `deleteCard`.
- Impact: no inline editing, no undo, and native dialogs are inconsistent across desktop/web. Delete of a deck deletes all its cards with only a confirm.
- Suggested fix: inline rename field; confirm with a modal that offers undo; keep a trash/undo window for deletions.

### 16. Stats median is an upper median, not a true median
- Where: `medianOf` returns `sorted[Math.floor(len/2)]` — for even counts this is the upper of the two middle values.
- Impact: small bias in reported medians.
- Suggested fix: average the two middle values for even counts.

### 17. Unmarked pinyin is counted as neutral tone
- Where: `language` panel — a syllable with no tone mark defaults to tone 5 (“neutral”).
- Impact: plain pinyin (e.g. tone 1 written without a mark) is misclassified, skewing the tone distribution.
- Suggested fix: label unmarked syllables separately (“unmarked”) instead of folding them into neutral tone.

### 18. Legacy settings conversion is lossy
- Where: `normalizeSettings` — if both `showPinyinFront` and `showMeaningFront` were true, pinyin wins and the meaning choice is dropped.
- Impact: a migrated setting silently changes the front side.
- Suggested fix: preserve both as front main + extra, or document the precedence.

### 19. `newPerDay` input clamps `0` to 20, not 1
- Where: `newPerDay` change handler uses `parseInt(...) || 20` before `Math.max(1, …)`, so typing `0` becomes 20.
- Suggested fix: handle `0`/empty explicitly (`0` → 1 or reject).

---

## Low

### 20. Export JSON does not back up settings, review log, or sessions
- Where: `exportJSONPayload` exports decks + cards only.
- Impact: an export is not a full backup — restoring it loses settings, history and sessions.
- Suggested fix: add an optional “full backup” export including `settings`, `log` and `sessions`, with a matching restore path.

### 21. No automated tests
- Where: repo has no test suite; `package.json` has no test script.
- Impact: regressions (e.g. the previous “next card flips to back” bug) are caught only manually.
- Suggested fix: add a small harness (e.g. node-based assertions for `nextInterval`, `parseCSV`, `rowsToCards`) and a `npm test` script.

### 22. `speak()` always speaks Simplified
- Where: `speak(c)` uses `c.simplified` only, even in Traditional-only mode.
- Suggested fix: speak the script currently shown as main (or let the user pick).

### 23. Seed card fields and import `id` handling differ from the Docs promise
- Docs say imported `id` is kept if unique; that is true, but `importCards` does not validate that the id is a safe string (see #2). Documenting this in Docs is done; fixing is in #2.

### 24. `fillDeckSelects()` resets the Add-form deck choice on every call
- Where: `fillDeckSelects` always resets `fDeck` to the first deck. `editCard` re-sets it afterwards, but any other call (deck create/archive) silently changes the user’s in-progress selection.
- Suggested fix: preserve the current selection when it still exists.

### 25. `renderStudy` click flips only from front to back — there is no “unflip” gesture
- Where: click handler is `if(!state.flipped) flipCard()`.
- Impact: users who flip by mistake must grade or press the Flip button; the Docs state this, so this is a polish item, not a bug. Consider toggling on click.

### 26. Stats “All recorded days” range and `dayAgo` rely on the log’s first entry
- Where: `renderStats` range 0 uses `state.log[0]`; if the log is empty, it falls back to 30 days.
- Impact: harmless, but the label “All recorded days” can show 30 days when there is no history. Clarify the fallback in Docs or the UI.

---

## Notes on scope

- Everything above was found by reading the current `index.html` / `main.js` / `package.json` and the Docs pass. No code was changed for these items.
- Items #5, #14 and #26 should be **verified in the browser** before fixing.
- Fix order suggestion for the next session: #1–#4 (safety/data), then #5–#10 (data correctness), then the rest.
