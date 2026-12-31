# Better Chinese Flashcards

Flashcards for **simplified and traditional Chinese**, with spaced repetition (Anki-style), your own cards, and seeded HSK 1 / HSK 2 / common-phrase decks.

## Download

Download the latest release from [Releases](https://github.com/florisred/better-chinese-flashcards/releases) and use:

- **Windows:** the `.exe` installer (or the portable `.exe`)
- **Mac:** the `.dmg` (or `.zip`) — `arm64` for Apple Silicon, `x64` for Intel
- **Linux:** the `.deb` package, or the `.AppImage`

## Run it — no build needed

The app is plain files (`index.html`, `css/app.css`, `js/*.js`) with no build step. Open `index.html` in any browser, or:

```bash
python3 -m http.server 8000   # then open http://localhost:8000
```

Progress is stored in `localStorage` (per browser / per desktop install).

## Desktop apps (Mac, Linux, Windows)

One Electron codebase builds all three:

```bash
npm install
npm run build:mac    # macOS only: .dmg / .zip
npm run build:linux  # AppImage + .deb
npm run build:win    # Windows installer + portable .exe
npm start            # run the desktop app un-packaged
```

Or push to GitHub — `.github/workflows/build.yml` builds all three platforms on their native runners and uploads the artifacts.

**No-build launchers** (double-click, no install step):

- macOS: `macos/Better Chinese Flashcards.app` — double-click it.
- Linux: `linux/run.sh` (or `linux/install.sh` to install a menu entry in `~/.local/share` + `~/.local/share/applications`).
- Windows: `windows/run.bat` or `windows/run.ps1` (right-click → Run with PowerShell).

## Features

- Study queue: due cards first, then new cards capped per day; Again / Hard / Good / Easy with SM-2-style intervals shown before grading.
- Front display settings update live on the current card: show pinyin / meaning on the front, Simplified / Traditional / both.
- Add, edit, search, and import/export cards (JSON + CSV); create decks; stats (retention, streak, 14-day chart).
- Keyboard: `Space`/`Enter` flip, `1–4` grade, 🔊 pronunciation via speech synthesis.
- **Docs tab** in the app: short documentation for every feature (Study, scheduling, Browse, Decks, Stats, Import/Export, settings/storage, keyboard, internal functions).

## Repo

```bash
git clone <your-remote> Better-chinese-flashcards
```
