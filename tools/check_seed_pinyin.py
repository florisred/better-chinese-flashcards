#!/usr/bin/env python3
"""Compare SEED_CARDS pinyin in js/core.js against CC-CEDICT.

Downloads CC-CEDICT (ZIP) from cc-cedict.org if no cached copy exists,
converts its tone-number pinyin to tone marks, ignores spaces and
capitalisation, and accepts any reading listed for the simplified form.
Words absent from CC-CEDICT are listed separately from mismatches.

Usage:
    python3 tools/check_seed_pinyin.py [--cedict PATH] [--core PATH]
    python3 tools/check_seed_pinyin.py --strict   # exit 1 if any mismatch

Cache: ~/.cache/better-chinese-flashcards/cedict_ts.u8 (not committed).
CC-CEDICT: https://cc-cedict.org/editor/editor_export_cedict.php?c=zip
(CC-BY-SA 4.0, via MDBG.)
"""

import argparse
import io
import sys
import urllib.request
import zipfile
from pathlib import Path

DOWNLOAD_URL = "https://cc-cedict.org/editor/editor_export_cedict.php?c=zip"
DEFAULT_CORE = Path(__file__).resolve().parent.parent / "js" / "core.js"
CACHE_PATH = Path.home() / ".cache" / "better-chinese-flashcards" / "cedict_ts.u8"

TONE_MARKS = {
    "a": "āáǎà",
    "e": "ēéěè",
    "i": "īíǐì",
    "o": "ōóǒò",
    "u": "ūúǔù",
    "ü": "ǖǘǚǜ",
}
VOWELS = set("aeiouü")
# Tone-mark placement: a > o > e first; then "iu" marks u and "ui" marks i
# (liu -> liú, gui/shui -> gúi/shuí); otherwise the remaining vowel.


def parse_js_strings(line: str) -> list[str]:
    """Extract single-quoted JS string literals from one SEED_CARDS line."""
    out, i = [], 0
    while i < len(line):
        if line[i] != "'":
            i += 1
            continue
        i += 1
        buf = []
        while i < len(line) and line[i] != "'":
            if line[i] == "\\" and i + 1 < len(line):
                nxt = line[i + 1]
                buf.append({"n": "\n", "t": "\t", "r": "\r"}.get(nxt, nxt))
                i += 2
            else:
                buf.append(line[i])
                i += 1
        i += 1  # closing quote
        out.append("".join(buf))
    return out


def parse_seed_cards(core_path: Path) -> list[tuple[str, str]]:
    """Return [(simplified, pinyin), ...] from SEED_CARDS."""
    text = core_path.read_text(encoding="utf-8")
    start = text.index("const SEED_CARDS=[")
    cards: list[tuple[str, str]] = []
    for line in text[start:].splitlines()[1:]:
        if line.strip().startswith("];"):
            break
        if not line.lstrip().startswith("["):
            continue
        fields = parse_js_strings(line)
        if len(fields) >= 4:
            cards.append((fields[1], fields[3]))
    if not cards:
        raise SystemExit(f"no SEED_CARDS parsed from {core_path}")
    return cards


def tone_number_to_marks(pinyin: str) -> str:
    """Convert e.g. 'ni2nai3' / 'lu:4' to 'niúnǎi' / 'lǔ'."""
    s = pinyin.replace(" ", "").replace("u:", "ü")
    out: list[str] = []
    syllable = ""
    for ch in s:
        if ch.isdigit():
            tone = int(ch)
            if 1 <= tone <= 4:
                target = None
                for vowel in "aoe":
                    if vowel in syllable:
                        target = vowel
                        break
                if target is None and "iu" in syllable:
                    target = "u"
                elif target is None and "ui" in syllable:
                    target = "i"
                if target is None:
                    for c in syllable:
                        if c in VOWELS:
                            target = c
                            break
                if target:
                    idx = syllable.index(target)
                    syllable = syllable[:idx] + TONE_MARKS[target][tone - 1] + syllable[idx + 1:]
            # tone 5 (neutral) / 0: no mark
            out.append(syllable)
            syllable = ""
        else:
            syllable += ch
    if syllable:
        out.append(syllable)
    return "".join(out)


def normalize(pinyin: str) -> str:
    """Ignore spaces, capitalisation and hyphens."""
    return pinyin.lower().replace(" ", "").replace("-", "")


def download_cedict(cache_path: Path) -> Path:
    if cache_path.exists() and cache_path.stat().st_size > 0:
        return cache_path
    print(f"Downloading CC-CEDICT from {DOWNLOAD_URL} ...")
    try:
        with urllib.request.urlopen(DOWNLOAD_URL, timeout=120) as resp:
            data = resp.read()
    except Exception as exc:
        raise SystemExit(f"Could not download CC-CEDICT: {exc}") from exc
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as zf:
            member = next(
                (n for n in zf.namelist() if n.endswith((".u8", ".txt"))),
                zf.namelist()[0],
            )
            content = zf.read(member)
    except Exception as exc:
        raise SystemExit(f"Downloaded file is not a readable ZIP: {exc}") from exc
    cache_path.parent.mkdir(parents=True, exist_ok=True)
    cache_path.write_bytes(content)
    print(f"Cached {member} -> {cache_path}")
    return cache_path


def load_dictionary(cedict_path: Path) -> dict[str, set[str]]:
    """Map simplified form -> set of normalised tone-mark readings."""
    readings: dict[str, set[str]] = {}
    for line in cedict_path.read_text(encoding="utf-8").splitlines():
        if not line or line.startswith("#"):
            continue
        parts = line.split(" ", 2)
        if len(parts) < 3 or not parts[2].startswith("["):
            continue
        simp = parts[1]
        raw = parts[2][1:].split("]", 1)[0]
        readings.setdefault(simp, set()).add(normalize(tone_number_to_marks(raw)))
    return readings


def main() -> int:
    ap = argparse.ArgumentParser(description="Check seed pinyin against CC-CEDICT.")
    ap.add_argument("--cedict", type=Path, default=None,
                    help="local CC-CEDICT .u8/.txt file (skips download)")
    ap.add_argument("--core", type=Path, default=DEFAULT_CORE,
                    help="js/core.js to check")
    ap.add_argument("--strict", action="store_true",
                    help="exit 1 if any mismatch is found")
    args = ap.parse_args()

    cards = parse_seed_cards(args.core)
    cedict_path = args.cedict if args.cedict else download_cedict(CACHE_PATH)
    if not cedict_path.exists():
        raise SystemExit(f"CC-CEDICT file not found: {cedict_path}")
    dictionary = load_dictionary(cedict_path)

    ok, mismatches, missing = 0, [], []
    for simp, pinyin in cards:
        if simp not in dictionary:
            missing.append((simp, pinyin))
        elif normalize(pinyin) in dictionary[simp]:
            ok += 1
        else:
            mismatches.append((simp, pinyin, sorted(dictionary[simp])))

    print(f"Checked {len(cards)} seed cards against CC-CEDICT ({cedict_path})")
    print(f"OK (matches a listed reading): {ok}")
    print(f"Mismatches: {len(mismatches)}")
    print(f"Not in CC-CEDICT (listed separately): {len(missing)}")
    print()
    print("== MISMATCHES (seed pinyin not among CC-CEDICT readings) ==")
    for simp, pinyin, readings in mismatches:
        print(f"{simp}: seed={pinyin}  CC-CEDICT={', '.join(readings)}")
    print()
    print("== NOT IN CC-CEDICT ==")
    for simp, pinyin in missing:
        print(f"{simp}: seed={pinyin}")
    return 1 if args.strict and mismatches else 0


if __name__ == "__main__":
    sys.exit(main())
