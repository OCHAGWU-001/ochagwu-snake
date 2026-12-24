# OCHAGWU Snake 🐍

A polished, **fully offline** Snake game with levels, obstacles, golden bonus
fruit and a persistent high score — no account needed; free version supported by ads, Premium removes ads and unlocks extras.

**Author: Isaac Ochagwu Ijachi**

![OCHAGWU Snake screenshot](screenshot.png)

## Features

- **Levels** — every 5 apples you level up: the snake speeds up and new
  obstacle patterns appear (corner blocks, pillars, cross arms, diamond tips)
- **Golden bonus fruit** ⭐ — appears on level-up, worth **+50**, vanishes fast
- **Score, best, level and length** tracked live; best score saved on-device
- **Speed modes** — 🐢 Chill, 🐍 Normal or 🚀 Turbo, remembered between games
- **Walls or Wrap mode** — classic deadly walls, or wrap around the edges
- **Controls for everything** — arrow keys / WASD, swipe, or the on-screen
  D-pad; `Space`/`Enter` to start or pause, `P` to pause
- **Sound effects + haptic buzz** on eat/bonus/game-over (mutable with sound) and auto-pause when you switch apps
- Neon board with a gradient snake whose eyes follow its direction

## Run it

Open `index.html` in any browser — that's it. No build step, no dependencies.

An Android build (WebView wrapper, same offline app) lives in `android/`;
build it with `android/build-apk.sh` (needs JDK 17 + Android SDK platform 36 /
build-tools 36; set `BUNDLETOOL_JAR` to also emit the Play .aab).
Package: `com.isaac.ochagwusnake`, version 1.3 (versionCode 4), targetSdk 36,
minSdk 24, adaptive icon, no permissions. Default signing is the local DEBUG
keystore (direct install only, NOT Play-uploadable); set `SNAKE_KEYSTORE`,
`SNAKE_KS_PASS`, `SNAKE_KEY_ALIAS`, `SNAKE_KEY_PASS` for a release build with
Isaac's upload keystore, which is never committed.
Privacy policy: `PRIVACY.md`. Store listing / Data safety / content rating
drafts: `STORE-LISTING.md`. Assets in `store/`.

## Tests

```bash
node tests/test_core.js   # 33 tests for the pure game logic
```

All game rules (movement, collisions, levels, obstacles, bonus fruit) live in
`snake-core.js`, shared by the web UI, the Android app, the Windows build and
the Node tests — one core, so Android and Windows always play by identical
rules. The Android copy in `android/assets/` is refreshed from the root file
by `android/build-apk.sh`; the Windows build copies it in
`windows/build-windows.sh`.


## v1.3 (22 Dec 2026)
Christmas theme (Dec 1–27, auto-off Dec 28), levels 6–10 with new obstacles, named levels, level-up toast, golden gift bonus. By Isaac Ochagwu Ijachi.
