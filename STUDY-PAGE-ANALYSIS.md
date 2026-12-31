# Study page — analysis and redesign plan

Written before building. This records what is wrong, why, and the design that
replaces it, so the change can be reviewed against intent rather than taste.

## 1. What the Study page does today

`index.html` lines 91–117 (markup) and 513–621 (behaviour):

1. **Deck choice** — a single `<select id="studyDeckSelect">` (All decks /
   one deck), plus an “Edit selection…” button that switches to the Decks tab,
   where the authoritative multi-deck checkboxes live.
2. **Front side** — `Main` select (`chinese` / `pinyin` / `english`) and
   `Also show` select (`none` + the same three).
3. **Back side** — same pair of selects, plus an unlabelled `scriptPref`
   select (Simplified + Traditional / Simplified only / Traditional only)
   stuffed into the Back box.
4. **Loose controls** — `New / day` number input and a `Rebuild queue`
   button sitting outside any card, in the same flex row.
5. The flashcard, progress bar and `queueInfo` text below.

Rendering uses `renderSide(c, primary, extra)` (line 548): the extra field is
rendered only when `extra !== primary`.

## 2. Problems found

### 2.1 “Main” and “Also show” are not exclusive

The two selects are independent. Nothing stops `Main = English` and
`Also show = English`. The duplicate is then silently dropped by the
`extra !== primary` guard in `renderSide`, so the user sees a control that
claims to show something that is not shown. The same flaw exists on both
sides. `setSide` (lines 607–615) only repairs *front-main vs back-main*
equality, by silently flipping the other side's main to `chinese`/`english`;
it never repairs an extra that equals its own main.

### 2.2 The front/back “different mains” rule is a hidden side-effect

Choosing a main on one side can silently change the other side's main.
That is a surprise: the user picks one thing and another control moves.
It also makes the two sides' choices non-independent, which is exactly the
“weird” behaviour reported.

### 2.3 Deck selection has two homes

The Study dropdown can express All / one deck / a frozen “custom” multi-deck
option (which is a no-op when chosen — see `renderStudyDeckSelect`, lines
455–473), while the real multi-deck choice lives in the Decks tab. The user
must leave Study to change a Study setting, and the Study dropdown gives no
counts, no due/new breakdown, and no indication of which decks are in the
session. `selectedDeck` (singular) is also maintained alongside
`selectedDecks` (plural) in `setSelectedDecks` — duplicated state that can
drift.

### 2.4 Uneven, unfinished layout

The toolbar is one flex row mixing three `cardbox` elements of different
widths (`flex:1` on the first, auto on the rest), inline `style="width:auto"`
selects, a bare number input and a bare button. There is no shared grid, so
the parts look like different sizes by construction. The `scriptPref` select
has no label and belongs to neither side: it affects *every* Chinese
rendering on either side.

### 2.5 No presets, no preview, no guardrails

There is no way to switch the whole card layout in one action
(e.g. “Chinese → English” vs “Pinyin → Chinese”), and no indication of what
the current settings will look like before flipping. Empty deck selection
shows only a queue line, not a clear empty state in the picker.

## 3. Design chosen

Keep the data model — `frontField`, `frontExtra`, `backField`, `backExtra`,
`script`, `newPerDay`, `selectedDecks` — so existing saved state still
works. Change only how it is presented and constrained:

1. **One “Session setup” panel** instead of a flex row of mismatched boxes:
   a single `cardbox` containing a 2-column grid (stacking under 700px).
   Every section has the same heading style, same control height, full-width
   controls. Nothing loose outside the panel.

2. **Decks as toggle chips on the Study page itself** (All + one chip per
   active deck, with card counts). Clicking toggles that deck; clicking All
   selects all active decks. The Decks tab keeps its checkboxes, but both
   read/write the same `selectedDecks` through `setSelectedDecks`, so there
   is one source of truth. A live summary line shows selected decks, due
   count and new count. The dropdown, “Edit selection…” button and the dead
   “custom” option are removed.

3. **Front / Back as segmented controls, not selects.** Each side has:
   - *Main*: exactly one of Chinese / Pinyin / English.
   - *Also show*: None / Chinese / Pinyin / English, where the option equal
     to Main is **disabled** — duplication becomes impossible in the UI,
     not silently dropped at render time. Changing Main to a value currently
     used as Also show resets that Also show to None and updates the UI.
   - Front and back mains are now independent: no silent cross-side swap.

4. **Script is a global control**, labelled “Chinese script”, with three
   segments (Simplified + Traditional / Simplified only / Traditional only),
   placed with the limits, because it applies to Chinese on either side.

5. **Presets** — one row of buttons that set both sides at once:
   “Chinese → English”, “Pinyin → Chinese”, “English → Chinese”,
   “Chinese → Pinyin + English”. They are shortcuts over the same four
   settings, not a separate mode.

6. **Limits row**: `New / day` as a proper labelled field plus the
   `Rebuild queue` button inside the panel. Changing New/day still rebuilds
   the queue immediately.

7. **Normalise legacy state on load**: if a stored `frontExtra`/`backExtra`
   equals its own main, coerce it to `none` in `normalizeSettings`, so old
   saved states cannot carry the duplication forward.

## 4. What deliberately stays the same

- Queue algorithm (`buildQueue`: due-first, new-per-day cap), grading,
  flip behaviour, keyboard shortcuts, Decks-tab checkboxes and archiving.
- The four settings keys and their values — no storage migration.
- `renderSide` still guards `extra !== primary` as a belt-and-braces check,
  but the UI now makes the guard unreachable.

## 5. Verification plan

- Load the page in a real browser; confirm the panel renders as a uniform
  grid, chips toggle, and the queue updates.
- Check exclusivity: pick Main = English, confirm “Also show: English”
  is disabled; change Main to the current Also-show value, confirm the
  extra resets to None and the current card re-renders.
- Check presets set all four controls and the card flips correctly.
- Check deck chips: All → individual toggle → empty selection shows the
  empty queue state; Decks tab checkboxes agree with the chip state.
- Run `git diff` review; keep the pre-existing uncommitted Import fix
  untouched.
