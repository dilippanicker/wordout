# Wordout — Master TODO
**Updated: 2026-12-31 (session 47)**
**Current version: v1.10.0 (versionCode 47) — on branch release/1.10.0, not yet on main**

---

## ✅ Session 47 — 2026-12-31 (1-out Practice unreachable from n-out, versionCode 47)

- ✅ **Any n-out → 1-out move lands on 1-out Practice** (◄/►, Settings); startup opens Daily while one is unfinished, else reopens where the player left off. ↺ on a fully finished board count resets all three; Settings → Restart Practice. vc 48: long-press ↺ menu, Practice section in Help. tsc clean, jest 118/118, checked on web.
- Open: upload `releases/wordout-1.10.0-47.aab` to Play **internal** track and device-test; then merge to main + publish=true.

## ✅ Session 46 — 2026-12-20 (Daily/Practice switch on n-out, versionCode 46)

- ✅ **📅/🎮 switch now on 2-out…8-out** — n-out indicator row is `[📅] indicators [🎮]`; `goToDaily()` in `store/practiceProgress.ts`; return via `restoreLastPracticeBoard()`. Commit afd27ce. tsc clean, jest 111/111, new test mutation-checked.
- ✅ **versionCode 46** (version stays 1.10.0); build-only run 50618458266 green; AAB at `releases/wordout-1.10.0-vc46.aab`.
- Open: upload the vc 46 AAB to Play **internal** track and device-test the switch (8-out on a small phone first, never seen on screen) plus Practice auto-advance; then merge release/1.10.0 → main and run build-apk.yml publish=true; CLAUDE.md 306 lines vs ~200 (extraction needs user OK).

## ✅ Session 45 — 2026-12-20 (Practice auto-advance + persistence, v1.10.0 branch build)

- ✅ **Practice auto-advance (win only)** — Easy → Hard → Extreme → next board count → … 8-out wraps to 1-out Easy; a loss does nothing (commits bc9c88f → 368c170; final design cbc7fbe + 368c170, earlier ladder variant deliberately removed).
- ✅ **Practice persistence** — `wordout-practice` v3 + `wordout-practice-multi` v1; Daily → Practice returns to the last Practice board; ↺ clears only the game on screen.
- ✅ **Pre-existing bugs fixed** — stores key off own state, Settings no longer wipes n-out snapshots, resync keeps idle boards, current-difficulty switch no-op.
- ✅ **v1.10.0 (versionCode 45)** bumped on `release/1.10.0`; `build-apk.yml` `publish` input added (build-only route); documented in CLAUDE.md.
- ✅ **AAB built** — run 50596950232 (publish=false) green; `releases/wordout-1.10.0.aab`. First run 50595819854 failed on a Gradle plugin resolve error, re-run passed (transient).
- tsc clean, jest 110/110. NOT device/browser verified.
- Open: upload AAB to Play **internal** track and test; then merge release/1.10.0 → main and run build-apk.yml publish=true (never yet run on the edited workflow); CLAUDE.md 306 lines vs ~200 (proposed extraction needs user OK); older open items from sessions 43–44 unchanged.

## ✅ Session 44 — 2026-11-16 (n-out wrong-row-count fix, v1.9.2 released)

- ✅ **Fixed 2-out Extreme showing 7 rows** (user screenshot). Cause: `cycleTo`/Settings enter 1-out/Daily via `setDifficulty()` alone, so `settingsStore.difficulty` drifted from the idle n-out board; `switchBoardCount` keyed its snapshot by the settings value, saved the Easy board under the Extreme key and restored it. `quordleStore` now has its own `difficulty` (also in snapshots); all three `switch*` methods key by it. Commit 45c3273, regression test in `store-invariants.test.ts` (fails on old code).
- ✅ **Resync after hydration** — `resyncQuordleToSettings()` (commit dc3ddf9); real startup gap but not the screenshot's cause.
- ✅ **v1.9.2 (versionCode 44) bumped** — tsc clean, jest 82/82. Not device-verified.
- ✅ **v1.9.2 pushed, built and released** — build run 43830386480 green (37m, test/build/deploy-web all passed, so the CI action bumps are verified); GitHub Release v1.9.2 (apk 98,591,316 B / aab 69,764,161 B); local `releases/` refreshed and matching.
- ✅ (user-reported 2026-11-17) **v1.9.2 submitted, approved and live on Google Play.**
- ✅ **CLAUDE.md trimmed 309 → 291 lines** (commit 455d2bc) — Keyboard, Review Prompt, Share, First-launch tutorial and the itch.io Distribution bullets moved verbatim to REGRESSION_TRAPS.md "Extracted from CLAUDE.md (2026-11-17)"; stubs keep the regression-guarding rules. Still over the ~200 budget: further cuts would have to come from Key Design Decisions / Animation sequence / Daily Gate Architecture (active architecture, deliberately left).
- ✅ **Play search investigation (2026-11-18)** — production live at 100% (1.9.2); phone showed "(Internal Beta)" because the developer's account was on the 27-email internal tester list. Removed own email (27→26, user-approved, Console only). App now appears in phone search after reinstall; label still shown. Details in REGRESSION_TRAPS.md "Play search / (Internal Beta) label".
- Open: leave the internal-test program on the phone via the opt-in link (Console > Internal testing > Testers > Copy link) and recheck the label; test search from a NON-tester account; internal track still holds 1.9.1 (stale vs production 1.9.2, left alone — promoting 1.9.2 there is optional).
- Open: device-verify the fix (all daily done → 2-out at Extreme shows 5 rows). `submitGuess` still reads hard mode from settings difficulty (harmless now). Older open items from session 43 unchanged.

## ✅ Session 43 — Completed 2026-11-12 (listing copy, repo metadata, daily-word check, post drafts)

- ✅ **Play listing-text review approved** (user-reported); promotion-keyword warning gone.
- ✅ **Daily word selection re-verified** — the "Easy only 0/1024" bug was the pre-v1.5.8 code; current `dailyIndices` covers the full list. User decided to leave it; no no-repeat shuffle. Noted in REGRESSION_TRAPS.md.
- ✅ **GitHub repo metadata** — new description, homepage `https://dilippanicker.github.io/wordout/`, topics + `puzzle`, `daily-puzzle`.
- ✅ **itch.io description first paragraph updated** and verified on the public page.
- ✅ **`store-assets/listing-copy.md`** created (Play + itch.io copy); REGRESSION_TRAPS.md pointer + CLAUDE.md Distribution line (commit 8efb970).
- ✅ **Drafts (unpublished):** `~/Downloads/devto-daily-words.md`, `~/Downloads/reddit-drafts.md` (rules not checked — Reddit returned 403 on every fetch).
- Open: read Reddit rules yourself before posting; publish/review dev.to draft; `build-apk.yml` untested after CI bumps (verify on next release, consider setup-android@v4); `reviewLastOutcome` device check; CLAUDE.md ~307 lines vs ~200 budget (needs user OK).

## ✅ Session 42 — Completed 2026-11-12 (store screenshots, CI Node 24, listing updates)

- ✅ **9:16 store screenshots** — `scripts/make-store-screenshots.py` → `store-assets/screenshots/` (8 PNGs 1080x1920 + contact sheet) from gitignored `store-assets/raw/`; old `phone-screen-*.jpg` removed; `store-shot-list.md` updated (commit c13f5ad).
- ✅ **itch.io listing updated** — 8 new screenshots in order, old 6 deleted, saved, public page order verified.
- ✅ **Google Play listing updated and submitted** — phone screenshots replaced (AI declaration "Don't label assets"); change is "in review" (quick checks were running).
- ✅ **CLAUDE.md Distribution notes** — screenshots location, amazon/ = icons only, Amazon phone-update cutoff 2025-08-20 (commit b0473a1).
- ✅ **CI: ubuntu-26.04 pin + Node 24 action bumps** (commit 4a33505); Tests + Deploy Web green incl. itch.io HTML5; Pages URLs 200. `android-actions/setup-android` left at v3 on purpose. actionlint clean except its ubuntu-26.04 label false positive.
- ✅ REGRESSION_TRAPS.md: CI runner/actions, store-listing screenshot quirks, Amazon listing sections added.
- ✅ (user-reported 2026-11-12) **v1.9.1 is live in Google Play production** — the production-review item is closed.
- **Amazon DECIDED (not open):** leave the "Incomplete" upcoming-version draft unsubmitted. At the next Amazon update, replace AAB2 (versionCode 37) with the current build and target **Fire tablets only** (no Fire TV, no Automotive). Live is vc 36 on 12 Fire tablets. Don't submit the draft as it stands.
- ✅ **Play screenshots change published** (user-reported 2026-11-12, Play Console "App update published"; Publishing overview "Last published on November 12, 2026").
- ✅ **Play listing text edited and submitted for review 2026-11-12** — name `Wordout: Daily Word Game`; short description `Wordle-style daily word puzzle. Solve up to 8 words. Easy, Hard, Extreme levels.` (80/80); full description first paragraph rewritten, rest untouched. "Wordle-style" deliberately kept (user decision). Status at close: "Changes in review", quick checks running. Text recorded in REGRESSION_TRAPS.md "Play listing text (2026-11-12)" (it lives only in Play Console).
- Open: ~~Play review outcome for the listing-text change~~ (done 2026-11-12: listing-text review approved, promotion warning gone); build-apk.yml untested after the bumps — verify on next release build, consider setup-android@v4 then; `reviewLastOutcome` device check; CLAUDE.md ~306 lines vs ~200 budget (needs user OK).

## ✅ Session 41 — Completed 2026-11-11 (v1.9.1, Google Play badge, CLAUDE.md trim)

- ✅ **v1.9.0 confirmed released** — build run 42957046846 green, GitHub Release v1.9.0 (apk+aab); user uploaded AAB to Play internal track; local `releases/wordout-latest.apk` refreshed (aab already current).
- ✅ **CLAUDE.md partial trim** — Play Store/Distribution condensed, full text archived in REGRESSION_TRAPS.md (commit 6bccef9). ~14% fewer bytes but still ~306 lines.
- ✅ **Google Play badge on README + landing page; docs/ now deployed to Pages root** (commit 03115d3). Google Play is live; CLAUDE.md + memory notes updated. Verified live (all URLs 200).
- ✅ **v1.9.1 (versionCode 43)** — review request once per win (per-win flag, `scheduleReviewAfterWin`), `reviewLastOutcome` diagnostics + hidden Settings panel (long-press version line). tsc clean, jest 79/79, panel verified on web (simulated long-press). Commit 9c69916 + version bump.
- ✅ **v1.9.1 built and released** — run 42979764248 green on 336e7a6; GitHub Release v1.9.1 (apk+aab); local releases/ refreshed. Release note drafted for the Play internal track.
- ✅ (user-reported 2026-11-11) v1.9.1 on the Play internal track and **applied for production release**; diagnostics panel opens on device by long-press and shows stats even before any win; streak badge / dead-end toast device-verify and stale itch.io `wordout-latest.apk` item reported done.
- ✅ **Web version line v1.8.1 was a stale Metro cache** — restarted `npx expo start --web --clear`, Settings then showed v1.9.1. See REGRESSION_TRAPS.md.
- Open: ~~wait for the Play production-release review~~ (done 2026-11-12: v1.9.1 live in production); read `reviewLastOutcome` on a device after 5+ real wins (confirms the Play dialog path); CLAUDE.md still ~307 lines vs ~200 budget (needs user OK before further extraction).

## ✅ Session 40 — Completed 2026-11-11 (in-app review prompt, v1.9.0)

- ✅ **In-app review prompt (Android)** — `expo-store-review`; fires 1.5s after the end-game overlay dismisses on any full win (all boards solved for n-out; daily, practice, any board count) when: Android, totalWins ≥ 5, ≥3 days since first launch, <3 prompts, ≥60 days since last prompt, tutorial not showing, `isAvailableAsync()` true. No pre-prompt, no success claim, fails silently. Pure gate in `utils/reviewPrompt.ts`; `totalWins` counted in gameStore/quordleStore/dailyStore. 12 new tests (71/71 pass), tsc clean, web verified. Commit `3a3e0aa`.
- ✅ **"Rate Wordout ↗" link in Settings footer** — Android-only, opens the Play listing.
- ✅ **v1.9.0 (versionCode 42) bumped** — minor (feature + native module). CHANGELOG, CLAUDE.md ("Review Prompt" section + version line) updated. Commits pushed at user's request.
- Open: **build v1.9.0 via `/release`** (not yet built) and upload to Play; device-test the review sheet on a Play-installed build; device-verify streak badge + dead-end toast; delete stale `wordout-latest.apk` on itch.io; CLAUDE.md ~308 lines (budget ~200) — extract itch.io/Play Store history.

## ✅ Session 39 — Completed 2026-11-10 (doc drift fix, Play Console advisories)

- ✅ **v1.8.1 (versionCode 41)** — bumped 2026-09-26 (`aba8055`), bundling the two session-38 daily dead-end fixes; confirmed uploaded to Play via Console notices naming release 41 (1.8.1). TODO.md and session-handoff.md brought up to date (they were stuck at v1.8.0).
- ✅ **Play Console advisories triaged, no action** — edge-to-edge deprecated APIs (dependency code) and orientation/resizability (portrait lock kept by design). Documented in CLAUDE.md's Play Store section (`8794ada`).
- ✅ **v1.8.1 release confirmed** — GitHub Release `v1.8.1` (Latest, 2026-09-26) has `wordout.apk` (98,197,377 B) / `wordout.aab` (69,454,022 B); Tests, Deploy Web, Build APK (36m5s) and Pages runs all succeeded; local `releases/wordout-latest.*` match byte-for-byte. itch.io not checked directly (pushed by the same workflow).
- ✅ Session commits pushed; Tests + Deploy Web green on `d60c865`.
- Open: device-verify streak badge + dead-end toast; delete stale `wordout-latest.apk` on itch.io; CLAUDE.md is 300 lines (budget ~200) — extract itch.io/Play Store history to REGRESSION_TRAPS.md.

## ✅ Session 38 — Completed 2026-09-24–2026-09-25 (daily difficulty dead-end fixes) [BACKFILLED]

- ✅ **Fixed daily difficulty dead-end silently wrapping past a loss** — losing Hard after winning Easy silently cycled back to Easy on the next forward tap/swipe instead of showing a "can't advance" message. Root cause: the dead-end check in `stepDailyDifficulty()` only fired when the accessible list had exactly one entry (true only if Easy itself was lost before Hard was ever touched) — once Easy is won it stays permanently accessible, so losing Hard grows the list to 2 and the check never ran. Fixed by checking position in the list (last accessible entry, stepping forward, that entry was lost) instead of list length, generalizing to any point in the Easy→Hard→Extreme chain. Also fixed the toast's difficulty picker in `index.tsx`, which read the first accessible entry (always "easy") instead of the last one. Verified live: won Easy, lost Hard, tapped forward — now shows "Hard 💪 lost, can't play Extreme 💀" and stays on Hard. Commit `6db53d3`.
- ✅ **Fixed the dead-end toast blocking forward navigation forever** — the previous fix traded one bug for another: once dead-ended, there was no forward-tap path back to Easy, only the undiscoverable swipe gesture. Split `stepDailyDifficulty` (now an unconditional wraparound, never blocks) from a new `isDailyDeadEndStep` pure check. The caller shows the toast for 5s, then auto-completes the wraparound to Easy; a second tap during the wait skips straight to the destination. Verified with in-page JS timing (screenshot timing was inconclusive due to tool round-trip latency): toast visible ~1.1s–5.1s after the tap, then moved to Easy; a second tap at 1.5s jumped to Easy within another second. Commit `d1ee3c0`.
- **[BACKFILLED 2026-09-26]** — reconstructed from `git log` at the start of this session; the session(s) that did this work ended without running `/close` (`session-handoff.md` and `TODO.md` were still frozen at session 36/v1.7.3). Not yet reflected in CHANGELOG.md — no version bump has happened since v1.8.0, so these two fixes are unreleased pending the next bump.

## ✅ Session 37 — Completed 2026-09-21 (streak badge feature, v1.8.0 release) [BACKFILLED]

- ✅ **Added streak badge to the footer** — `BottomStrip` already received `gameStats.streak`/`streakEmoji` as props but never rendered them; the in-app help text described a 🔥/⚡ streak badge that didn't actually exist in the UI (only StatsModal showed the number, without an emoji, in its labeled "Streak" cell). Added a badge next to the 📊 stats icon, hidden at streak=0. Tapping it opens Stats, same as the icon next to it. Verified live: winning Daily Easy showed "🐣🔥 1"; a fresh, never-won Hard board correctly showed no badge. Commit `77c985c`.
- ✅ **Documented the footer streak badge** — added it to all three footer states in CLAUDE.md plus its hide-at-zero behavior; clarified `FOOTER_ICON_TEXTS` in-app help text. Commit `dfabd01`.
- ✅ **v1.8.0 (versionCode 40) bumped** — minor bump (new feature: streak badge) bundled with the three session-36 fixes (1-out difficulty memory, language-switch board-wipe, header icon reorder) into the same CHANGELOG entry. Commit `391005a`.
- **[BACKFILLED 2026-09-26]** — reconstructed from `git log`; this session ended without running `/close`.

## ✅ Session 36 — Completed 2026-09-21 (1-out difficulty memory, language-switch board-wipe fix, header icon reorder)

- ✅ **Backfilled session 35's missing handoff** — that session ended without running `/close`: a version bump to v1.7.3, a CI fix for a failed Android SDK setup step, and the resulting GitHub Release were never captured. Reconstructed from `git log` and GitHub Actions history; committed as `chore(backfill): reconcile session 35 (v1.7.3 release, CI fix) into TODO.md and session-handoff.md` (`155b344`).
- ✅ **Fixed single-board (1-out) practice not remembering its own last-played difficulty** — user reported daily's difficulty carrying forward into practice. Root cause: `gameStore` had no equivalent to `quordleStore.lastDifficultyByBoardCount` — entering 1-out practice from elsewhere (quordle board-count cycling, Daily→Practice tab) just inherited whatever `settingsStore.difficulty` happened to be left at. Added `gameStore.lastDifficulty`, updated on every `switchDifficulty()` call, restored at all three entry points (`index.tsx`'s `cycleTo`, `settings.tsx`'s `handleBoardCountSelect`, the Daily→Practice tab). Also caught and fixed a related gap during review: the Settings difficulty picker's "browsing daily" branch bypassed `switchDifficulty` entirely, which would have gotten silently overwritten by the new restore logic — merged it into the same snapshot-aware path. Verified via `tsc`, jest (new regression test), and live browser: 1-out correctly held Extreme through round-trips via 6-out, which independently kept Hard; the Settings-panel-while-in-Daily path still works. Commit `3d670a3`.
- ✅ **Fixed language switch (`en_gb`↔`en_us`) wiping the current board** — user reported: solving an n-out game, switching language and back cleared it. Same root-cause pattern as the difficulty-switch bugs — both `gameStore` and `quordleStore` treated any language change as a full reset instead of a snapshot-aware switch. Extended both stores' snapshot keys to include language and added `switchLanguage(oldLanguage, newLanguage)` to each, called from the `settingsStore` subscribe (the only place both old and new language values are available, since nothing calls it directly the way difficulty/board-count switches do). Hit and fixed a real bug in my own test methodology along the way — see REGRESSION_TRAPS.md's new "Language switch wiped the other language's board" entry for the double-invocation gotcha. Verified via `tsc` and jest (2 new regression tests, 55/55 passing); live browser verification was attempted but the Chrome extension tab became unresponsive and was abandoned in favor of the automated verification. Commit `4d86452`.
- ✅ **Swapped New Game and Dark/Light Mode header icons** — user reported accidentally hitting New Game (which triggers the abandon-confirm dialog) while trying to tap the adjacent difficulty toggle. Discussed the fix approach first (also considered and declined adding a Color Blind Mode header shortcut — kept in Settings only, low toggle frequency didn't justify the added header clutter). Swapped ↺ New Game with ☽ dark/light mode: the difficulty icon's new neighbor is now a cheap, reversible action instead of a destructive one. Updated the in-app Help screen (`constants/helpContent.ts` + `components/HelpModal.tsx`'s parallel icon-render array) and README.md to match the new order. Commit `b283770`.
- All four commits pushed to origin/main at user's explicit request.

## ✅ Session 35 — Completed 2026-09-15 (n-out difficulty-memory-on-board-switch fix)

- ✅ **Fixed n-out board-count switch carrying over the wrong difficulty** — user noticed switching between n-out board counts (e.g. 2-out → 3-out) landed on whichever difficulty was active on the board you left, silently orphaning that board's own last-played difficulty snapshot. Discussed three options with the user (always Easy, last-played-per-board-count, carry-over); chose last-played-per-board-count, defaulting to Easy for a never-visited count. Added `quordleStore.lastDifficultyByBoardCount`, updated in both `switchBoardCount()` and `switchDifficulty()`; `switchBoardCount()` now returns the target difficulty so callers (`app/(tabs)/index.tsx`'s header mode arrows, `app/(tabs)/settings.tsx`'s board-mode picker) sync `setDifficulty()` to it. Verified via Expo web dev server + browser automation: set 2-out to Hard, confirmed 3-out defaulted to Easy (never visited), set 3-out to Extreme, then cycled 2-out↔3-out↔4-out via both the header arrows and the Settings picker — each board count correctly restored its own last-played difficulty every time.
- Commit `5f93b03` (fix), `9f633d7` (docs).
- ✅ **v1.7.3 (versionCode 39) bumped and released** (`f3dd190`) — patch bump for the fix above. First build trigger (run `34934626748`) failed after 1m44s: `android-actions/setup-android@v3` defaults to requesting the SDK's legacy `tools` package, which Google has discontinued, so `sdkmanager` exited 1 before Gradle even started. Fixed in `c802b97` by pinning the step to `packages: platform-tools` (Gradle resolves platforms/build-tools itself). Re-triggered — run `34935716197` succeeded (32m3s). GitHub Release `v1.7.3` published with `wordout.apk`/`wordout.aab`; local `releases/wordout-latest.{apk,aab}` refreshed to match.
- ⚠️ **Not yet confirmed uploaded to Play Store closed testing** — no record of this in commits or docs; check with user next session.
- **[BACKFILLED 2026-09-21]** — this session-35 detail (version bump, CI fix, release) was reconstructed from git log + GitHub Actions history at the start of the next session, since the prior session ended without running `/close` (session-handoff.md was still frozen at session 34/v1.7.2).

## ✅ Session 34 — Completed 2026-09-15 (n-out difficulty-switch snapshot fix, v1.7.2 release, Play Store upload)

- ✅ **Fixed n-out (quordle) practice-mode difficulty-switch board-wipe bug** — finishing a board on one difficulty, switching to another, and switching back was showing a fresh board instead of the finished one. Root cause: `quordleStore` snapshots were keyed only by board count, not difficulty. Added `quordleStore.switchDifficulty()` mirroring `gameStore.switchDifficulty`'s save-then-restore-or-fresh pattern; snapshots now keyed by `` `${difficulty}-${boardCount}` `` via new `snapshotKey()` helper. Updated 2 existing tests + added 1 new regression test. Verified via Expo web dev server + browser automation — finished a 2-out Easy board, switched to Hard, switched back to Easy, confirmed finished board was preserved exactly (not yet device-verified).
- ✅ **v1.7.2 (versionCode 38) released** — patch bump. GitHub Actions run `34834647439` succeeded; GitHub Release `v1.7.2` published with `wordout.apk` (98,195,045 bytes) / `wordout.aab` (69,448,321 bytes); local `releases/wordout-latest.{apk,aab}` refreshed to match.
- ✅ **User uploaded v1.7.2 to Play Store closed testing** — superseding v1.7.0 (versionCode 36). v1.7.1 was never uploaded to Play Store on its own.
- Three commits: `6944024` (fix), `29e2e13` (version bump), `43eadbe` (CLAUDE.md Play Store status update)

## ✅ Session 33 — Completed 2026-08-17 (Amazon Appstore live, n-out fix device-verified, Play Store tester-recruitment note)

- ✅ **Amazon Appstore submission confirmed approved and live** — TODO.md item updated (previously "assets prepared, upload not started" as of 2026-07-30)
- ✅ **v1.7.1 n-out difficulty-toggle fix device-verified** — confirmed working on a real device, closing the last open item from session 32
- ✅ **Pruned two stale TODO nice-to-have entries** flagged since session 23: haptic feedback (already shipped session 8), board-indicator animation (contradicts the locked "deliberately static" CLAUDE.md decision)
- ✅ **CLAUDE.md Play Store section updated** — documented the ongoing tester-recruitment blocker for Google Play production-access reapplication (Google wants more device testing; recruiting additional testers beyond the existing pool has stalled)
- Two commits pushed: `c20fe3a` (TODO.md), `67cb2d3` (CLAUDE.md)

## ✅ Session 32 — Completed 2026-08-05 (n-out difficulty-toggle fix, v1.7.1 release) [BACKFILLED]

- ✅ **N-out difficulty toggle on completed board now free-switches** — practice single-board already allowed free difficulty switching; the n-out (quordle) "game complete" case was the only path that forced New Game via a lock toast. Collapsed it into the same free-switch branch used for fresh boards — a completed board has no in-progress guesses to lose, so it starts a new game at the next difficulty. Touched `app/(tabs)/index.tsx` (commit `8397810`) and updated CLAUDE.md's "Difficulty rules" bullet to describe the new behavior.
- ✅ **v1.7.1 (versionCode 37) released** — patch bump for the n-out free-switch fix. Two commits: `8397810` (code fix) + `a9c8791` (version bump: app.json, CHANGELOG.md, CLAUDE.md current-version line). GitHub Actions run `30978613517` completed successfully (41m25s); GitHub Release `v1.7.1` published with both `wordout.apk` (94MB) and `wordout.aab` (67MB). Local `releases/wordout-latest.{apk,aab}` already match those exact sizes — refreshed 2026-08-05 11:48 UTC+5:30.
- ✅ **Device regression test of the n-out difficulty-toggle fix** — confirmed working on real device 2026-08-17: switching to a completed board and toggling difficulty free-switches to a new game at the next difficulty, no lock toast.

## ✅ Session 28 — Completed 2026-07-23 (itch.io fixes + daily auto-advance + v1.6.0 release + Play Store upload + first devlog)

- ✅ **itch.io "can't play without scrolling" + ugly wide frame fixed** — reported by user (laptop needed scrolling to reach the keyboard; phone view covered the status bar/camera cutout). Root cause: the itch.io embed was 700×1050, well past the app's own 430×932 web-card cap, forcing both the dark-backdrop card framing (which looked bad at that size) and — more importantly — the surrounding itch.io page to scroll before the keyboard was reachable. itch.io has no responsive/auto-fit sizing for non-Unity HTML5 (confirmed live on the Edit Game page). Fixed: shrunk the itch.io embed to 430×820 (live itch.io setting, not in git) so it always renders full-bleed; added a theme-matched 1px border in `app/_layout.tsx` so there's still a visible edge against the surrounding page without needing an oversized container. Also added `viewport-fit=cover` to the itch-specific HTML export (`scripts/itchio-postprocess.py`) so `env(safe-area-inset-*)` can activate on notched phones — best-effort, not verifiable against a real device from this sandbox.
- ✅ **Daily mode now auto-advances Easy → Hard → Extreme** — user asked: after finishing Easy, the header emoji peek animation played and then nothing happened, leaving the player stranded on the completed board requiring a manual tap. `dismissEndGame()` (`app/(tabs)/index.tsx`) now calls `setActiveDailyDifficulty()` itself right after the peek animation finishes, which the existing effect already turns into a `startOrResumeDailyGame()` call. Removed the now-dead "Play Now" button (`BottomStrip.tsx`) since the state it targeted is no longer reachable in normal play. Verified live in the web build: solving Easy then Hard auto-advanced to Hard then Extreme with zero taps.
- ✅ **itch.io fullscreen button no longer overlaps the stats icon** — full-bleed embed put both itch's overlaid fullscreen-toggle button and our own 📊 icon in the bottom-right corner. `BottomStrip.tsx` reserves extra right-padding while iframe-embedded (`window.self !== window.top`) AND `useWindowDimensions()` is still at or under the web-card cap (430×932) — that's the only state where the card is genuinely edge-to-edge and shares a corner with itch's button; real fullscreen expands the iframe past the cap, reverting the card to its normal centered/backdropped look. First attempt tracked `document.fullscreenElement` instead — confirmed live it doesn't fire for itch's embed, so the reservation stuck around even in fullscreen; replaced with the window-size check, verified locally via an iframe test harness.
- ✅ **CLAUDE.md doc-size overage fixed** — was 340 lines (~40 over its ~300-line soft budget). Extracted resolved-incident narratives into a new `REGRESSION_TRAPS.md`, leaving short pointers in place; deleted one block that duplicated the Daily Gate Architecture section above it. Now 288 lines. Also fixed a staleness bug found along the way: the `dailyStore.ts` reference for `dailyAnswers` still described the pre-v1.5.8 bit-shifted derivation as current.
- ✅ **v1.6.0 (versionCode 34) built** — minor bump for the daily auto-advance behavior change (the only native-affecting change this session; everything else is web/itch-only, gated on `Platform.OS === 'web'` or iframe detection). AAB/APK build triggered via `build-apk.yml`; itch.io's Android channel auto-updated as part of the same workflow run.
- ✅ **Stale local release-artifact gotcha found + fixed** — after triggering `build-apk.yml` manually (the `/release` skill itself can't be invoked directly), `releases/wordout-latest.aab` was never refreshed via `gh release download`. A Play Console upload attempt got rejected for a duplicate versionCode — the local file was still byte-for-byte the old v1.5.11 (versionCode 33) build. Fixed by downloading the real v1.6.0 assets from the GitHub release tag; saved as an auto-memory (`wordout-release-artifact-refresh`) so this doesn't get rediscovered next session.
- ✅ **Play Store closed testing upload** — v1.6.0 (versionCode 34) uploaded, superseding v1.5.8 (was 4 versions behind). See CLAUDE.md's Play Store section.
- ✅ **First itch.io devlog published** — launch announcement ("Wordout a wordle like game is live: Android and web app"), covers both the web embed and Android APK, tagged android/casual/daily/free/mobile/open source/word game/wordle. Includes a 4-image gallery (feature graphic, settings, win celebration, 4-out multi-board). A cropped 16:9 landing-page hero screenshot was also prepared (`store-assets/itchio/devlog-launch-hero-16x9.png`) but the published post used a different image set — kept in the repo for future reuse.

## ✅ Session 29 — Completed 2026-07-23 (native large-screen letterbox fix, v1.6.1 release) [BACKFILLED]

- ✅ **Native large-screen letterbox fix** — Android 16+ (targetSdk 36) ignores the app's portrait-lock manifest setting on devices with ≥600dp smallest dimension (tablets, foldable inner screens), allowing the board/keyboard to stretch across landscape. Root cause identified and fixed: created `shouldLetterbox(w, h)` in `constants/layout.ts` as the single source of truth — returns `true` on web (always) and on native when smallest dimension ≥600dp. Both `app/_layout.tsx` (card styling/dark-backdrop container) and `app/(tabs)/index.tsx` (screenW/screenH clamps) now call this function instead of duplicating logic locally (previously risked desync). Phones (<600dp) remain full-bleed, provably unaffected. Regression tests added: `__tests__/layout.test.ts` (4 tests: web always true, phones never, tablets/foldables always, sw600dp boundary+orientation-independence) — all 4/4 passing.
- ✅ **v1.6.1 (versionCode 35) built and released** — patch bump (bugfix only). GitHub Actions run 30013833326 completed successfully (~52 min); `v1.6.1` GitHub Release published with both `wordout.apk` (98193721 bytes) and `wordout.aab` (69452219 bytes). Local `releases/wordout-latest.{apk,aab}` already match those exact byte sizes — refreshed, avoiding a repeat of the session-28 stale-artifact gotcha.

## ✅ Session 30 — Completed 2026-07-27 (daily-refresh-on-resume fix, swipe-to-cycle feature, v1.7.0 release)

- ✅ **Daily refresh on app resume from background (bugfix)** — user reported: left running overnight, reopened still showed yesterday's completed daily boards + "next word in ~22h" countdown; only full app restart picked up new day's words. Root cause: `useFocusEffect` only fires on in-app navigation focus, never on OS-level background→foreground resume. Fix: created `refreshDailyDay()` helper that calls `checkAndReset()` then `startOrResumeDailyGame()` (checkAndReset alone leaves active difficulty unplayable). Wired into three independent triggers: 1s countdown interval (day-roll while foregrounded), useFocusEffect (in-app nav focus), new AppState 'change' listener (OS-level resume). Verified live: reproduced exact bug in browser dev session (faked stale state via debug hook), confirmed "Next word in 22h 💀" display, dispatched synthetic visibilitychange event, confirmed UI flipped to "Today's · Easy 🐣" with fresh answer (no page reload). Added regression test: "checkAndReset alone leaves active difficulty unplayable — callers must also call startOrResumeDailyGame". Documented pattern in CLAUDE.md Daily Gate Architecture.
- ✅ **Swipe-to-cycle daily difficulty on finished board (new feature)** — swiping left/right on a finished daily board cycles Easy/Hard/Extreme using the same accessible-list gate as header-emoji tap. Extracted pure logic to `utils/dailyDifficultyCycle.ts` (DIFFICULTY_CYCLE, accessibleDailyDifficulties, stepDifficulty) to enable unit testing (importing route file in Jest fails with reanimated native-init error). New test file `__tests__/daily-difficulty-cycle.test.ts` (7 tests): accessible-list gating, forward/backward wraparound, single-entry dead-end (returns null, no toast — bug caught by advisor review). Touch handlers (onTouchStart/onTouchEnd, 50px threshold) on board wrapper ONLY when `isDaily && activeGameStatus !== 'playing'` — asymmetry is intentional, confirmed with user (swipe on same surface as active typing risks accidental navigation; tap on separate header target is deliberate). Verified live: synthetic touch events confirm swipe-left advances, swipe-right wraps backward, and swiping from finished→auto-starting board deactivates handlers correctly.
- ✅ **v1.7.0 (versionCode 36) committed and released** — minor bump for new swipe feature + bugfix (not just patch). Two commits: `99838fd` (feat: swipe + daily-refresh fix; index.tsx, new utils/dailyDifficultyCycle.ts, test files, CLAUDE.md update) + `aa5036d` (chore: version bump; app.json, CHANGELOG.md, CLAUDE.md current-version line). Both pushed to origin/main. Triggered build-apk.yml: test 33s, build 47m3s, deploy-web 42s — all passed. GitHub Release `v1.7.0` published with wordout.apk/wordout.aab. Verified deploy-web.yml auto-fired on version-bump commit landing on main; deploy-itchio-web succeeded — GitHub Pages, itch.io Android, itch.io Web (HTML5) all confirmed current on v1.7.0. Refreshed local releases/wordout-latest.{apk,aab} via gh release download; byte sizes match GitHub release assets exactly.
- ✅ **User device test results** — tested v1.6.0 on Android device: all OK except daily-background-refresh bug (now fixed in v1.7.0), which clears v1.6.0's daily-auto-advance as device-verified. Uploaded v1.7.0 to Play Store closed testing and device-tested: all good. Updated CLAUDE.md Play Store bullet: v1.7.0 (vc36) uploaded 2026-07-27 and device-tested, superseding v1.6.0 (vc34); v1.6.1 (vc35) was never uploaded on its own (Play Store track skipped v1.6.0→v1.7.0). Soft flag: user's test confirms general app health but didn't explicitly exercise new swipe gesture on real device (only web-verified by me).
- ✅ **itch.io duplicate-file discovery** — user's screenshot showed TWO Android APK files: wordout.apk (correct, ~54 min ago) and wordout-latest.apk (93MB, stale). Root cause: build-apk.yml pushes ./wordout.apk; make.sh only pushes :html5 channel; neither ever produced wordout-latest.apk on itch.io (must be from a one-off manual `butler push releases/wordout-latest.apk` in the past — butler names uploads after local filename). User to delete manually via itch.io Edit Game → Download page (not yet done, open item). Added caution to CLAUDE.md itch.io Android bullet to prevent recreation.

## 🔴 NEW — Follow-up from Session 30

- ✅ **Delete stale `wordout-latest.apk` from itch.io** — via Edit Game → Download page (manual user task; I have no dashboard access). Removes the duplicate from the public Download section. Completed manually 2026-07-30.
- ✅ **Real-device verification of the new swipe gesture** — user's device test confirms app health + daily-refresh fix, but didn't explicitly exercise the NEW swipe-to-cycle gesture on real Android device (web-verified during development). Scope: finish a daily board (win/lose), test left swipe (advance to next difficulty), right swipe (backward with wraparound), verify swipe handlers are INACTIVE during active game (no accidental navigation). User confirmed works correctly on device 2026-07-30.
- ✅ **README.md word-list count update** — stale since earlier sessions. Was "~1,500 answer words"/"~9,000 valid guess words" and "over 4 years of daily play". Updated to 2,315 US / 2,314 UK answers and 10,484 US / 8,554 UK guesses; changed "over 4 years" to "over 6 years of daily play" 2026-07-30.
- ✅ **Submit to Amazon Appstore** — assets prepared in `store-assets/amazon/` (icon-512.png, icon-114.png, 7 letterboxed 1080x1920 screenshots) as of 2026-07-30; submitted and confirmed approved and live as of 2026-08-17.
- [ ] **No real-device verification of the v1.7.2 n-out difficulty-switch fix** — finished a board in n-out practice mode, switched difficulty and back, only verified via Expo web dev server + browser automation this session. Worth a real-device glance to confirm the finished board is preserved.
- [ ] **Play Store production-access rejection still unresolved** — rejected 2026-07-20, support ticket pending (see `wordout-playstore-production-access` auto-memory and CLAUDE.md Play Store section). Independent ongoing track; no action needed this session.

## 🔴 NEW — Follow-up from Session 35

- [ ] **Session 35's n-out difficulty-memory fix needs a version bump + release** — committed and pushed (`5f93b03`) but not yet released to any channel.
- [ ] **No real-device verification of the n-out difficulty-memory fix** — only verified via Expo web dev server + browser automation this session.

## 🔴 NEW — Follow-up from Session 29

- [ ] **No real-device verification of the native letterbox fix** — added `shouldLetterbox()` gate and regression tests, but never tested on an actual tablet or foldable device in landscape orientation. Worth a real device glance on a tablet to verify the board/keyboard render centered in a phone-card frame with dark-backdrop margins (not stretched edge-to-edge).

## 🔴 NEW — Follow-up from Session 28

- [ ] **No real-device verification of any session-28 change** — itch.io scroll/frame/notch fixes, the fullscreen-icon-overlap fix, and daily auto-advance were all verified via web/browser automation or by inspecting built artifacts, never on an actual phone. The notch fix (`viewport-fit=cover`) is the least confidently verified of the three — best-effort throughout, worth checking first.
- [ ] **Play Store production access still unresolved** — rejected 2026-07-20, support ticket pending. Independent of the v1.6.0 upload; see Session 24 items below and CLAUDE.md's Play Store section.

## ✅ Session 26 — Completed 2026-07-22 (v1.5.10 + v1.5.11: board ✗ indicator + status bar icon fixes) [BACKFILLED]

- ✅ **N-out board indicator shows ✗ for unsolved boards on game over** — reported as enhancement. Fixed: `BoardIndicator.tsx` now displays red ✗ for unsolved boards when game ends in loss (matching green ✓ for solved boards). Committed `861fc5a` (v1.5.10, versionCode 32).
- ✅ **Status bar icons invisible against app background fixed** — reported by user observation. Root cause: `expo-status-bar` was imported but never rendered; Android picked icon colour from device system theme instead of app theme. Fixed: explicitly render `<StatusBar barStyle={darkTheme ? 'light-content' : 'dark-content'} />` in `app/_layout.tsx`, synced to `settingsStore.darkTheme`. Committed `dabcc5e` (v1.5.11, versionCode 33).
- ⚠️ **Build/release/Play Store status for v1.5.10 and v1.5.11 UNKNOWN** — no evidence in git of `gh workflow run` trigger or GitHub Actions execution. Need to verify: check GitHub Releases for v1.5.10/v1.5.11 tags, compare `releases/wordout-latest.{apk,aab}` against latest release, check Play Store closed testing track status.
- 🟡 **No device verification** — both fixes untested on real Android. v1.5.10 (board ✗) is low priority if code review solid; v1.5.11 (status bar) requires real device to verify icon colour sync.

## ✅ Session 27 — Completed 2026-07-23 (web + itch.io distribution pipeline)

- ✅ **GitHub Pages deploy live** — game at `dilippanicker.github.io/wordout/play/`, landing page + privacy policy preserved at the root. `gh-pages` branch seeded, Pages source flipped, `deploy-web.yml` automates future deploys on every push to main.
- ✅ **itch.io HTML5 + Android both live** — `onglipo.itch.io/wordout`. HTML5 was expected to be blocked by Expo Router's lack of dynamic-subpath routing support; root-caused and fixed via a boot-time `<base href>` + `history.replaceState()` script (`scripts/itchio-postprocess.py`), verified locally before shipping and again live in production (played an actual guess in the embed).
- ✅ **Two real bugs found + fixed via live CI runs, not code review** — butler push targets used the wrong itch.io account (`dilippanicker` → `onglipo`); butler's download domain `broth.itch.ovh` is retired (→ `broth.itch.zone`). Both were wrong since the itch.io automation was first written and only surfaced by actually triggering and watching a GitHub Actions run fail.
- ✅ **Landing page fixes** (`docs/index.html`) — "Quadout" → "4-out" (2 places), wrong emoji (🔥→💪 for Hard, 2 places), daily-progression blurb added, Google Play CTA commented out + replaced with "Play in browser" + promoted GitHub button, footer signature updated, feature graphic wired up as the OG/Twitter social-preview image.
- ✅ **Web responsive fix completed** — phone-card treatment (430×932, iPhone 14 Pro Max size) now caps both width (done previously) and height (done this session) on desktop web, centered on a dark backdrop, matching the original "floating phone card" design intent. No effect on native or real mobile web (clamps are no-ops below the cap).
- ✅ **itch.io embed sizing bug found + fixed live** — user reported the game "overflowing the frame" on itch.io with a real screenshot. Root cause: the itch.io project's embed dimensions had been set to exactly match the web card's own max-size (430×844), leaving no slack for the dark-backdrop framing to render — the game filled the iframe edge-to-edge with no visible boundary. Fixed by widening the itch.io embed to 700×1050 (an external project setting, not in git — now documented in CLAUDE.md's Distribution section so it isn't silently broken again).
- ✅ **README.md + CLAUDE.md updated** — itch.io mentioned as an alternate download/play option in README; CLAUDE.md's Distribution section now documents the web card sizing decision, the itch.io embed settings, and the retired butler domain.

## 🔴 NEW — Follow-up from Session 27

- ✅ **Play Store: upload to closed testing** — done session 28, uploaded v1.6.0 (versionCode 34) directly, superseding the v1.5.11 that was originally planned here. See session 28 entry above for the stale-local-artifact gotcha hit along the way.
- ✅ **CLAUDE.md line-budget overage** — fixed session 28, see above.
- [ ] **Visual confirmation of the height-cap fix on GitHub Pages** — verified via computed styles and via the itch.io embed (which now shows the framing correctly), but never got a literal screenshot of it on the GH Pages URL itself since this sandbox's display can't exceed ~889px tall. Worth a real glance on an actual monitor.

## 🔴 NEW — Follow-up from Session 26 (Backfill)

- ✅ **Verify GitHub Releases for v1.5.10 and v1.5.11** — confirmed this session: v1.5.11 has real AAB (69MB) + APK (98MB) artifacts on GitHub Releases.
- ✅ **Compare `releases/wordout-latest.{apk,aab}` against latest release** — resolved session 28: found stale (still v1.5.11) when a Play Console upload got rejected for a duplicate versionCode; refreshed via `gh release download`.
- ✅ **Check Play Store closed testing track status** — confirmed still on v1.5.8; v1.5.11 upload recommended but not actioned, see Session 27 below.
- [ ] **Device regression test (optional but recommended)** — if v1.5.11 APK is available, verify status bar icon colour toggles correctly on real Android (Settings → Dark Theme toggle); n-out game loss end state shows red ✗ on unsolved boards

## ✅ Session 25 — Completed 2026-07-21 (v1.5.9: daily UTC-boundary fix + n-out resize fix)

- ✅ **Daily word repeating across consecutive days fixed** — reported by user for Jul 20/21, 2026 in IST. Root cause: `getTodayString()`/`getYesterdayString()` (`dailyStore.ts`, drive `checkAndReset()`) used local calendar day while `getDailyAnswers()` derives the word from UTC midnight. In timezones ahead of UTC, local midnight arrives before real UTC midnight, so the reset fired early during that gap and reused the still-previous-UTC-day word. Both functions and the `msUntilMidnight()` countdown (`app/(tabs)/index.tsx`) now key off UTC. Regression test added (`__tests__/store-invariants.test.ts`, sets `TZ=Asia/Kolkata`) — confirmed it fails against the pre-fix code.
- ✅ **N-out board not resizing on difficulty change fixed** — reported by user with screenshots (Hard → Extreme on 2-out kept 7 rows instead of 5 until New Game). Root cause: `handleDifficultyToggle()`'s quordle branch only called `useQuordleStore.getState().newGame()` (which recomputes `maxGuesses`) on the confirmAbandon path, not on the fresh-board (no guesses yet) path. Both paths now call it.
- ✅ **Verified live** — headless Playwright against the running web dev server reproduced the exact 2-out Hard→Extreme repro and confirmed the board now resizes immediately; `npx tsc --noEmit` clean; full `npx jest` 39/39 passing.
- ✅ **v1.5.9 (versionCode 31) released** — bump confirmed, CHANGELOG entry covers both fixes, pushed, GitHub Actions build triggered (run `29818613255`: test 42s + build 44m20s, both green), GitHub Release `v1.5.9` published with `wordout.apk` + `wordout.aab`.
- ✅ CLAUDE.md updated: new "Day boundary is UTC everywhere" note under Daily Gate Architecture; quordle Difficulty rules bullet expanded with the `newGame()`-must-be-called-on-both-paths invariant.

## 🔴 NEW — Follow-up from Session 25

- [ ] **Local `releases/wordout-latest.{apk,aab}` still on v1.5.8** — refresh attempt mid-session hit a permission denial on the `cp`/`rm -rf` commands used to stage the download; not retried. Use `./make.sh push` (installs the already-downloaded copy) or re-run the `gh release download` + copy step to bring them to v1.5.9.
- [ ] **No device regression test of either v1.5.9 fix** — both were verified web-only (headless Playwright). The n-out resize fix is straightforward to check on a real device; the UTC daily-boundary fix is hard to device-test directly (would need to actually change device timezone to IST or similar and hit the early-morning gap window) — consider trusting the regression test + code fix for this one rather than forcing a device repro.
- ✅ **Play Store upload** — done session 28 (v1.6.0/vc34 uploaded directly, well past v1.5.9). Upload was independent of the production-access 14-day clock investigation as expected — see Session 24 items below, still unresolved.

## 🔴 NEW — Follow-up from Session 24 (2026-07-21, Play Store production-access investigation)

- ✅ **v1.5.8 upload to closed testing confirmed live** — verified via Play Console screenshot (released Jul 9, 100% rollout, 18,977 devices); supersedes the "Session 23 follow-up" item below asking for this
- [ ] **Production-access application was rejected** (reviewed 2026-07-20) — Google requires 12+ testers opted-in continuously for 14 days; dashboard showed only "1 day" despite the user believing 12+ opted in continuously since Jul 9. Root cause unconfirmed — see gotchas in `session-handoff.md`. Two live hypotheses: insufficient tester engagement (12 opted-in but only 8 ever downloaded), or an unknown Play Console reset mechanism.
- [ ] **Support ticket submitted 2026-07-21** — asks Google to explain the opt-in-duration discrepancy. Awaiting response.
- [ ] **Get opted-in testers to actually open/use the current build** — targets the "insufficient engagement" hypothesis Google's own AI-assist panel named as a rejection cause
- [ ] **Reapply for production access** once 14 clean days pass with opt-in count holding ≥12 (Dashboard → "Apply for production")
- [ ] (Optional) Bug-fix release to re-engage testers and provide concrete material for the reapplication questionnaire — no specific tester-reported bugs were captured this session, would need a fresh list first

## ✅ Session 23 — Completed 2026-07-09 (v1.5.8: daily-word fix + HelpModal wiring)

- ✅ **Daily word collisions + unreachable answers fixed** (`getDailyAnswers`) — replaced the bit-masked `& 0x7FF` derivation with `dailyIndices(dayNum, n)`, a mulberry32 PRNG sampled with reject-duplicate for 3 distinct indices across the full answer-list range. New tests prove distinctness + full-range reachability over 10,000 simulated days, both languages. No cutover-date logic needed — reasoning recorded in CLAUDE.md.
- ✅ **`DAILY_PROGRESSION` wired into HelpModal** — new "DAILY MODE" section in the help screen; text was already written (session 10), just never rendered. Resolved the last CLAUDE.md Known Issues entry, section removed (now empty).
- ✅ **v1.5.8 (versionCode 30) released** — bump confirmed, CHANGELOG updated, `/release` triggered CI (test gate green, ~40 min build), GitHub Release published with both artifacts, local `releases/` copies refreshed, device spot-check clean.
- ✅ **`/smoke` run properly** (previous close's status was 3 commits stale) — automated checks + 8/10 manual web items verified directly; items 4/10 (device-only: wave timing, share text) explicitly recorded as `skipped` rather than left silent.
- ✅ **Decision capture**: "no cutover needed" reasoning added to Daily Gate Architecture; "Wordout stays ad-free" locked as an explicit decision (see Gotchas below); advisor-settings-key note softened from "confirmed broken" to "unconfirmed, worth re-testing."
- ✅ **Play Store release notes drafted** for the 1.5.6→1.5.8 user-facing delta (v1.5.7 was internal-only, no notes needed for it) — see session-handoff.md.

## 🔴 NEW — Follow-up from Session 23

- [ ] **Play Store: upload v1.5.8** to closed testing (v1.5.6/vc28 currently live; v1.5.7 was never uploaded, v1.5.8 supersedes both) — AAB at `releases/wordout-latest.aab`, release notes drafted in session-handoff.md
- ✅ **Prune two stale TODO nice-to-have entries** (flagged session 23) — removed 2026-08-17: "Haptic feedback on correct/wrong guess" (already shipped session 8); "Animate board indicator state transitions" (contradicts the locked "deliberately static" CLAUDE.md decision)
- [ ] (Future, paused mid-search) **Web games portfolio domain naming** — if resumed, do NOT re-litigate Wordout-stays-ad-free (see CLAUDE.md Monetization decision + `wordout-ads-scope-decision.md` memory). Ruled out: `gullygames.org` (trademark/brand collision with an existing India real-money gaming platform), `desiboard.games` (collision with existing DesiBoardGames tabletop company). Live candidates when paused: `onglipo.games`/`onglipo.fun`, and pan-Indian (not Hindi-belt-slang) options still needed for South Indian resonance.

## ✅ Session 22 — Completed 2026-07-06 (v1.5.7 shipped through the new pipeline)

- ✅ **v1.5.7 (versionCode 29) released** — first real end-to-end run of the new workflow: `/open` (drift check clean) → `/smoke` (3 automated + 10 manual items ALL PASS, device items on v1.5.6 build) → `/release` (bump gate, CHANGELOG fold, push, CLI trigger) → CI test gate green on both first firings (push-triggered `test.yml` + fail-fast job, 35s) → build success (~42 min) → release notes correctly awk-extracted into GitHub Release `v1.5.7`
- ✅ **Device smoke pass** — retired the outstanding per-session "device regression test" items from sessions 15/17/18/20 (consolidated into the smoke checklist device items)
- ✅ **Permissions modernized** — global `defaultMode` bypassPermissions → `auto` (routine actions unprompted, dangerous ones flagged); pruned ~30 auto-accumulated one-off allow rules from `.claude/settings.local.json` to 13 reusable ones
- ✅ **Workflow docs modernized** (`~/repos/claude-workflow/HOWTO.md`) — two-AI chat-relay pattern retired in favor of "plan mode for features, direct for fixes"; decision-capture rule added to global /close; executor+advisor model economics recorded as deliberate (cost per correct result)
- ✅ **README stale features fixed** — removed the reverted Enter-key green highlight line; "Enter key on right" renamed to match the actual "Swap ⏎ and ⌫ positions" setting

## 🔴 NEW — Follow-up from Session 22

- ✅ **v1.5.7 APK device spot-check** — done 2026-07-06: installed via `./make.sh push`, win-wave + revisit verified on S24 Ultra. Refactored GameBoard confirmed behavior-identical on hardware.
- 🟡 **Verify advisor settings key** — partially addressed session 23: `advisor()` calls this session returned substantive, independent-seeming analysis with the key present, but wasn't rigorously re-tested (no comparison with the key removed). CLAUDE.md note softened to "unconfirmed" rather than "does NOT work." Still needs a clean before/after test to fully close.
- ✅ **Play Store: upload v1.5.x** — superseded; v1.5.7 was never uploaded, now tracked as "upload v1.5.8" in Session 23 follow-ups above

## ✅ Session 21 — Completed 2026-07-06 (workflow overhaul)

- ✅ **Workflow diagnosis** — three-source analysis (git log, CHANGELOG, docs) written to `reflection-notes.md`; 6 ranked improvements, 5 implemented this session
- ✅ **`/release` global skill** (`~/.claude/skills/release/SKILL.md`) — bump → confirm → CHANGELOG → commit/push → `gh workflow run` → report links; verified by dry-run + live trigger/cancel (run `28773885805`, cancelled ~20s in, no release published)
- ✅ **`/smoke` global skill** + `.claude/smoke-checklist.md` (2 automated checks, 10 manual items annotated with the regression each guards) + `.claude/launch.json`; status recorded in gitignored `.claude/smoke-status.json` which `/release` reads as its gate; verified end-to-end on web
- ✅ **Store-invariant tests** (`__tests__/store-invariants.test.ts`, 15 tests) — jest-expo infra, `npm test`; covers maxGuesses formulas, the `boardCount > 1` trap, hard-mode per-board independence, snapshot round-trips, daily derivation/reset/guess-limit
- ✅ **CI fail-fast** — new `test.yml` (typecheck + jest on push/PR) and a `test` job in `build-apk.yml` that the build `needs:` — broken invariant dies in ~2 min, not after 45
- ✅ **Drift guard** in global `/open`/`/close` + `### Doc sync (drift check)` list in CLAUDE.md; verified against real files + mutation test; remediation documented (backfill from git log, never a retroactive /close)
- ✅ **Animation sequencing extracted** to `components/boardSequencing.ts` (pure functions) + `__tests__/board-sequencing.test.ts` (21 regression tests replaying the v1.0.1→v1.2.8 chain); GameBoard now renders what the functions decide — behavior-identical, verified live on web (flip, wave, ✓ overlay timing, no-replay-on-revisit at 59ms)
- ✅ **Release-notes coupling documented** — build workflow awk-extracts the `## [x.y.z]` CHANGELOG section into the GitHub Release body; heading format is load-bearing (noted in CLAUDE.md Build Pipeline + /release skill)
- ✅ **Found 2 real bugs via invariant testing**: daily words collide across difficulties on 8 days/decade (2026-01-27 was easy=hard=ABACK) and 267 answers are unreachable (`& 0x7FF` mask) — CLAUDE.md corrected, fix task queued
- ✅ **`~/repos/claude-workflow/HOWTO.md` updated** with all new layers + adoption checklists (committed there: `8917d41`, `6449bee`)

## 🔴 NEW — Follow-up from Session 21

- ✅ **First real `/release` + `/smoke` run** — done session 22
- ✅ **Device smoke pass** — done session 22, consolidated the outstanding per-session "device regression test" items
- ✅ **Fix daily word collisions + unreachable answers** — done session 23 (turned out not to need cutover-date anchoring — see session 23 notes)
- [ ] (Optional, deferred by decision) Item 6 of reflection-notes: parallelize APK/AAB CI jobs, repair local Java/Gradle env

## ✅ Session 20 — Completed 2026-07-05

- ✅ **Enter key relabeled to "⏎"** (`components/Keyboard.tsx`) — v1.5.5. Initially changed the key's functional value to the glyph, which broke submit (glyph got typed as a literal character); fixed in v1.5.6 by separating the display label (`keyLabel()`) from the internal key value, which stays `'ENTER'`
- ✅ **"Enter Key on Right" setting relabeled** to "Swap ⏎ and ⌫ positions" (`app/(tabs)/settings.tsx`), redundant subtitle removed
- ✅ **`enterOnRight` default and toggle polarity fixed** (`store/settingsStore.ts`, `components/Keyboard.tsx`) — default corrected to `false` (⏎ sits right, the natural position); toggling ON now correctly swaps ⏎ to the left (previously the ternary was inverted and the default was `true`)
- ✅ **`enterActive` green-outline highlight fully reverted** (`components/Keyboard.tsx`, `app/(tabs)/index.tsx`) — the v1.5.3 feature (green outline + text on Enter once guess hits 5 letters) was removed entirely: prop, both call sites, and styles
- ✅ CLAUDE.md "Keyboard Behaviour" section corrected — removed the now-false `enterActive` documentation, added accurate notes on the ENTER label/value split and `enterOnRight` polarity
- ✅ Version bumps: v1.5.4 → v1.5.5 (versionCode 27) → v1.5.6 (versionCode 28)
- ✅ **GitHub Actions build for v1.5.6 (versionCode 28) succeeded** — run `28749535782` (47m11s); GitHub Release `v1.5.6` published with `wordout.aab` and `wordout.apk` attached
- ✅ **CLAUDE.md deduped** (~336→302 lines, commit `a072c5b`) — fixed stale Play Store/word-list-path/Model Selection facts, collapsed the daily-gate mechanics to a single source of truth, deleted the fully-shipped "v1.3.0 Features" section (preserving its two still-relevant facts elsewhere)
- ✅ **Known Issues: `CECIL` line removed** — verified gone from `assets/wordlists/answers_en_gb.json` (fixed by the word list rebuild, `grep` confirms no match)
- ✅ **Known Issues: `DAILY_PROGRESSION` line reworded** — confirmed it's the daily gate explanation text (`constants/helpContent.ts`); reworded to "unused; candidate HelpModal section explaining daily difficulty progression"
- ✅ **`docs/playstore.md` deleted** — had drifted stale repeatedly (still showed "v1.2.7 ready to upload" / "last uploaded v1.0.3" as of session 19) since it duplicated state that changes faster than docs get updated. Play Store status is now tracked as a short "current reality" snippet directly in CLAUDE.md's "Play Store" section instead of a separate checklist doc; the `/close` Session lifecycle step and stray references updated to match

## 🔴 NEW — Follow-up from Session 20

- [ ] **Device regression test** of the Enter/Backspace swap toggle and the ⏎ label on a real Android device — v1.5.5/v1.5.6 fixes were not verified in a live browser or device this session
- [ ] `.claude/session-handoff.md` and this TODO both lagged two versions (1.5.5, 1.5.6) behind CHANGELOG.md before this backfill — no session-close ritual was run for those two version bumps
- [ ] **(Low priority, post-1.5.6-upload) Wire `DAILY_PROGRESSION` into HelpModal** — text already written and confirmed accurate (`constants/helpContent.ts`), just needs a section added to `HelpModal.tsx`

## ✅ Session 19 — Completed 2026-07-05

- ✅ **GitHub Actions build caching added** (`.github/workflows/build-apk.yml`) — explicit Gradle (`~/.gradle`) and npm (`~/.npm`) cache steps moved to right after checkout, before Setup Node/Java/Android SDK; removed the duplicate Gradle cache step and the redundant `cache: npm` on `setup-node`
- ✅ **`/close` command genericised** (`.claude/commands/close.md`) — step 6 no longer hardcodes `docs/playstore.md`, now reads "any project-specific deployment or release documentation"
- ✅ **Share button hidden in practice mode** (`app/(tabs)/index.tsx`) — gated on `isDaily` (not raw `activeWordleMode`) so it's hidden for single-board practice AND quordle/n-out practice, since quordle can never be `isDaily` under current architecture. User confirmed this is intended even though it makes the n-out share fixes below currently unreachable via the UI
- ✅ **N-out share header max-guesses bug fixed** — `buildQuordleShareText` now takes a `difficulty` param and uses `maxGuessesForDifficulty(difficulty, bc)` instead of a hardcoded `Math.min(13, 5+bc)` (was showing "3-out 6/8" instead of "3-out 6/6" on Extreme)
- ✅ **N-out share header difficulty emoji added** — header now reads e.g. `"3-out 💀 6/6"`
- ✅ CLAUDE.md: added new "Share Behaviour" section documenting the `isDaily` gate rationale and which share-builder functions are/aren't fixed and why
- ✅ README.md: "Share results" bullet qualified as daily-only
- ✅ Version bump v1.5.3 → v1.5.4 (versionCode 26)

## 🔴 NEW — Follow-up from Session 19

- [ ] **Manual/browser verification** of the share changes — this session was typecheck-only (`tsc --noEmit`), no dev server run. Verify: share button absent on practice end-game overlays (single-board and n-out), present and correct on daily end-game overlay
- ✅ **Trigger GitHub Actions build** — superseded; v1.5.5/v1.5.6 shipped before a build was triggered for v1.5.4, so the build triggered in session 20 covers v1.5.6 instead
- [ ] **`docs/playstore.md` is stale** — still shows "v1.2.7 ready to upload" / "last uploaded v1.0.3"; pre-existing drift, not introduced this session, but needs a real upload pass whenever Play Store publishing is next prioritized

## ✅ Session 18 — Completed 2026-07-05

- ✅ **N-out keyboard letter status scoping fixed** (`app/(tabs)/index.tsx`) — `deriveQuordleKeyStatuses` now takes a `boardIndex` param and reads only that board's `boardResults`, instead of unioning letter statuses across all boards. Wired to `activeBoard` state, so switching boards (swipe or indicator-dot tap) updates the keyboard to match — mirrors single-board behaviour exactly, since only one board is visible at a time in n-out mode
- ✅ **`new-game.tsx` route-type error fixed** — `href="/(tabs)/"` → `href="/(tabs)"`; `tsc --noEmit` now fully clean (previously the one known pre-existing error)
- ✅ **Enter key highlight added** (`components/Keyboard.tsx`) — Enter key shows a green outline (`#5BA75A`, transparent background, green text) once the current guess reaches 5 letters, in both single-board and n-out modes; reverts to normal on submit or backspace. Deliberately a distinct outlined style, not the app's filled "correct" tile green (`#6aaa64`)
- ✅ Verified all three changes end-to-end in a live browser via the scratch Playwright driver (`/tmp/pw-driver`, outside repo) against the running `npx expo start` web server — confirmed keyboard scoping switches correctly between boards, Enter highlight timing correct at 4/5 letters and after submit, no console errors
- ✅ Version bumps: v1.5.1 → v1.5.2 (versionCode 24, bundling the keyboard-scoping + new-game.tsx fixes + previous session's tutorial fixes), then v1.5.2 → v1.5.3 (versionCode 25, Enter key highlight) — both pushed to `main`, no builds triggered
- ✅ CLAUDE.md Known Issues: removed the now-resolved `new-game.tsx` entry; added new "Keyboard Behaviour" section documenting the active-board scoping and `enterActive` prop for future sessions

## 🔴 NEW — Follow-up from Session 18

- [ ] **Device regression test** of the n-out keyboard scoping fix and the Enter key highlight on a real Android device — this session's verification was web-only (headless Chromium via Playwright)
- [ ] **Trigger GitHub Actions build** for v1.5.3 (versionCode 25) — not triggered this session (version bump + doc updates only)

## ✅ Session 17 — Completed 2026-07-04

- ✅ **Tutorial overlay layout instability fixed** (`components/TutorialOverlay.tsx`) — legend, "Don't show again" checkbox, and "Got it!" button now render statically from mount (removed `showLegend`/`showEnd` gating + `legendOpacity` fade-in); only tile colours/letters animate progressively, so the card no longer grows/reflows mid-sequence
- ✅ **Tutorial overlay escape-during-animation fixed** — "Got it!" now cancels the running sequence (`cancelledRef.current = true`) and closes immediately whenever tapped, including mid-animation, instead of only working once the sequence reached its end state
- ✅ **Verified live in Chromium** via a scratch Playwright driver against the running Expo web dev server — confirmed static layout at frame one, mid-animation tap-to-close, no console errors, and no regression to backdrop tap-to-skip

## 🔴 NEW — Follow-up from Session 17

- [ ] **Device regression test** of both tutorial fixes on a real Android device — verification this session was web-only (headless Chromium)

## ✅ Session 15 — Completed 2026-07-04

- ✅ **First-launch animated tutorial overlay** (`components/TutorialOverlay.tsx`) — scripted RAISE/CLOUT/FROST demo with tile flips, colour legend, win flash, "Don't show again" checkbox + "Got it!" button
- ✅ **`tutorialSeen` flag** added to `settingsStore` (persisted, default `false`)
- ✅ **"▶ Watch how to play" button** added to top of Help modal — replays tutorial on demand, resets `tutorialSeen`
- ✅ **Backdrop tap-to-skip** — jumps straight to end state from any point in the animation
- ✅ **Verified end-to-end via headless Playwright** against the running web dev server — full animation, backdrop skip, checkbox persistence across reload, and Help modal re-trigger all confirmed working, no console errors
- ✅ **Version bump** — v1.5.0 (versionCode 21) → v1.5.1 (versionCode 22)

## 🔴 NEW — Follow-up from Session 15

- [ ] **Trigger GitHub Actions build** for v1.5.1 (versionCode 22)
- [ ] **Device regression test of tutorial overlay** on a real Android device — Playwright verification was web-only; check flip animation smoothness and layout on smaller real screens
- [ ] (Optional, not currently planned) Wire "Watch how to play" into `app/(tabs)/settings.tsx`'s HelpModal instance — currently hidden there since that route has no path back to the game screen's tutorial state

## ✅ Session 14 — Completed 2026-07-04

- ✅ **Word list rebuild from NYT Wordle source** — 2,315 US answers + 10,484 US guesses (174 removals)
- ✅ **UK English variants generated** — 2,314 answers + 8,554 guesses (from SOWPODS)
- ✅ **UK spelling conversions** — FIBER→FIBRE, METER→METRE, PRIZE→PRISE
- ✅ **Word list regeneration tooling** — wordlist/regenerate.py + source/ files committed
- ✅ **Version bump** — v1.4.1 (versionCode 20) → v1.5.0 (versionCode 21)
- ✅ **Verified import paths** — assets/wordlists/ matches all game store imports exactly

## 🔴 IMMEDIATE — v1.5.0 Release

- ✅ **Push to remote** — pushed 2026-06-30
- [ ] **Test on web** (`npx expo start`) — key paths:
  - Cold start: routes to next unplayed daily difficulty (Easy if not yet started)
  - Easy daily: play to win → "💪 Unlocked! Play Now" appears in footer
  - Play Now button: tapping starts Hard daily
  - Header emoji peek: after Easy win, 🐣→💪→🐣 animation fires on overlay dismiss
  - Difficulty cycle: Easy→Hard (after win), Hard→Easy (wraps when Extreme locked)
  - Win Easy, lose Hard, restart → should land on Hard (not Extreme)
  - Lose Easy, tap difficulty emoji → toast "Easy 🐣 lost, can't play Hard 💪"
  - Stats modal: opens to Daily tab + active difficulty sub-tab (not Practice/4-out)
  - Stats modal header: shows "STATISTICS · Wordout" (not "4-out")
  - Stats modal empty state: "Play your first Easy for stats" when no games played
  - Streak shows `🐣🔥N` on Easy tab, `💪🔥N` on Hard tab
  - Practice difficulty: tap emoji → snapshot saves, new game starts; tap back → board restored
  - Celebration overlay: tap anywhere to dismiss immediately
- ✅ **Version bump**: v1.4.0 (versionCode 19) — app.json + CHANGELOG updated 2026-06-30
- ✅ **Version bump**: v1.4.1 (versionCode 20) — app.json + CHANGELOG updated 2026-07-02
- ✅ **Trigger GitHub Actions build** for v1.4.0 — completed 2026-06-30
- ✅ **Trigger GitHub Actions build** for v1.4.1 — run ID 28574666289, completed 2026-07-02
- [ ] Test on device (Samsung S24 Ultra) — priority test cases:
  - Win practice → ✓ overlay appears ONLY AFTER wave fully completes (not during bounce)
  - Win 8-out → ✓ overlay waits for all 40 tiles; no re-animation after overlay auto-dismisses
  - Win practice → switch to daily → switch back → ✓ immediately, NO wave re-fire
  - Win 4-out → switch to 2-out → switch back → no popup re-fire, boards show ✓
  - Win daily → verify ✓ persists on app relaunch, no re-wave, no re-popup
  - Lose a game → ✗ shows on revisit, no red shake re-fire
  - New Game resets: wave fires fresh, popup fires fresh
  - Celebration overlay: "Closing in 5…4…3…2…1…" visible, then auto-dismisses
  - Hard mode 2-out: board 1 reveals 'I' → can submit guess without 'I' if board 2 accepts it
- [ ] Also verify v1.2.6/v1.2.7 fixes still intact:
  - Footer on completed daily: only [? for help] [📊], NO countdown, NO New Game button
  - ↺ New Game button in footer is green/white rounded
  - Practice ribbon label: "Practice · Easy 🎮" (text FIRST, then icon)
  - Daily ribbon label: "📅 Today's · Easy" (icon first — unchanged)
  - 4-out → 2-out → back to 4-out: board state persists (snapshot restored)
  - Difficulty change in practice: shows abandon confirm if in-progress, resets board
  - Help screen Ribbon section has description paragraph
- [ ] Feature graphic (1024×500px) — design in claude.ai
- [ ] Screenshots on S24 Ultra (min 2, recommend 6):
  - Fresh empty board (Wordout mode, showing pre-game tip)
  - Mid-game with green/yellow tiles
  - Multi-board mode (4-out) mid-game
  - End-of-game overlay (win)
  - Settings screen (showing difficulty radio)
  - Help modal
- [ ] Complete Play Console setup:
  - Content rating questionnaire
  - Data safety (no data collected — all local)
  - Target audience (everyone)
- [ ] Upload AAB to internal testing track (`releases/latest/download/wordout.aab`)
- [ ] Promote to production
- [ ] Set up Google Play service account for automation (after first manual upload)
- [ ] Add GOOGLE_PLAY_SERVICE_ACCOUNT_JSON secret to GitHub
- [ ] Update GitHub Actions workflow to auto-upload to internal track

---

## ✅ Session 13 — Completed 2026-07-03

- ✅ Settings footer updated: "© 2026 Onglipo Labs. *Ohm Shanti* Ω Ω Ω · MIT License"
- ✅ Dead-end gate toast text updated to include difficulty names ("Easy 🐣 lost, can't play Hard 💪")
- ✅ v1.4.1 (versionCode 20) bumped, built, and released
- ✅ `/advisor` setup instructions fixed in `open.md` and `CLAUDE.md`
- ✅ Technical Debt section added to TODO with Android 15 + tablet Play Console warnings

## ✅ Session 11 — Completed 2026-06-30

- ✅ B1: Startup funnel now checks `games.X.solved` before advancing difficulty — prevented routing to Extreme after losing Hard on app restart
- ✅ B2: Difficulty icon tap now shows toast when stuck on single lost difficulty ("🐣 lost · can't play 💪")
- ✅ B3: StatsModal tab no longer mutates `activeWordleMode` store — uses local state, synced imperatively on open
- ✅ StatsModal `isQuordle` fixed: was `gameMode === 'quordle' || boardCount > 1`; `boardCount` defaults to `4` so Daily tab was always hidden — now `gameMode === 'quordle'` only
- ✅ StatsModal header fixed: now shows "STATISTICS · Wordout" in single-board/daily mode
- ✅ StatsModal empty state added: "Play your first Easy/Hard/Extreme for stats" and "Play your first Wordout/N-out for stats"

## ✅ Session 10 — Completed 2026-06-30

- ✅ Documentation update: CLAUDE.md, TODO.md, README.md, constants/helpContent.ts updated for v1.4.0
- ✅ New Daily Gate Architecture section added to CLAUDE.md
- ✅ DAILY_PROGRESSION export added to helpContent.ts (unused, ready for HelpModal)
- ✅ Version bump: app.json → v1.4.0 / versionCode 19; CHANGELOG [1.4.0] dated
- ✅ GitHub Actions build triggered (run ID 28424810118)

## ✅ Session 9 — Completed 2026-06-30

- ✅ v1.4.0 daily store: per-difficulty games (`games: {easy, hard, extreme}`), per-difficulty answers (UTC-midnight seed), per-difficulty stats/streaks/waveShown/celebrationShown, missed-day detection, persist v2 migration
- ✅ v1.4.0 game screen: startup funnel, accessible-list difficulty cycle (no gate toasts), Play Now button, peek animation after daily win, TouchableOpacity overlay dismiss
- ✅ Practice difficulty switching: snapshot-based (no lock, no confirm dialog), mirrors quordleStore pattern
- ✅ Stats modal: per-difficulty sub-tabs for daily (🐣/💪/💀)
- ✅ Play Now button: "Unlocked! Play Now" label
- ✅ Daily gate logic: three rewrites → final: accessible-list (cycle only within reachable difficulties, no toasts ever)

## ✅ Session 8 — Completed 2026-06-29

- ✅ Haptic feedback: Warning (wrong guesses), Medium (correct guesses), Success (win)
- ✅ Tap tile to clear rightward — cursor lands at tapped position
- ✅ Board indicator state changes display correctly (animations removed as too subtle at 24×24px)
- ✅ v1.3.0 version bump: app.json, CHANGELOG.md, CLAUDE.md updated
- ✅ Documentation: added KEYBOARD_HINTS to helpContent.ts, features to README.md
- ✅ TODO reorganized: auto-publish setup linked to production release, marked v1.3 items complete
- ✅ Git credential issue resolved: configured GitHub CLI as credential helper

## ✅ Session 7 — Completed 2026-06-29

- ✅ Daily difficulty toast shortened to "Daily is always Easy" — was overflowing footer on device (two occurrences: `settings.tsx` + `index.tsx`)

## ✅ Session 6 — Completed 2026-06-29

- ✅ Tile re-animation bug fixed — last-row tiles no longer re-animate after celebration overlay dismisses (`waveDoneLocal` guard in `GameBoard.tsx`)
- ✅ Celebration overlay countdown — "Closing in 5…4…3…2…1…" shown while 5s auto-dismiss timer runs; driven by `END_GAME_DISMISS_MS` constant
- ✅ Hard mode per-board constraint fix — n-out: each board enforces only its own revealed hints; guess accepted if any unsolved board accepts it

## ✅ v1.2.7 — Completed 2026-06-28

- ✅ B1: Win-wave re-animation on board revisit — `onWaveDone()` called at wave START; `waveSentRef`/`waveShownRef`/`isRevisit` prevent double-fire and revisit replay
- ✅ B2: Daily always Easy — removed lock logic; 🐣 always shown in daily; toast on change attempt
- ✅ B3: Help screen text moved to `constants/helpContent.ts` — component reads from file

## ✅ v1.2.6 — Completed 2026-06-28

- ✅ B1: Footer on completed daily no longer shows countdown — only [? for help] [📊]
- ✅ B2: Wave animation race condition fixed — `waveDone` derived from prop directly, no one-render lag
- ✅ B3: Multi-board state persists across mode switches via per-bc snapshots in quordleStore
- ✅ B4: Practice board resets on difficulty change (both header toggle and settings); quordle snapshots cleared
- ✅ B5: Difficulty locked after any game completes (practice, quordle, daily) — shows toast
- ✅ B6: Daily difficulty lock only applies after first guess submitted (or completion)
- ✅ B7: Practice ribbon label order: "Practice · Easy 🎮" (text before icon)
- ✅ B8: Help screen Ribbon section has description paragraph
- ✅ B9: ↺ New Game button styled green (#5BA75A) with white text, rounded corners
- ✅ D1: Startup logic verified correct from v1.2.5 — no change needed
- ✅ D2: Help screen ◄ ► description updated to list all board count names

## ✅ v1.2.5 — Completed 2026-06-28

- ✅ B1: Footer game-over redesigned — single row [? for help][📊][↺ New Game / countdown]; stats row removed
- ✅ B2: Wave animation stored in game/daily/quordle stores — no re-animation when returning to solved board
- ✅ B3: Ribbon label → "Next word in HH:MM:SS" after daily completion (replaces "Today's · Easy")
- ✅ B4: Header difficulty emoji reflects active mode's locked difficulty
- ✅ B5: Help screen ◄ ► moved to Header section; "at the bottom" → "in the header"
- ✅ B6: Mode switch no longer resets completed multi-board game (newGame only when bc changes)
- ✅ B7: Footer shows persistent "Board N solved ✓" for active solved board (replaces transient flash)
- ✅ B8: Resolved by B1 (stats removed from footer)
- ✅ B9: Active+solved board indicator shows ✓ in green square (not circle)

## ✅ v1.2.4 — Completed 2026-06-28

- ✅ B1: Overlay is Share-only; Footer shows ↺ New Game (practice) or "Next word in HH:MM:SS" (daily) after overlay dismisses
- ✅ B2: Wave animation fires once per game — revisiting solved board goes directly to ✓ state (`waveDone` state guard)
- ✅ B3: Mode label inline to right of active icon (confirmed from D2/v1.2.3)
- ✅ B4: Footer clears "Board X solved in N" when switching active board via swipe
- ✅ B5: Practice 1-out difficulty change no longer fires daily lock toast — guard checks `activeWordleMode === 'daily'`
- ✅ B6: Settings difficulty change only locks for daily 1-out — multi-board and practice modes freely changeable
- ✅ B7: Help ICONS split into "Top bar" / "Ribbon" (📅 🎮) / "Footer" (📊 ‹› 🔥 ⚡)
- ✅ B8: ∞ → 🎮 throughout (confirmed from D1/v1.2.3)

## ✅ v1.2.3 post-test fixes — Completed 2026-06-28

- ✅ B1 (post-test): "Today's · Easy" label position on Android — maxWidth/marginTop/numberOfLines constraints on modeLabel
- ✅ B2 (post-test): Board doesn't refresh on Settings mode change — boardCount in scroll-reset deps + clamp effect
- ✅ B3 (post-test): Difficulty icon cycles on completed daily — lock guard changed to `isDaily` (not `!isQuordle`)
- ✅ B4 (post-test): Daily win overlay auto-dismiss not firing — decoupled to useEffect([endGameVisible])
- ✅ B5 (post-test): Lose overlay ↺ New Game + ? — stopPropagation + explicit dismissEndGame() added to ↺ handler
- ✅ D1 (design): Replace ∞ with 🎮 throughout (indicator row, HelpModal)
- ✅ D2 (design): Mode label inline to right of active icon (not below)

## ✅ v1.2.2 — Completed 2026-06-28

- ✅ B1: End-game exit — practice "New Game", daily countdown
- ✅ B2: Daily New Game toast correct
- ✅ B3: Animations fire once only per game
- ✅ B5: Difficulty locked after daily completed
- ✅ B6: Practice board persists on mode switch
- ✅ B7: ✓/✗ overlay after wave animation
- ✅ B8: Multi-board strip state cleanup
- ✅ B10: Mode arrows refresh active board
- ✅ B13: Streak explanation in HelpModal
- ✅ E1: Removed auto-clear after invalid-word shake
- ✅ E2: Bottom strip ⏳/🎯/🎲 states
- ✅ E3: Stats row inline layout
- ✅ E4: Indicator row mode/difficulty label
- ✅ E5: Word count pills removed from Settings

## ✅ v1.2.1 — Completed 2026-06-27

- ✅ B1: Settings safe area top inset (status bar / notch)
- ✅ B2: Settings mode change stays on Settings (no navigation)
- ✅ B3: Difficulty lock when daily game in progress (alert shown)
- ✅ B4: Header mode label updates on ‹ › arrow press
- ✅ B5: Help screen: Extreme mode 💀 entry added
- ✅ B6: Help screen icons match actual colours (green indicator square, 📊 emoji, solid triangles)
- ✅ E1: Win overlay shows "Solved in X/N tries {emoji}"
- ✅ E2: Continue button hides ✓/✗ board overlays after end-game popup
- ✅ E3: Stats modal header shows mode name ("STATISTICS · Wordout" etc.)
- ✅ E4: Header ‹ › replaced with solid filled triangles (grey #aaa)
- ✅ E5: Help screen feedback prompt shortened to "Missing or wrong word?"
- ✅ E6: Bottom strip: single combined line "Guess N of M · ? for help" (green)

## ✅ v1.2.0 — Completed 2026-06-27

- ✅ Extreme mode (💀): `max(3, (5+boardCount)−2)` guesses; shown in BottomStrip State 1
- ✅ `difficulty: 'easy'|'hard'|'extreme'` replaces `hardMode: boolean` (Zustand persist migration)
- ✅ Settings DIFFICULTY section: DifficultyRow radio buttons (🐣 Easy / 💪 Hard / 💀 Extreme)
- ✅ Settings footer: word count pills, GitHub link, credits, version string
- ✅ ? help icon in StatsModal header
- ✅ ? help icon in end-of-game overlay
- ✅ ‹ › mode arrows wrapped in grey squares (#878a8c)
- ✅ Pre-game tip tappable → opens HelpModal
- ✅ `clearCurrentGuess` action in all three game stores
- ✅ Auto-clear currentGuess 950ms after invalid-word shake
- ✅ Overlay timing: wave → popup → dismiss → per-board ✓/✗ (`overlayLocked` + `suppressOverlay`)
- ✅ Daily revisit: static ✓ overlay, no re-animation
- ✅ Mode switch (‹›, board count select) preserves game — no longer calls newGame()
- ✅ Share button icon vertical alignment fix (BottomStrip + overlay)
- ✅ Streak emoji/number vertical alignment fix (BottomStrip State 3)
- ✅ 2-out board last row clipping fix on web (BOARD_PAGE_PAD = 12)
- ✅ Settings "Dark Theme" label: explicit textColor prop (was blue/link on iOS)
- ✅ `WORD_COUNT_ANSWERS` / `WORD_COUNT_GUESSES` exported from gameStore

## ✅ v1.1.1 — Completed 2026-06-26

- ✅ Hard mode toggle mid-game: abandon confirm + new game starts immediately
- ✅ Share button: share-social-outline icon (BottomStrip + end-game overlay)
- ✅ Settings screen: ? help icon in header opens HelpModal
- ✅ HelpModal: 💪/🐣 as separate rows; sun icon for light theme; absent tile dark in dark mode
- ✅ Mode indicator (📅/∞): green tint background when active
- ✅ Version string on web: omits build number
- ✅ Bottom strip: paddingBottom = insets.bottom (fixes Android nav bar overlap)
- ✅ Startup logic: opens Daily if not yet completed today; otherwise restores last-played mode
- ✅ Pre-game tip in bottom strip: "📅 Daily · ∞ Practice · ? Help" before first guess

## ✅ v1.1.0 — Completed 2026-06-26

- ✅ Header redesign: left [🇺🇸/🇬🇧 💪/🐣 ↺] | center [‹ mode ›] | right [🌙 ⚙ ?]
- ✅ Tab bar hidden; mode cycling and new game moved to header
- ✅ BottomStrip: 3 states (playing/board-solved/game-over) + 📊 stats icon
- ✅ StatsModal: Daily|Practice tabs, distribution chart, reset stats
- ✅ Stats removed from Settings screen
- ✅ Daily Word mode with countdown overlay
- ✅ Emoji convention: 🔥 daily streak, ⚡ practice streak, 🏆 personal best

---

## 🟡 Technical Debt / Future

- [ ] Migrate away from deprecated edge-to-edge APIs for Android 15 compatibility (Play Console warning on release 20)
- [ ] Add large screen / tablet support — remove orientation restrictions (Play Console warning on release 20)

## 🟢 Future — Nice to Have

- [ ] **Deploy Wordout as a web app** — `npx expo export --platform web` generates static dist/ folder, deploy to onglipo.in/wordout or wordout.onglipo.in. Consider adding PWA manifest so users can install from browser. Haptics and AsyncStorage already work on web.
- [ ] Sequential ✓ flash across boards before end-game overlay (multi-board all-won)
- [ ] GitHub Actions → Play Store auto-publish pipeline
- [ ] End-game overlay delay dynamic based on guess count (currently fixed — feels long on 1-guess wins)
- [ ] Per-difficulty state persistence in quordle (snapshots currently invalidated on difficulty change)

---

## ✅ Completed

- ✅ Core game: single board Wordout mode
- ✅ Multi-board modes: 2-out, 3-out, 4-out, 6-out, 8-out
- ✅ Board progress indicators (▶ ○ ① ✓)
- ✅ Settings: language, difficulty (easy/hard/extreme), dark theme, colour blind
- ✅ Stats per mode with guess distribution
- ✅ Share emoji grid
- ✅ Help modal rewrite (RAISE/CLOUT/FROST, rendered indicators, Onglipo Labs)
- ✅ App icon: parchment bg, RAISE/CLOUT easter egg
- ✅ splash/adaptive-icon background #FFF8EE
- ✅ GitHub Actions build pipeline
- ✅ Abandon guard (New Game, mode switch, language switch)
- ✅ Privacy policy at GitHub Pages
- ✅ Play Store listing text (name, short desc, full desc)
- ✅ Google Play Console account + identity verified
- ✅ Package com.dilippanicker.wordout registered
- ✅ 2026-06-25 v1.0.1: Remove green border from solved boards
- ✅ 2026-06-25 v1.0.1: Win/lose overlays + end-of-game full screen overlay
- ✅ 2026-06-25 v1.0.2: Fix "Quadout" → "4-out" in Settings + wordlist additions
- ✅ 2026-06-26 v1.0.3: Reject duplicate guesses; versioned GitHub Releases
- ✅ 2026-06-26 v1.0.4: Tile flip timing, wave animation, FlipTile CLAMP fix
- ✅ 2026-06-26 v1.1.0: Daily mode, BottomStrip, StatsModal, header redesign
- ✅ 2026-06-26 v1.1.1: Bug fix round 1+2, startup logic, safe area, pre-game tip
- ✅ 2026-06-27 v1.2.0: Extreme mode, overlay timing, game-persist, 11 additional fixes

---

*Update at end of every CC session via /close*
