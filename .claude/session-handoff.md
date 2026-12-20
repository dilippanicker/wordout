# Session Handoff — 2026-12-20 (session 46: Daily/Practice switch on n-out; v1.10.0 versionCode 46 on release/1.10.0, AAB built, nothing published)

## Read first
- **Nothing is released or on `main`.** All work is on `release/1.10.0`, pushed to origin. Local `main` is at 764b14e. **Pushing to `main` = public web deploy** (Pages + itch.io HTML5).
- **Use the vc 46 AAB, not the vc 45 one.** Build-only run 50618458266 (`publish=false`, tests + build green) produced `releases/wordout-1.10.0-vc46.aab` (gitignored, 69,766,639 B, sha256 7db0aa5b…fd0a9, valid zip; versionCode 46 inside it NOT inspected, Play Console will show it). `releases/wordout-1.10.0.aab` is the older vc 45 build, and `releases/wordout-latest.*` are still the 1.9.2 production files.
- **Exact next step:** upload `releases/wordout-1.10.0-vc46.aab` to the Play **internal testing** track by hand and test on a device: (a) the new 📅/🎮 switch in 2-out…8-out, 8-out on a small phone first (nothing was seen on screen, browser extension was unavailable); (b) Practice auto-advance (still never device/browser-tested). After testing: merge `release/1.10.0` to `main`, run `build-apk.yml` with publish=true, then `gh release download` so `releases/` matches (see memory note on artifact refresh), update TODO.

## What this session did
- **Daily/Practice switch on every board count** (commit afd27ce). Cause: the 📅/🎮 row is only drawn on the 1-out screen; n-out draws the board-indicator row instead, so the only way back to Daily was cycling ◄/► (or the Settings board-count picker) to 1-out. Fix: the n-out indicator row (`index.tsx`, `nOutModeRow`, 36px, unchanged height) is now `[📅] indicators [🎮]`, same icons as 1-out, no labels (n-out is always Practice, so 🎮 shows active, 📅 faded). 📅 calls new `goToDaily()` in `store/practiceProgress.ts` (sets `gameMode` 'wordle' + `activeWordleMode` 'daily', clears nothing). Return trip is the existing `restoreLastPracticeBoard()`. Decision: Daily is deliberately NOT given an n-out screen; the switch hands the screen to 1-out.
- Version bump to versionCode 46 (version stays 1.10.0) in `app.json`, CLAUDE.md, TODO.md; CHANGELOG [1.10.0] gets one line under Changed.
- Build-only run 50618458266 succeeded; AAB downloaded.

## Verification
- tsc clean, jest 111/111. New test in `practice-ladder.test.ts` ("n-out -> Daily -> Practice …") mutation-checked: fails when `goToDaily` is a no-op.
- 8-out width fit is arithmetic only (8×24 + 7×6 = 234px indicators + 2×24 icons + 24 padding ≈ 306px, fits 320dp), not measured.
- **NOT verified:** anything visual or on a device; versionCode 46 inside the AAB; the `publish=true` path of the edited workflow (never run).

## Open items
1. Device test of the switch and of Practice auto-advance (above).
2. CLAUDE.md is 306 lines vs ~200 budget. Proposed extraction (needs user OK, not done): "Daily Gate Architecture" (~23 lines), "Animation sequence (locked design)" (~25 lines), and the Practice auto-advance rationale, to REGRESSION_TRAPS.md with stubs.
3. Earlier sessions: leave the internal-test program on the phone and recheck the "(Internal Beta)" label; non-tester Play search check; device check that all-daily-done → 2-out Extreme shows 5 rows; Reddit rules / dev.to draft; `reviewLastOutcome` device check.

## Gotchas
- Pre-existing quirk, left alone: ◄/► from n-out back to 1-out lands on Daily or Practice according to the stored `activeWordleMode` flag, not where you came from.
- `isGameInProgress` (utils/abandon.ts) still uses `boardCount > 1`, breaking the `gameMode === 'quordle'` rule (pre-existing, untouched).
- Every manual Practice entry point must call `markPracticeEntered(n)`; `goToPracticeBoard` flips `activeWordleMode` to 'practice' only for 1-out.
- `gh run watch` died on a network reset mid-build; poll `gh run view <id> --json status,conclusion` instead.
- A `Bash(rm -rf *)` deny rule is active. Model check at /open: settings says opusplan, active model not confirmed.
