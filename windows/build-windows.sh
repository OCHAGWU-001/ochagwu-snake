#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
ROOT=".."
mkdir -p resources/icons
cp "$ROOT/index.html" resources/index.html
cp "$ROOT/style.css" resources/style.css
cp "$ROOT/app.js" resources/app.js
cp "$ROOT/snake-core.js" resources/snake-core.js
cp "$ROOT/android/res/mipmap-xxxhdpi/ic_launcher.png" resources/icons/appIcon.png
cp "$ROOT/android/res/mipmap-xxxhdpi/ic_launcher.png" resources/icons/trayIcon.png
if [ ! -d node_modules ]; then npm install --no-audit --no-fund; fi
./node_modules/.bin/neu build --release --embed-resources
ls -lh dist/
