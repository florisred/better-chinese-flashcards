#!/bin/sh
# Open the app in the default browser (no build needed).
DIR="$(cd "$(dirname "$0")/.." && pwd)"
xdg-open "$DIR/index.html" || python3 -m http.server 8000 --directory "$DIR" &
