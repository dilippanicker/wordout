# Wordout

A free, open-source word puzzle game for Android. No ads, no accounts, no tracking.

[<img src="https://raw.githubusercontent.com/dilippanicker/wordout/main/docs/img/google-play-badge.png" alt="Get it on Google Play" height="56">](https://play.google.com/store/apps/details?id=com.dilippanicker.wordout) [![Play in browser](https://img.shields.io/badge/Play-in%20browser-5BA75A?style=for-the-badge)](https://dilippanicker.github.io/wordout/play/)

## Download

**[⬇ Download latest APK](https://github.com/dilippanicker/wordout/releases/latest/download/wordout.apk)**

Built automatically on every release via GitHub Actions.

Also on [itch.io](https://onglipo.itch.io/wordout) — play in browser or download the Android APK there instead.

## Features

- **Daily Word** — three puzzles per day (🐣 Easy / 💪 Hard / 💀 Extreme), each with a unique word. Win Easy to unlock Hard; win Hard to unlock Extreme. Independent streaks per difficulty.
- **Practice mode** — unlimited games, any board count, any difficulty; a win moves you on to the next difficulty and board count, and your current board is saved when you close the app
- **Multi-board mode** — solve 2, 3, 4, 6, or 8 words simultaneously; every guess applies to all boards at once
  - 2-out (7 guesses), 3-out (8 guesses), 4-out (9 guesses), 6-out (11 guesses), 8-out (13 guesses)
  - Use **◄ ►** arrows in the header to switch between board counts
- **Three difficulty levels**
  - 🐣 Easy — no constraints
  - 💪 Hard — revealed hints must be used in all future guesses
  - 💀 Extreme — limited guesses (count depends on board count)
- **American and British English** word lists
- **Color blind mode** — high-contrast orange and blue
- **Dark / light theme**
- **Stats tracking** with guess distribution per game mode
- **Share results** as emoji grid (daily games only — everyone plays the same word)
- **Win / lose animations** with haptic feedback
- **Haptic feedback** on correct guesses, wrong guesses, and wins
- **Tap any tile to clear rightward** — cursor lands at tapped position
- **Swap ⏎ and ⌫ positions** option for the on-screen keyboard
- Confirms before abandoning an in-progress game
- No ads, no accounts, no tracking

## Screen Layout

- **Header** — language flag, difficulty, theme, board count arrows, new game, settings, help
- **Ribbon** — daily/practice mode icons, board indicators, contextual status
- **Board** — tile grid
- **Keyboard** — on-screen keyboard
- **Footer** — tries remaining, stats, new game button

## Word List

Unlike most Wordle clones, the word list is carefully curated:

- No proper nouns, no place names
- No plurals
- No 3rd-person verb forms (walks, takes)
- Separate American and British English variants
- 2,315 US / 2,314 UK answer words — over 6 years of daily play
- 10,484 US / 8,554 UK valid guess words

The word list pipeline is open source in `wordlist/`.

## Tech Stack

- React Native + Expo SDK 56
- Expo Router (file-based navigation)
- Zustand (state management with AsyncStorage persistence)
- react-native-reanimated (tile flip, bounce, and shake animations)
- TypeScript

## Development

### Prerequisites

- Node.js 18+
- npm
- Expo account (for builds)

### Run locally

```bash
git clone https://github.com/dilippanicker/wordout.git
cd wordout
npm install
npx expo start
```

Open in browser at `http://localhost:8081` or scan QR with Expo Go.

### Build APK

Builds run automatically via GitHub Actions on every push. Trigger manually from the Actions tab.

Requires `EXPO_TOKEN` secret set in GitHub repo settings.

Download links after build:
- `https://github.com/dilippanicker/wordout/releases/latest/download/wordout.apk`
- `https://github.com/dilippanicker/wordout/releases/latest/download/wordout.aab`

### Word list pipeline

```bash
cd wordlist
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python3 curate.py
```

## Minimum Requirements

- Android 8.0+
- Any screen size — tile size and keyboard scale dynamically for all board counts

## Contributing

Word list improvements are welcome. Open an issue or PR if you spot a word that shouldn't be an answer, or a common word missing from the guess list.

## Licence

MIT — see [LICENSE](LICENSE)

---

*No ads. No accounts. Just words.*
