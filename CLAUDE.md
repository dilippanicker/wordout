# Wordout — React Native (Expo)

Historical bug write-ups and resolved-incident detail referenced below live in [REGRESSION_TRAPS.md](REGRESSION_TRAPS.md) — check it before touching code near a "see REGRESSION_TRAPS.md" pointer.

## Stack
- Expo SDK ~56.0.12, React Native 0.85.3 (file-based routing via Expo Router)
- TypeScript ~6.0.3
- Zustand v5.0.14 with `persist` middleware (AsyncStorage)
- react-native-reanimated 4.3.1 for tile flip + shake animations
- react-native-safe-area-context, @expo/vector-icons (Ionicons)

## Commands
- `npx expo start` — web dev server (port 8081)
- `npx expo start --android`
- `npx jest` — store-invariant tests (`__tests__/store-invariants.test.ts`); executable versions of the invariants documented in this file. Also run in CI (`test.yml` on push, and as a fail-fast job before the APK build). Add a test here when documenting a new store invariant.

## Word lists
- `assets/wordlists/answers_en_us.json` — 2,315 answers (US English)
- `assets/wordlists/answers_en_gb.json` — 2,314 answers (UK English)
- `assets/wordlists/guesses_en_us.json` — 10,484 guesses (US English)
- `assets/wordlists/guesses_en_gb.json` — 8,554 guesses (UK English)
- **Source:** NYT Wordle answers/guesses + SOWPODS (Norvig) for UK
- **Filtering:** No proper nouns (157 removed), no offensive words (17 removed), no -ED/-ING/-S forms
- **UK variants:** FIBER→FIBRE, METER→METRE, PRIZE→PRISE
- **Regeneration:** `python3 wordlist/regenerate.py` (reads from `wordlist/source/`)
- Bundled JSON, not fetched at runtime

## Screen Zone Naming Convention
- **Header** — top bar: 🇬🇧 🐣 ☽ | ◄ Wordout ► | ↺ ⚙ ? — ↺ New Game deliberately sits away from the difficulty toggle, swapped with ☽ dark/light mode after adjacency caused accidental taps that triggered the abandon-confirm dialog
- **Ribbon** — 📅 🎮 icons + board indicators + contextual status (next word countdown etc)
- **Board** — tile grid
- **Keyboard** — on-screen keyboard
- **Footer** — ⏳ tries left / new game button / 📊 stats

## Architecture

### Routing — `app/`
- `_layout.tsx` — root Stack + ThemeProvider (light/dark driven by `settingsStore.darkTheme`)
- `(tabs)/_layout.tsx` — 3-tab layout:
  - **New Game** (refresh icon) — action tab; `tabPress` prompts to abandon if game in progress, then calls `newGame()` on both stores
  - **Wordout / mode name** (grid/apps icon) — cycles board counts (1→2→3→4→6→8→1) on tap while active
  - **Settings** (gear icon)
- `(tabs)/index.tsx` — game screen
- `(tabs)/settings.tsx` — settings + stats
- `(tabs)/new-game.tsx` — dummy redirect to `/(tabs)/`

### Stores — `store/`
**`settingsStore.ts`** — persisted (`wordle-settings`):
- `language`, `difficulty: 'easy'|'hard'|'extreme'`, `darkTheme`, `colorBlindMode`
- `gameMode: 'wordle'|'quordle'`, `boardCount: 1|2|3|4|6|8` — **default `boardCount` is `4`**, not `1`
- `tutorialSeen: boolean` (default `false`) — gates the first-launch tutorial overlay; set `true` only when the user checks "Don't show again" and taps "Got it!"
- `firstLaunchDate` (ISO, set once on first mount), `totalWins`, `reviewPromptCount`, `lastReviewPromptDate` (ISO), `reviewLastOutcome`/`reviewLastOutcomeDate` — in-app review gating + diagnostics, see Review Prompt section. Defaults `''`/0, no migration.
- `maxGuessesForDifficulty(difficulty, boardCount)` — extreme = `max(3,(5+boardCount)−2)`, else boardCount===1 ? 6 : min(13,5+boardCount)
- `boardCountName(n)` → `'Wordout'|'2-out'|'3-out'|'4-out'|'6-out'|'8-out'`
- **Never use `boardCount > 1` to detect multi-board mode** — use `gameMode === 'quordle'`. `boardCount` starts at 4 so `boardCount > 1` is always true for users who never visited multi-board mode.

**`gameStore.ts`** — practice 1-out logic, persisted (`wordout-practice`, **version 3**; the migration drops the unreleased `round` (v1) and `pendingAdvance` (v2) fields, the live board and snapshots carry over untouched):
- `lastPracticeLevel` = level (board count) of the last Practice board shown — Daily→Practice returns to it. Lives here because this store owns the practice persistence key (n-out boards are in quordleStore).
- `lastDifficulty` is the live board's own difficulty; `switchDifficulty`/`switchLanguage`/`submitGuess` key off it and `liveLanguage`, **never `settingsStore.difficulty`/`language`** (drifts; same bug class as quordleStore). `switchDifficulty(current)` is a no-op. Initial `lastDifficulty` is `'easy'` (no Practice history → 1-out Easy). Words are random, so each game record stores its `answer` — a restart never re-rolls.
- `newGame()` (↺) discards only the game on screen: fresh word for the live language + difficulty, its own snapshot key removed, **other difficulties' snapshots kept** (n-out games live in quordleStore and are never touched).
- `waveShown: boolean` — wave-shown flag; reset in `newGame()`
- `celebrationShown: boolean` — celebration popup shown flag; reset in `newGame()`
- `clearCurrentGuess()` — not auto-called; user backspaces manually after shake
- `lastDifficulty: Difficulty` — last difficulty played in single-board practice; restored by callers entering practice from elsewhere (quordle board-count cycling, Daily→Practice tab) instead of leaving whatever difficulty was last active there
- `switchLanguage(oldLanguage, newLanguage)` — same save-then-restore-or-fresh pattern as `switchDifficulty`, called from the module-level `settingsStore.subscribe` (not from UI code directly — `setLanguage()` is called directly by the header flag / Settings picker, and the subscribe reacts to it)
- Snapshots keyed by `` `${language}-${difficulty}` `` — a language switch is snapshot-aware exactly like a difficulty switch, not a reset

**`quordleStore.ts`** — multi-board logic:
- `waveDoneBoards: boolean[]` — per-board wave flags
- `celebrationShown: boolean` — end-game popup shown flag; saved/restored in snapshots
- `snapshots: Record<string, QuordleSnapshot>` — per-`` `${language}-${difficulty}-${boardCount}` `` state, **persisted** with the rest of this store (`wordout-practice-multi`, version 1 — its own key because it is a separate store). `liveLanguage` is the language of the live board; every switch/snapshot key uses the store's own `difficulty`/`boardCount`/`liveLanguage`, never settings. `switchDifficulty(current)` is a no-op. **Nothing may wipe `snapshots` except an explicit `newGame()` or `resetPracticeGames()`** — `settings.tsx` used to on a difficulty change, and no longer does
- `switchBoardCount(n)` — saves current state to snapshot (incl. celebrationShown), restores n if previously visited
- `difficulty` — the difficulty the CURRENT board was built for. All three `switch*` methods key snapshots by this and `boardCount` from the store itself, **never `settingsStore.difficulty`**: entering 1-out/Daily calls `setDifficulty()` without touching this store, so settings drift from the idle n-out board. Keying by settings saved a 2-out Easy board (7 rows) under the Extreme key and restored it as Extreme.
- `switchLanguage(oldLanguage, newLanguage)` — same pattern, called from the module-level `settingsStore.subscribe`, which is the only place both the old and new language are available together (the subscribe fires after settingsStore has already committed the new value)
- `newGame()` — clears snapshot for current language+difficulty+bc, starts fresh
- `resyncQuordleToSettings()` — runs when `settingsStore` or this store finishes hydrating (and immediately if already hydrated). Only acts while `gameMode === 'quordle'` (in 1-out/Daily the n-out board is idle and keeps its persisted state). If the live board doesn't match settings it is **saved as a snapshot (never discarded — it may be a restored real game)** and the board settings point at is restored or built fresh. No-op when already in sync.

**`dailyStore.ts`** — persisted (`wordout-daily`, version 2):
- `DAILY_EPOCH = new Date('2026-01-01').getTime()`
- `games: { easy, hard, extreme }` — each a `DailyGameState` with `status`, `guesses`, `currentGuess`, `solved`, `waveShown`, `celebrationShown`, `lastWinDate`, `stats`
- `dailyAnswers: { easy, hard, extreme }` — all three set together on first daily start of the day, via `dailyIndices(dayNum, n)` (see Daily Gate Architecture below)
- `activeDailyDifficulty: Difficulty` — persisted; which tab is active
- `activeWordleMode: 'daily'|'practice'`
- `startOrResumeDailyGame(difficulty)` — starts game only if status === 'available'; computes all three answers at once; dev-mode logs all three words
- `checkAndReset()` — resets all three games on new day; streak miss detection via `lastWinDate`; resets `activeDailyDifficulty` to 'easy'
- `setActiveDailyDifficulty(difficulty)` — simple setter; gate logic lives in index.tsx
- `setWaveShown(difficulty, v)` / `setCelebrationShown(difficulty, v)` — per-difficulty flags
- Persist version 2: migration from v0 (v1.3.0) and v1 (interim v1.4.0 with single `dailyAnswer`)

**`statsStore.ts`** — persisted (`wordle-stats`):
- `byMode: Record<string, BoardStats>` — keyed by `'wordle'` or `String(boardCount)`

`setCurrentGuess()` is defined on all three game stores (`gameStore`, `quordleStore`, `dailyStore`) — powers tap-tile-to-clear-rightward in every mode.

### Daily Gate Architecture (v1.4.0)
Three independent daily games run each day — Easy, Hard, Extreme — each with a different word.

**Per-difficulty state (`dailyStore.ts`)**:
- `games.{easy|hard|extreme}` — independent `DailyGameState`: status, guesses, currentGuess, solved, waveShown, celebrationShown, lastWinDate, streak, stats
- Stats per-difficulty, shown in sub-tabs (🐣/💪/💀) within the Daily tab of StatsModal
- Streaks tracked independently via `lastWinDate`; missed-day detection fires in `checkAndReset()`
- Word selection: all three words computed atomically via `dailyIndices(dayNum, n)` — a mulberry32 PRNG seeded per UTC day, sampled with reject-duplicate until 3 distinct indices are drawn from the full `[0, n)` answer-list range. See REGRESSION_TRAPS.md for the collision bug this replaced (v1.5.8).

**Day boundary is UTC everywhere, not local calendar day** — `getTodayString()`/`getYesterdayString()` (`dailyStore.ts`) and the countdown (`msUntilMidnight()`, `app/(tabs)/index.tsx`) all key off UTC date components, matching `getDailyAnswers()`'s UTC-midnight derivation. See REGRESSION_TRAPS.md for the local-timezone bug this fixed. Regression test: `__tests__/store-invariants.test.ts` "day boundary is UTC, not local" (`TZ=Asia/Kolkata`).

**Day-roll refresh has three independent triggers, all funneled through one helper** — `refreshDailyDay()` (`app/(tabs)/index.tsx`) calls `checkAndReset()` then, only if `activeWordleMode === 'daily'`, `startOrResumeDailyGame(activeDailyDifficulty)`. `checkAndReset()` alone leaves the active difficulty `'available'` with no answer set — unplayable until something starts it. Called from: the 1s countdown interval (catches a day roll while the app stays foregrounded), `useFocusEffect` (catches in-app navigation focus), and an `AppState` `'change'` listener (catches OS-level background→foreground resume, which `useFocusEffect` does NOT fire for — confirmed live, this was the source of a reported bug where a backgrounded app kept showing yesterday's completed boards until a full reload). Any future resume/focus path must call `refreshDailyDay()`, never `checkAndReset()` directly, or it reintroduces the same gap. Regression test: `__tests__/store-invariants.test.ts` "checkAndReset alone leaves the active difficulty unplayable".

**Accessible-list gate** — build reachable difficulty list before each cycle step:
1. Easy — always included
2. Hard — included if Easy is `'completed'` OR Hard is already `'playing'`/`'completed'`
3. Extreme — included if Hard is `'completed'` OR Extreme is already `'playing'`/`'completed'`

Header difficulty emoji taps through this list only. NO gate toasts, NO "Win X first" messages.
**Swipe-to-cycle**: on a *finished* daily board (won or lost) only, swiping left/right on the board also cycles through this same accessible list (`utils/dailyDifficultyCycle.ts`'s `stepDailyDifficulty`), left = forward, right = backward with wraparound. Deliberately NOT active mid-game (`activeGameStatus === 'playing'`) — swipe touch handlers share the board's surface with the tap-to-clear-rightward gesture, so an always-on swipe risked a mistimed tap during active typing being misread as a swipe and yanking the player to a different difficulty mid-guess. Tap (header emoji) has no such risk since it's a separate target, so it stays available anytime. This asymmetry was raised and explicitly confirmed as the preferred UX, not an oversight — do not "fix" it into uniform availability without asking first.
**Peek animation + auto-advance**: after the win overlay dismisses (first win only), the header emoji briefly scales toward the next difficulty emoji then snaps back — only when the next difficulty is newly unlocked (`games[next].status === 'available'`) — then `dismissEndGame()` in `index.tsx` calls `setActiveDailyDifficulty(next)` itself, which the existing `activeWordleMode`/`activeDailyDifficulty` effect turns into a `startOrResumeDailyGame(next)` call. No manual tap required to progress Easy→Hard→Extreme. There is no "Play Now" button (removed — auto-advance made it dead code, since the "completed with next available" state it targeted is no longer reachable in normal play).
**Startup funnel** (`routeOnStartup()`, `store/practiceProgress.ts`; runs after settings, daily and game stores hydrate): if any playable difficulty of today's (UTC) Daily is unfinished (in progress included), open Daily on the first one, from n-out too (`goToDaily`). Playable = `accessibleDailyDifficulties`, so a difficulty locked by a loss never counts. Otherwise reopen where the player left off, Practice included. First launch therefore opens Daily.

### Key Design Decisions (locked)

**Practice mode:**
- Unlimited games, freely change difficulty — snapshot-based (no lock, no confirm dialog)
- `gameStore.switchDifficulty(d)` saves current state under current difficulty key, restores snapshot for new difficulty or starts fresh — mirrors quordleStore.switchBoardCount
- Board state persists on mode switch and across app restarts (1-out and n-out). ↺ New Game (`practiceNewGame`) re-rolls only the game on screen, except when Easy, Hard and Extreme at that board count are all finished: then `resetPracticeGames` clears all three and lands on Easy. Long-press ↺ in Practice (header and footer button; `practiceResetOptions`, `PracticeResetMenu`) offers New game / Restart Easy, Hard, Extreme (confirms only if one of the three is in progress) / restart all. Settings → Restart Practice (`restartPractice`, confirm dialog) clears every Practice game of the current language and opens 1-out Easy; Daily state and stats are never touched. Resets must replace and delete in one `set()` — the `switch*` methods save the old board back.
- Entering single-board practice from elsewhere (quordle board-count cycling, Daily→Practice tab) restores `gameStore.lastDifficulty` — its own last-played difficulty — instead of leaving whatever difficulty happened to be active in the mode you're leaving. Every entry point goes through `openPracticeLevel` (via `selectBoardCount` or `restoreLastPracticeBoard`), which does this — don't hand-roll the switch sequence.

**Practice auto-advance + persistence** (`store/practiceProgress.ts` navigation, `utils/practiceRound.ts` pure `nextPracticeStep`, tests `__tests__/practice-ladder.test.ts`):
- On a **win**, after Daily's peek (`dismissEndGame()` in `index.tsx`), Practice steps Easy → Hard → Extreme → next board count in `BOARD_COUNTS` order (1,2,3,4,6,8; no 5-/7-out) at Easy; 8-out Extreme wraps to 1-out Easy. The step is a **manual switch** (`goToPracticeBoard`): a previously visited board is restored from its snapshot, a new one starts fresh. A **loss does nothing** — the player stays and moves on manually. There is no finished-state tracking, no read-only boards and no startup rollover (deliberately removed — don't re-add without a fresh request). **The win-only gate lives in `nextPracticeStep`** (via `nextPracticeStepFromScreen`); `index.tsx` must only call it, never re-check the game status itself. ↺ in Practice clears only the game on screen — for n-out that is all n boards of the current board count + difficulty (`quordleStore.newGame`); Daily has no ↺ restart and is unchanged.
- The current Practice board (board count, difficulty, board state, other saved boards) survives restart. On launch only an unfinished Daily takes the screen (see Startup funnel); 🎮 then returns to that board.
- **Daily→Practice** calls `restoreLastPracticeBoard()` — last Practice level + difficulty + board state (no history → 1-out Easy). Board-count moves (◄/►, Settings) call `selectBoardCount(n)`: any move from n-out to 1-out lands on 1-out **Practice**; only 📅 (`goToDaily`) goes to Daily. `goToPracticeBoard` sets `activeWordleMode` to `'practice'` for every level, so n-out never carries a stale `'daily'`. `goToDaily` also sets `boardCount` to 1; index arrows from `currentPracticeLevel()`, not `boardCount`. Daily game state is never touched by any of these.
- Settings → Difficulty in n-out goes through `quordleStore.switchDifficulty` (snapshot-based, confirm only while in progress, available after a finished game), same as the header toggle.

**Never clear rule:**
- Games never auto-cleared without explicit user action (↺ New Game, Restart Practice)
- Abandon guard on: New Game, mode arrows (◄►), language change
- Difficulty change in practice: no confirm, snapshot-based (no data lost)
- Language change: snapshot-based in both `gameStore` and `quordleStore` (`switchLanguage`, mirroring `switchDifficulty`) — switching `en_us`↔`en_gb` and back restores each language's board exactly as left, it does not reset. The abandon-guard confirm on language change (see below) is a UX choice, not a data-loss prevention — no data is actually lost either way. See REGRESSION_TRAPS.md for why this must stay reactive (subscribe-driven), not a direct call.

**Ribbon label layout:**
- Daily active: `[📅 Today's · Easy 🐣 ····· 🎮]` — includes difficulty emoji
- Daily completed: `[📅 Next word in HH:MM:SS 🐣 ····· 🎮]` — includes difficulty emoji
- Practice active: `[📅 ····· Practice · Easy 🎮]` — text before icon

**Board indicators:**
- Green square + ▶ — current board, not solved
- Green filled square + ✓ — current board, solved
- Grey circle — non-active, no guesses
- Green circle + number — correct position letters found
- Yellow circle + number — yellows also found
- Green filled circle + ✓ — non-active, solved
- Rendering is deliberately static (no scale-pop or color-transition animation) — imperceptible at 24×24px; don't re-add

**Footer layout:**
- Playing: `[⏳ N tries left · ? for help] [🔥/⚡ N] [📊]`
- Game over (practice): `[? for help] [↺ New Game (green)] [🔥/⚡ N] [📊]`
- Game over (daily): `[? for help] [🔥/⚡ N] [📊]` — next difficulty (if any) auto-starts, no button needed; countdown shows in Ribbon once all three are done
- `[🔥/⚡ N]` — streak badge (`BottomStrip.tsx`'s `rightCluster`), always immediately left of `[📊]` in every footer state, hidden entirely when the current streak is 0 (a fresh or lapsed streak isn't worth permanent clutter, unlike Stats' labeled "Streak" cell where 0 is informative in a table). Sourced from the same `gameStats.streak`/`streakEmoji` already used elsewhere — daily shows the difficulty emoji + 🔥 (e.g. `🐣🔥 3`), practice shows ⚡. Tapping it opens Stats, same as `[📊]`.

**Emoji convention (strict):** 🐣 easy, 💪 hard, 💀 extreme · 🔥 daily streak, ⚡ practice streak, 🏆 personal best · 📅 daily mode, 🎮 practice mode

**App name:** Wordout (not WordOut, not WORDOUT) · **Mode names:** Wordout, 2-out, 3-out, 4-out, 6-out, 8-out

**Monetization:** Wordout stays ad-free (see README's "No ads, no accounts, no tracking"). Ad-monetization was explicitly considered and declined (2026-07) — it conflicts with the app's core promise to existing users/testers. Do not propose ads, analytics, or tracking SDKs for this app.

### Animation sequence (locked design)

**Four animation types:**
1. **Fill (flip):** tiles reveal colours on guess submit. Always fires on every new guess. Never suppress.
2. **Wave:** solved-board tiles bounce. Fires ONCE on first solve via `waveShown`/`waveDoneBoards` flags.
3. **Celebration overlay:** full-screen "Solved!" / "Better luck next time" popup. Fires ONCE via `celebrationShown` flag.
4. **Final state:** `✓`/`✗` dim overlay on board. Always visible on completed boards, no animation.

**Sequencing decisions are pure functions** in `components/boardSequencing.ts` (tileModeForSubmittedRow, shouldWaveRow, isRevisit, waveTileDelay, waveDuration, overlayPlan, …) with regression tests in `__tests__/board-sequencing.test.ts` replaying the v1.0.1→v1.2.8 bug chain. GameBoard renders what they decide — change the decisions there (with a test), not inline in the component.

**Key implementation details:**
- `GameBoard` receives `key={isDaily ? \`daily-${activeDailyDiff}\` : 'practice'}` (single-board) or `key={\`${boardCount}-${i}\`}` (quordle) — forces remount on mode/bc/daily-difficulty switch so `prevCount` ref initialises fresh (prevents spurious fill animation on revisit).
- `celebrationShown` is checked in `index.tsx` before firing the end-game popup. Set immediately on first fire, stored in all three game stores.
- `boardCount` is in the mode-reset `useEffect` deps — syncs `prevGameStatusRef` on bc-switch so returning to a completed bc-game doesn't re-trigger the popup.
- Wave skip path in `GameBoard`: on remount with `waveShown=true`, `isRevisit=true` → `setWaveDoneLocal(true)` immediately → no bounce → ✓ overlay shows via `elapsed=Infinity` path.
- `onWaveDone` fires at TRUE wave end — `BounceTile` last tile (`row=count-1, col=COLS-1`) uses `runOnJS` in the `withSpring` completion callback. `stableHandleWaveDone` is a `useCallback([], [])` stable reference that reads `onWaveDone` via `onWaveDoneRef` to avoid stale closure; guards with `waveSentRef` to prevent double-call. Do NOT call `onWaveDone` at wave start — that causes ✓ overlay to appear before the wave finishes on large boards.
- FlipTile is gated on `row === animatingRow && !waveDoneLocal` — the `!waveDoneLocal` guard is critical. When `waveDoneLocal` flips true, both the BounceTile wrapper condition and the FlipTile condition become false in the same render, collapsing to a static Tile. Without this guard, React sees a BounceTile→FlipTile type change and remounts FlipTile fresh (progress=0), replaying the fill animation after the overlay dismisses.

**Hard mode constraint semantics (n-out):**
- Each board independently enforces only its own revealed hints (`checkHardModeConstraints` uses per-board history via `g.boardResults[b]`)
- A guess is **accepted** if at least one unsolved board's constraints are satisfied
- A guess is **rejected** only when ALL unsolved boards reject it (toast shows first board's violation)
- A board with no revealed letters trivially accepts (no constraints) — normal in early turns
- Single-board (`gameStore`) hard mode is unchanged: that board's constraints always apply

### Difficulty rules
- Daily: header emoji cycles through accessible difficulties (accessible-list approach, no toasts). Settings difficulty panel applies to practice only when in daily mode.
- Practice single-board: snapshot-based switch via `gameStore.switchDifficulty(d)`. No lock, no confirm dialog.
- Quordle: confirmAbandon if in-progress; free switch otherwise — snapshot-based via `quordleStore.switchDifficulty(d)` (v1.7.2+), mirroring single-board's `gameStore.switchDifficulty`. A finished board is preserved, not wiped, when cycling difficulty and back — only explicit New Game clears it. Snapshots are keyed by `` `${language}-${difficulty}-${boardCount}` `` (`quordleStore.ts`'s `snapshotKey()`). `handleDifficultyToggle()` must call `switchDifficulty(next)` **before** `setDifficulty(next)` on both the confirmAbandon and free-switch paths — see REGRESSION_TRAPS.md for why.

### Abandon guard — `utils/abandon.ts`
`isGameInProgress()` reads stores imperatively. Checks guesses submitted, not just game state existence. `confirmAbandon(onConfirm)` — `Alert.alert` on Android/iOS, `window.confirm` on web.

### Help content
Text strings extracted to `constants/helpContent.ts` — edit there without touching `HelpModal.tsx`.

### First-launch tutorial — `components/TutorialOverlay.tsx`
Presentational overlay auto-playing a scripted RAISE → CLOUT → FROST demo once per install, gated by `settingsStore.tutorialSeen`. Mounting from `index.tsx` IS the trigger. Rules: card layout is static from mount (no mid-sequence reflow); tile colours come from real `TileStatus` via `GameBoard`'s idiom, never hardcoded hex; "Got it!" sets `cancelledRef` and closes at any time; `tutorialSeen` is set only when the checkbox is checked. Replayable from `HelpModal` via `onWatchTutorial`.
- Full detail: REGRESSION_TRAPS.md "First-launch tutorial".

## Build Pipeline

**GitHub Actions (primary):** `.github/workflows/build-apk.yml` — trigger via `/release` (or manually from Actions tab).
- Runs the test job first (typecheck + jest) — build only starts if it passes
- Builds APK (`preview`) then AAB (`production`) sequentially
- Creates versioned GitHub Release with both files
- **Release notes are extracted from CHANGELOG.md** — the workflow awk-parses the section under the exact heading `## [x.y.z]` into the GitHub Release body. Keep that heading format, and write CHANGELOG entries to read as user-facing notes.
- Build time: ~45 min; faster with warm Gradle cache
- Requires `EXPO_TOKEN` secret in repo settings

**Build-only option (`publish` input) — test on the Play internal track before anything goes public:**
- `build-apk.yml` has a `workflow_dispatch` boolean input `publish` (default `true` = the behaviour above, unchanged). With `publish=false` it still runs tests and builds the APK + AAB, but skips **every** public step: the itch.io APK upload, the GitHub Release, and the `deploy-web` job (GitHub Pages). The APK/AAB stay as workflow artifacts (`wordout-apk`, `wordout-aab`, 14 days).
- **Flow:** (1) put the commits + version bump (`app.json`, `CHANGELOG.md` `## [x.y.z]`, this file's "Current version") on `release/x.y.z`, **not main**; (2) push the branch and `gh workflow run build-apk.yml --ref release/x.y.z -f publish=false`; (3) download the `wordout-aab` artifact from the run page (Actions → run → Artifacts) and upload it to the Play **internal testing** track by hand; (4) after testing, merge to `main` and run `build-apk.yml` with `publish=true` (the default) to publish.
- Why it's safe: `deploy-web.yml` triggers only on pushes to `main`, so pushing a release branch deploys nothing; `test.yml` runs on the branch push and is harmless. **Pushing to main is a public web deploy** (Pages + itch.io HTML5) — never push untested features there.
- The workflow must exist on the branch you run it from (`--ref`), and the `publish` input must be present in that branch's copy of the file.

**Download links:**
- `https://github.com/dilippanicker/wordout/releases/latest/download/wordout.apk`
- `https://github.com/dilippanicker/wordout/releases/latest/download/wordout.aab`

**Local artifact copies** (refreshed by /release after a successful build): `releases/wordout-latest.apk` + `releases/wordout-latest.aab` (gitignored). `./make.sh install` additionally installs the APK on a connected device; `./make.sh push` installs the already-downloaded copy without re-fetching.

**Do NOT use local EAS builds** — Java/Gradle environment issues. GitHub Actions is the only supported build path.

## Version Bumping Protocol

Use the global `/release` skill — it reads this section and Build Pipeline, and automates the flow below (propose → confirm → bump → commit/push → `gh workflow run build-apk.yml` → watch → report release links).

Before every build, follow exactly:
1. Read `app.json` for current `version` and `versionCode`
2. Propose bump with reasoning, wait for confirmation:
   > "Ready to build. Proposing v1.2.8 (versionCode 16) — patch: bug fixes. Confirm?"
3. Only after confirmation: update `app.json`, update `CHANGELOG.md`, commit and push

**Rules:**
- `versionCode` always +1 from current. Never skip, never reuse.
- Semver: patch = bug fixes; minor = new features; major = breaking changes
- Never update `app.json` before user confirms
- Never trigger build without confirmed version bump

**Current version:** `1.10.0` (versionCode 48)

## Play Store
- Publisher: Onglipo, package: `com.dilippanicker.wordout`. Play uploads are manual and tracked by the user, not in docs; closed-testing/internal-track history lives in CHANGELOG and TODO.md.
- **Production access granted — Google Play is live** (reapplication after the 2026-07-20 rejection succeeded). Listing: https://play.google.com/store/apps/details?id=com.dilippanicker.wordout. Uploads are still manual.
- Play Services' automatic install/vitals tracking is separate from, and doesn't conflict with, the no-tracking policy (see Monetization).
- **Console advisories deliberately not acted on** (edge-to-edge deprecated APIs = dependency code; orientation/resizability = intentional portrait lock). If Console ever names a class of ours, re-investigate. Detail: REGRESSION_TRAPS.md "Play Store (full)".

## Distribution

- **Web (GitHub Pages):** automated (`deploy-web.yml`, `build-apk.yml`'s `deploy-web` job) → `gh-pages` branch under `/play/`; `keep_files: true` on every deploy step so neither the game build nor the landing page deletes the other. `deploy-web.yml` also publishes `docs/` (landing page, `privacy.html`, `img/`, feature graphic) to the branch root — edit `docs/`, push, it deploys.
- **Card sizing / letterboxing:** web and native ≥600dp render a fixed 430×932 card (`constants/layout.ts`). `shouldLetterbox(w, h)` is the **single source of truth for both `_layout.tsx` and `index.tsx`** — never re-derive it locally. Phones <600dp are unaffected. Below the cap the card draws a 1px theme-matched border. Tests: `__tests__/layout.test.ts`. Native-tablet rendering is web-verified only.
- **itch.io:** project `onglipo/wordout` — **account is `onglipo`, not `dilippanicker`**. Android and HTML5 deploy automatically; never manually `butler push` a differently-named local file (permanent duplicate download). Embed settings (not in git) **430×820**, keep ≤ the 430×932 card cap. Full detail and failed attempts: REGRESSION_TRAPS.md "Distribution (full)".
- **Store listing copy** (Play title/short/full description, itch.io description) lives in `store-assets/listing-copy.md`; update it whenever a listing changes.
- **Store screenshots:** `store-assets/screenshots/` holds the 8 store screenshots (1080×1920, 9:16) used on Play, itch.io and Amazon, built from the untracked, gitignored `store-assets/raw/` originals by `scripts/make-store-screenshots.py` (order and raw filenames are listed in `store-assets/store-shot-list.md`; rerun the script to rebuild).
- **Samsung Galaxy Store / Amazon Appstore:** manual upload. Amazon needs 512×512 and 114×114 icons; `store-assets/amazon/` holds only those icons (screenshots live in `store-assets/screenshots/`). Amazon stopped Appstore updates for Android phones on August 20, 2025, so the Amazon listing reaches Fire tablets and Fire TV only (the live version targets 12 Fire tablet models and no Fire TV devices).
- **Google Play:** live — https://play.google.com/store/apps/details?id=com.dilippanicker.wordout. Uploads are manual; automating them (service account + upload action) is now possible but not done. The "Get it on Google Play" badge (`docs/img/google-play-badge.png`, Google's official asset — never recolor or redraw) is on the README and the landing page.

## Model Selection
- Pattern: `opusplan` session model (Opus plans, Sonnet executes — automatic), default effort medium, + Haiku-pinned Explore agent (`~/.claude/agents/Explore.md`). Set globally in `~/.claude/settings.json`; verify at session start via the `/model` checkmark. Rationale and details: `~/repos/claude-workflow/HOWTO.md` Roles section.
- Run `/compact` at 50%+ context.

## Session lifecycle

### Doc sync (drift check)
These must state the same version — checked by the global /open and /close skills; `app.json` is the source of truth:
- `app.json` — `expo.version` + `expo.android.versionCode`
- `CHANGELOG.md` — latest `## [x.y.z]` heading
- `CLAUDE.md` — "Current version" line in Version Bumping Protocol
- `.claude/session-handoff.md` — version referenced in the handoff

### On /open
- Read `.claude/session-handoff.md` for prior session context
- Remind about Model Selection setup (see above)

### On /close
- Overwrite `.claude/session-handoff.md`: files changed, decisions + why, in-progress state, exact next step, gotchas
- Update `TODO.md`: mark completed items ✅ with date, add new items, re-prioritize
- Update `CLAUDE.md` if: new components, changed defaults/behavior, bug fixes affecting usage, new patterns/decisions, or stale info to remove
- Update `CHANGELOG.md`: new entry under current version, format `- [Added/Changed/Fixed/Removed] description`
- Update `README.md` also when word lists change (counts, source), in addition to other user-facing changes
- Commit message convention: `chore: session close — <what changed>`
- **Push policy: commit always; push only when explicitly asked**

## StatsModal Behaviour (v1.4.0+)
- `isQuordle` uses `gameMode === 'quordle'` (see settingsStore rule)
- Daily/Practice tabs are local state (`modalModeTab`), synced imperatively via `useDailyStore.getState()` on `visible → true` — does NOT write back to store
- Difficulty sub-tab (`dailyDiffTab`) similarly synced from `activeDailyDifficulty` on open
- Empty state shown when `totalGames === 0`: daily uses difficulty label ("Easy/Hard/Extreme"), practice uses board name ("Wordout/2-out/…")

## Keyboard Behaviour (`components/Keyboard.tsx`, v1.5.6+)
- Enter key's internal value is always `'ENTER'` (`keyLabel()` maps it to ⏎ at render only). No `enterActive` prop — reverted in v1.5.6, don't re-add without a fresh request. `enterOnRight` default `false` = ⏎ on the right.
- n-out key statuses are scoped to the active board only (`deriveQuordleKeyStatuses(guesses, boardIndex)`), never a union across boards.
- Full detail: REGRESSION_TRAPS.md "Keyboard Behaviour".

## Review Prompt (`utils/reviewPrompt.ts`, v1.9.0+)
- Android-only; pure gate `isReviewEligible()` (tests in `__tests__/review-prompt.test.ts`). `totalWins` is incremented via `settingsStore.incrementTotalWins()` in all three stores' win paths — **a new win path must call it too.**
- Fired once per win from `dismissEndGame()` in `index.tsx` via `scheduleReviewAfterWin` (per-win `reviewScheduledRef`). Hidden diagnostics panel: long-press the Settings version line; local only — never send or log it off-device (no-tracking policy).
- Full detail: REGRESSION_TRAPS.md "Review Prompt".

## Share Behaviour (`app/(tabs)/index.tsx`, v1.5.4+)
- Share is daily-only (gated on `isDaily`, not the raw `activeWordleMode`). `buildQuordleShareText` must use `maxGuessesForDifficulty(difficulty, bc)`, never a hardcoded count. `buildShareText` (practice) is unreachable via UI and intentionally left with its old `/6` — don't "fix" it without reconsidering whether practice share should be visible.
- Full detail: REGRESSION_TRAPS.md "Share Behaviour".
