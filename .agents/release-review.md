# Release review — v1.0.3

Version: v1.0.3
Commit: 1e8a1cd9527df0c8f0784ba8822eee7e90a2d96c
Reviewer: Floris
Date: 2027-01-01

Read every file below and look for bugs. Tick each file only after
reading it. Fix bugs found before signing; record them under
"Bugs found". Then commit this file and run `npm run release:check`.

## Files reviewed
- [x] .github/workflows/build.yml
- [x] assets/icon.png
- [x] css/app.css
- [x] index.html
- [x] js/add.js
- [x] js/browse.js
- [x] js/core.js
- [x] js/decks.js
- [x] js/docs-init.js
- [x] js/io.js
- [x] js/stats.js
- [x] js/study.js
- [x] js/xlsx.js
- [x] main.js
- [x] package.json
- [x] preload.js
- [x] tests/run.js
- [x] tools/adhoc-sign.js
- [x] tools/release-check.js

## Bugs found
- Secondary-save fallback was written but never read back — `loadSecondaryState()` now reads it.
- Malformed-but-parseable saved data reseeded over progress and crashed renderers — `sanitizeLoadedState`/`acceptParsed` now repair it.
- `SEED_DECKS` was aliased, not copied — seed state now copies deck objects.
- Backup preview accepted files `restoreBackup` would reject — preview now uses `validateBackup`.
- Stats “Most due” sort mutated the due-sorted rows — now sorts a copy.
- Add/Edit reported “Saved.” for a stale edit and fell back to an archived deck — now reports the failure and skips archived decks.
All fixed in commit 91bf348 (release gate + review findings).

## Checks
- [x] npm test passes
- [x] Release gate (syntax, ids, script order, version) passes
- [x] Saved-data handling backward-compatible — sanitisation tests added in tests/run.js; no stored-format change in 1.0.3
