# Better Chinese Flashcards

Better Chinese Flashcards is a flashcard app for learning Chinese in simplified and traditional script, with Pinyin and English meanings. It is for people learning Chinese words, and it brings cards back after waits that grow when you remember them. Pinyin writes Chinese sounds with Latin letters.

## Download

Go to the [releases page](https://github.com/florisred/better-chinese-flashcards/releases) and download a file for your computer.

| Computer | File to choose |
|---|---|
| Mac with an M-series chip | The `.dmg` file with `arm64` in its name. |
| Intel Mac | The `.dmg` file with `x64` in its name. |
| Windows | The file with `Setup` in its name installs the app. The other `.exe` file runs without installing. |
| Linux | A file ending in `.AppImage` |

Linux also has a `.deb` file. This page uses the AppImage steps.

These apps are not signed. A signed app has a maker identity that the computer can check. Without signing, Windows and Mac may show a warning. Follow the steps for your computer.

### Windows

If Windows warns you about the file, choose **More info**, then choose **Run anyway**.

### Mac

1. Move the app to Applications and try to open it once.
2. Open System Settings, then Privacy & Security, scroll down and choose **Open Anyway**.
3. If macOS still says the app is damaged, open a terminal, type this command, and press Enter:

```bash
xattr -cr "/Applications/Better Chinese Flashcards.app"
```

A terminal is a window where you type commands.

### Linux

Open a terminal, type `chmod +x`, a space, and the name of the downloaded file, then press Enter. The command tells the computer that the file may run.

## Your first session

1. Open the app. The first start loads three starter decks: HSK 1, HSK 2, and Common phrases. They have 162 cards in total.
2. Stay on the **Study** tab. Open **Settings** to change **Front side**, **Back side**, **Script**, or **New / day**. To study only some decks, go to the **Decks** tab and tick the decks there.
3. Choose **Flip card**, or press Space or Enter, to see the back of the card.
4. Choose **Again**, **Hard**, **Good**, or **Easy**. Each button shows how many days until the card comes back.
5. Repeat until the app says **Done for now**.
6. Choose **Restart session** to start another session, or choose another tab.

## What the four grades mean

Spaced repetition means the app shows a card again after a wait, and the wait grows when you remember it. A missed card comes back sooner.

| Grade | What it means | When the card comes back |
|---|---|---|
| Again | You did not remember the card. A new card counts as 1 lapse, with ease unchanged. A card you have seen before adds 1 lapse and lowers ease by 0.2 (minimum 1.3). An already failed card keeps its lapse count and ease. | Again in this session, then in 1 day. The next due time is now, so it stays due until remembered. |
| Hard | You remembered it, but it took effort. | A new card comes back in 1 day. A card you have seen before comes back a bit longer than last time, and at least 1 day longer. |
| Good | You remembered it. | A new card comes back in 1 day. A card you have seen before comes back after a longer wait than Hard, based on earlier answers. The button shows the exact number of days. |
| Easy | You remembered it with little effort. | A new card comes back in 4 days. A card you have seen before comes back longer than Good, and at least 1 day longer than Good would give. The button shows the exact number of days. |

Hard, Good and Easy due times are set to 04:00 local time, counting from the study day that starts at 04:00.

## Features

- Starter decks: HSK 1 with 80 cards, HSK 2 with 59 cards, and Common phrases with 23 cards.
- Card layouts: **2-sided** and **3-sided** modes. Choose the **Main** field and an **Also show** field for each side, or choose a **Card layout**.
- Script and sound: choose **Both**, **Simplified**, or **Traditional**. The **Pronounce** button reads the card aloud.
- Daily limit: due cards come first, then new cards. The default **New / day** value is 20.
- Your own cards and decks: add and edit cards, create decks, search cards in **Browse**, rename decks, and archive decks.
- Import and export: import Excel, CSV, or JSON files, export Excel, CSV, or JSON files, and download a full backup. Preview a file before import.
- Statistics: the **Stats** tab shows retention, due cards, habits, sessions, per-deck results, and results by HSK level.
- Keyboard and theme: press Space or Enter to flip a card, and press 1, 2, 3, or 4 to grade it. Press Backspace or U (or use **Go back**) to undo the last grade after a misclick. The header button switches Dark mode and Light mode.
- In-app guide: the **Docs** tab has a searchable guide to the app.
- Deck due date: set an optional due date as a reminder for a deck. It does not change the card schedule.

## Adding your own words

### Add one card

1. Choose the **Add card** tab.
2. Fill in **Simplified** and **Meaning (English)**. Both fields are required. Add **Traditional**, **Pinyin**, **Deck**, **HSK level**, **Tags**, an example sentence, and **Notes** if you want. Traditional is auto-filled from Simplified if you leave it blank.
3. Choose **Save card**.
4. Go to the **Study** tab. The new card enters the queue.

### Import many cards

1. Choose the **Import / Export** tab.
2. Choose **Import Excel (.xlsx)** or **Import CSV**. Choose a file, or paste CSV text, then choose **Preview**.
3. Tick the decks you want in the preview, then choose **Import selected decks**.
4. Use **Import options** at the top to choose the destination deck, what to do with duplicates, and whether to keep review progress from the file.

For Excel, the first row is the header row. Recognised columns are `simplified`, `traditional`, `pinyin`, `meaning`, `deck`, `hsk`, `tags`, `example_zh`, `example_en`, and `notes`. If the file has a `deck` column and **Create decks named in file** is ticked, missing decks are created.

For CSV, use this column order:

| Simplified | Traditional | Pinyin | Meaning | Deck | HSK level |
|---|---|---|---|---|---|
| 你好 | 你好 | nǐ hǎo | hello | HSK 1 | 1 |
| 谢谢 | 謝謝 | xièxie | thank you | Common phrases | 1 |

You can add `tags`, `example_zh`, `example_en`, and `notes` columns after the HSK level.

## Your progress

The desktop app saves progress automatically in a file called `data.json` in the app data folder for your user account. The previous version is kept as `data.json.bak`. The browser version saves progress in browser storage. Browser storage is storage inside the browser, and it is separate from the desktop app.

Make a full backup:

1. Choose the **Import / Export** tab.
2. Choose **Download full backup (settings + history)**. The file is called `chinese-flashcards-full-backup.json`. It includes decks, cards, settings, review history, and session history.

Restore a full backup:

1. Choose the **Import / Export** tab.
2. In **Import JSON**, choose the backup file, then choose **Preview**.
3. Choose **Import selected decks** and confirm. The current decks, cards, settings, review history, and session history are replaced.

Updates keep your progress because progress is saved separately from the app program. The browser version and the desktop app keep separate progress. Do not expect cards and grades from one to appear in the other.

## For developers

Run the desktop app:

```bash
npm install
npm start
```

`npm start` runs Electron. Opening `index.html` in a browser also runs the app, with no build step.

Run the tests:

```bash
npm test
```

Build desktop apps:

```bash
npm run build:mac
npm run build:win
npm run build:linux
npm run build:all
npm run dist
```

The workflow in `.github/workflows/build.yml` runs `npm install` and `npm test`, then builds one platform on its own runner and uploads the files in `dist/`.

### Releasing

A release always starts with a full-code bug review. Read every shipped file, fix what you find, then record the review and check it:

```bash
npm run release:template   # creates .agents/release-review.md with every file unchecked
# read every file, tick each box, fill in reviewer/date/commit, commit it
npm run release:check      # syntax, tests, id/order/version checks + attestation
npm run build:all         # only after release:check passes
```

Tagging a `v*` version runs the same gate in CI before any build, so a release without a committed, ticked review file fails.

Main folders and files:

- `index.html` contains the page and the tabs.
- `css/app.css` contains the styles.
- `js/` contains the app logic: `core.js`, `study.js`, `browse.js`, `add.js`, `decks.js`, `stats.js`, `io.js`, `xlsx.js`, and `docs-init.js`.
- `main.js` creates the desktop window and saves progress in `data.json`.
- `preload.js` connects the page to the storage used by `main.js`.
- `tests/run.js` contains the tests.
- `assets/icon.png` is the app icon.
