# Session Handoff — 2026-12-20 (session 45: Practice auto-advance + persistence; v1.10.0 on release/1.10.0, AAB built, nothing published)

## Read first
- **Nothing is released or on `main`.** All work is on `release/1.10.0` (pushed to origin except the final close commit). Local `main` was reset to `origin/main` (764b14e) so a stray push can't publish. **Pushing to `main` = public web deploy** (Pages + itch.io HTML5).
- **v1.10.0 (versionCode 45) AAB is built:** build-only run 50596950232 (`publish=false`) succeeded; publish steps (itch.io, GitHub Release, deploy-web) were skipped. AAB saved at `releases/wordout-1.10.0.aab` (gitignored, sha256 8c10e0d8…, verified valid bundle). `releases/wordout-latest.*` are still the 1.9.2 production files. The first run (50595819854) failed once on a Gradle plugin resolution error (foojay-resolver-convention 0.5.0); re-run of the same commit passed, so treated as transient (see REGRESSION_TRAPS.md).
- **Update (versionCode 46):** Daily/Practice switch added to n-out (goToDaily in practiceProgress.ts); AAB for vc 46 built via build-apk.yml publish=false (see TODO). Not visually verified (browser extension unavailable). Older vc 45 text below.
- **Exact next step:** upload `releases/wordout-1.10.0.aab` to the Play **internal testing** track by hand and test Practice on a device. The user had NOT yet browser/device-tested Practice auto-advance. After testing: merge `release/1.10.0` to `main`, run `build-apk.yml` with publish=true (default) to publish, then `gh release download` so `releases/` matches (see memory note on artifact refresh), update TODO.

## What this session did
- **Practice auto-advance (win only) + persistence** (bc9c88f → 334ba05 → cbc7fbe → 368c170). Final behaviour: on a WIN, after Daily's peek, step Easy → Hard → Extreme → next `BOARD_COUNTS` entry at Easy; 8-out Extreme wraps to 1-out Easy; a LOSS does nothing. Step is a manual switch (restores a visited board's snapshot, else fresh). Pure decision `utils/practiceRound.ts` `nextPracticeStep`; navigation `store/practiceProgress.ts`; `index.tsx` only calls `nextPracticeStepFromScreen()`.
- Persistence: `wordout-practice` (gameStore v3) + `wordout-practice-multi` (quordleStore v1). ↺ New Game clears only the game on screen. Daily → Practice returns to the last Practice board (no history → 1-out Easy). Pre-existing settings-drift bugs fixed (own-state keying, Settings no longer wipes snapshots, resync saves idle board, current-difficulty switch is a no-op).
- Release plumbing (d13843d): app.json 1.10.0/45, CHANGELOG [1.10.0] — 2026-12-20, CLAUDE.md current version; `build-apk.yml` `publish` boolean input (default true) gating itch.io upload, GitHub Release and deploy-web; flow documented in CLAUDE.md "Build-only option".
- Decisions + history (the feature was specced 3 times; the finished-state ladder was built then deliberately removed) are in REGRESSION_TRAPS.md "Practice auto-advance + persistence (2026-12-20)" and "Release branch / build-only flow".

## Verification
- tsc clean, jest 110/110 (new `__tests__/practice-ladder.test.ts`; migration, New Game and persistence tests mutation-checked). Web bundle built and served locally (dev server since stopped). CI test job green on the branch.
- **NOT verified:** anything on a device or in a browser by anyone (peek timing, the `index.tsx` wiring of the win-only gate, Settings difficulty change in n-out); versionCode 45 inside the AAB (Play Console will show it); the `publish=true` path of the edited workflow has never run.

## Current state
- Branch `release/1.10.0`: origin/main + 7 commits (681055f session-close, bc9c88f, 334ba05, cbc7fbe, 368c170, d13843d, c5d377b handoff) + this close commit. Version 1.10.0 (45) in app.json, CHANGELOG, CLAUDE.md, TODO.md, this handoff. Production on Play is still 1.9.2 (44); internal track holds 1.9.1 (43).
- Working tree clean after the close commit. No servers running.

## Open items
1. Device/browser test of Practice auto-advance (above).
2. CLAUDE.md is 306 lines vs ~200 budget. Proposed extraction (needs user OK, not done): move "Daily Gate Architecture" (~23 lines), "Animation sequence (locked design)" (~25 lines), and the Practice auto-advance block's rationale to REGRESSION_TRAPS.md, leaving stubs.
3. Earlier sessions: leave the internal-test program on the phone and recheck the "(Internal Beta)" label; non-tester Play search check; device check that all-daily-done → 2-out Extreme shows 5 rows; Reddit rules / dev.to draft; `reviewLastOutcome` device check.

## Gotchas
- Pushing to `main` deploys the web game publicly; release branches deploy nothing (`test.yml` runs only on main/PRs).
- `isGameInProgress` (utils/abandon.ts) still uses `boardCount > 1`, breaking the `gameMode === 'quordle'` rule (pre-existing, untouched).
- Every manual Practice entry point must call `markPracticeEntered(n)`; `goToPracticeBoard` flips `activeWordleMode` to 'practice' only for 1-out.
- A `Bash(rm -rf *)` deny rule is active; avoid `rm -rf` even on fresh temp dirs.
- Model check at /open: settings says opusplan; active model not confirmed (`/status` not run).
