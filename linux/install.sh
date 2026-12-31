#!/bin/sh
# Install into ~/.local/share and add a desktop menu entry.
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$HOME/.local/share/better-chinese-flashcards"
mkdir -p "$DEST" "$HOME/.local/share/applications"
cp "$ROOT/index.html" "$DEST/index.html"
rm -rf "$DEST/css" "$DEST/js"
cp -r "$ROOT/css" "$DEST/css"
cp -r "$ROOT/js" "$DEST/js"
cp "$ROOT/assets/icon.png" "$DEST/icon.png" 2>/dev/null || true
cat > "$HOME/.local/share/applications/better-chinese-flashcards.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=Better Chinese Flashcards
Exec=xdg-open $DEST/index.html
Icon=$DEST/icon.png
Categories=Education;
Terminal=false
EOF
echo "Installed. Menu entry: $HOME/.local/share/applications/better-chinese-flashcards.desktop"
