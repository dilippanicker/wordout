# Session Handoff — 2026-12-20 (session 45: Practice auto-advance + persistence, v1.10.0 on release branch, first branch build FAILED)

## Read first
- **The first build-only run failed** (run 50595819854, `publish=false`, `build` job, step "Build APK locally", Gradle after 21s): `Plugin [id: 'org.gradle.toolchains.foojay-resolver-convention', version: '0.5.0'] was not found ... could not resolve plugin artifact` from `node_modules/@react-native/gradle-plugin/settings.gradle.kts` line 16, then "Projects for build ':' have not been registered yet". Tests passed; AAB step skipped; `deploy-web` skipped (as intended). Not diagnosed. No JS in this release touches Gradle/native config, so suspect a transient plugin-repo/network failure or a restored Gradle cache. v1.9.2 built green on 2026-11-16 with the same workflow. **Nothing was published** — failed run, publish=false.
- **Nothing is on `main` or released.** `main` was reset to `origin/main` (764b14e) so a stray push can't publish; all work is on `release/1.10.0` (pushed, tracks origin). Pushing to `main` = public web deploy (Pages + itch.io HTML5).

## What this session did
- **Practice auto-advance (win only) + persistence**, iterated through bc9c88f → 334ba05 (ladder, later stripped) → cbc7fbe (simplified) → 368c170. Final behaviour: on a **win**, after Daily's peek, step Easy → Hard → Extreme → next `BOARD_COUNTS` entry at Easy; 8-out Extreme wraps to 1-out Easy. A **loss does nothing**. The step is a manual switch (restores a previously visited board's snapshot, else fresh). Pure decision: `utils/practiceRound.ts` `nextPracticeStep`; navigation: `store/practiceProgress.ts`; `index.tsx` only calls `nextPracticeStepFromScreen()` (no status check of its own).
- **Persistence:** `wordout-practice` (gameStore, **v3**; migration drops the unreleased `round`/`pendingAdvance`) and `wordout-practice-multi` (quordleStore, v1). Current Practice board count/difficulty/board state survive restart; nothing moves the player on startup.
- **↺ New Game (368c170):** clears only the game on screen (current language + difficulty, all n boards for n-out); other difficulties/board counts kept. Daily unchanged.
- **Pre-existing bugs fixed on the way:** both game stores key off their own `lastDifficulty`/`liveLanguage`/`boardCount` (not settings); Settings n-out difficulty change no longer wipes `snapshots` (and no longer refuses after a finished game); `resyncQuordleToSettings` saves an idle board as a snapshot instead of discarding it and only acts in n-out mode; switching to the current difficulty is a no-op; Daily → Practice returns to the last Practice board (`restoreLastPracticeBoard`, no history → 1-out Easy); Practice → Daily leaves Daily state alone.
- **Release plumbing (d13843d):** `app.json` 1.10.0 / versionCode 45, CHANGELOG `[1.10.0] — 2026-12-20`, CLAUDE.md current version. `build-apk.yml` got a `publish` boolean `workflow_dispatch` input (default true = old behaviour); `publish=false` skips itch.io APK upload, the GitHub Release and the `deploy-web` job; APK/AAB stay as artifacts for 14 days. Flow documented in CLAUDE.md "Build-only option".

## Verification
- `tsc` clean, jest 110/110 (new `__tests__/practice-ladder.test.ts`, mutation-checked for migration, New Game and persistence). Web bundle builds (`expo start --web`, 200).
- **NOT verified:** anything on a device or in a browser by me (peek timing, the win-only gate wiring in `index.tsx`, Settings difficulty change in n-out). User said they'd test in the browser; no result reported yet. `publish=true` behaviour of the edited workflow has never been run (the `if:` conditions are only exercised in the false direction).

## Current state
- Branch `release/1.10.0` = origin/main + 6 commits (681055f session-close + 5 feature/release commits, plus this handoff commit). Version 1.10.0 (versionCode 45) in app.json, CHANGELOG, CLAUDE.md, this handoff. Live on Play production is still 1.9.2 (44); internal track holds 1.9.1 (43).
- A web dev server I started (`expo start --web`, port 8081, pid 148895) may still be running; stop it with `pkill -f "expo start"` when done.

## Exact next step
1. Decide what to do about the failed build: re-run `gh workflow run build-apk.yml --ref release/1.10.0 -f publish=false` (cheap, safe) and see whether the foojay plugin error repeats; if it does, investigate the Gradle plugin resolution (compare with run 43830386480's Gradle/plugin logs; try clearing the Gradle cache; check for a foojay 0.5.0 vs Gradle 9.3.1 incompatibility).
2. When green: download `wordout-aab` from the run's Artifacts, upload to the Play **internal testing** track by hand, test.
3. After testing: merge `release/1.10.0` to `main`, then run `build-apk.yml` with publish=true (default). Update docs (releases/ artifacts via `gh release download` per the artifact-refresh note; TODO.md).
4. Still open from earlier sessions: leave the internal-test program on the phone and recheck the "(Internal Beta)" label; non-tester Play search check; device check that all-daily-done → 2-out at Extreme shows 5 rows; Reddit rules / dev.to draft; `reviewLastOutcome` device check; CLAUDE.md is 306 lines vs ~200 budget (Practice section added) — further trimming only with user OK.

## Gotchas
- Pushing to `main` deploys the web game publicly (deploy-web.yml on push). Release branches deploy nothing; `test.yml` runs only on main/PRs.
- `isGameInProgress` (utils/abandon.ts) still uses `boardCount > 1`, which breaks the `gameMode === 'quordle'` rule (pre-existing, untouched).
- `goToPracticeBoard` flips `activeWordleMode` to 'practice' only for 1-out; every manual Practice entry point must call `markPracticeEntered(n)`.
- The `.github/workflows/build-apk.yml` deploy-web job lives in the same file and publishes to Pages — it is gated by `publish` too.
- Model check at /open: settings says opusplan; active model not confirmed (`/status` not run).
