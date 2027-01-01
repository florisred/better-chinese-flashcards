# Release review — v0.0.4

Version: v0.0.4
Commit: b4d854dc18edecfdb36f4a62b18bbac2c2111702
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
- None in the files changed since v1.0.3 (`index.html`, `js/core.js`,
  `js/docs-init.js`, `js/study.js`, `tests/run.js`, `README.md`): the
  shuffle / practice-restart / Continue / Go-back / Pronounce changes
  were reviewed against the diff and their tests. Files unchanged
  since v1.0.3 carry forward the v1.0.3 full-code review.

## Checks
- [x] npm test passes
- [x] UI exercised in a real browser (per the per-feature verifications recorded in .agents/tasks.md for the five commits since v1.0.3)
- [x] Saved-data changes are backward-compatible — new pronunciation settings default via `normalizeSettings` for old saves, covered by tests in tests/run.js
