/**
 * Practice ladder orchestration — the one place that coordinates gameStore (1-out), quordleStore
 * (n-out), settingsStore (mode/board count/difficulty) and dailyStore (mode flag). index.tsx and
 * settings.tsx call these instead of re-implementing the switch sequence, and the tests call the
 * same functions. No state of its own.
 *
 * Call order inside goToPracticeBoard matters: the game store switches BEFORE setDifficulty
 * (the old board is saved under its own key), same rule as the header toggle.
 */
import { useSettingsStore, Language, Difficulty, BoardCount } from './settingsStore';
import { useGameStore } from './gameStore';
import { useQuordleStore } from './quordleStore';
import { useDailyStore } from './dailyStore';
import {
  LevelStatuses,
  PracticeTarget,
  PRACTICE_DIFFICULTIES,
  PRACTICE_LEVELS,
  nextPracticeTarget,
} from '../utils/practiceRound';

export type { PracticeTarget } from '../utils/practiceRound';

// Finished-state of the three games at board-count n (undefined = never opened).
export function levelStatuses(language: Language, n: number): LevelStatuses {
  const out = {} as LevelStatuses;
  if (n === 1) {
    const g = useGameStore.getState();
    for (const d of PRACTICE_DIFFICULTIES) {
      out[d] = g.liveLanguage === language && d === g.lastDifficulty
        ? g.gameStatus
        : g.snapshots[`${language}-${d}`]?.gameStatus;
    }
    return out;
  }
  const q = useQuordleStore.getState();
  for (const d of PRACTICE_DIFFICULTIES) {
    out[d] = q.liveLanguage === language && q.boardCount === n && q.difficulty === d
      ? q.gameStatus
      : q.snapshots[`${language}-${d}-${n}`]?.gameStatus;
  }
  return out;
}

export function allLevelStatuses(language: Language): Record<number, LevelStatuses> {
  const out: Record<number, LevelStatuses> = {};
  for (const n of PRACTICE_LEVELS) out[n] = levelStatuses(language, n);
  return out;
}

// The practice level on screen: n-out when in multi-board mode, else 1-out.
export function currentPracticeLevel(): number {
  const s = useSettingsStore.getState();
  return s.gameMode === 'quordle' ? s.boardCount : 1;
}

function isPracticeActive(): boolean {
  return useSettingsStore.getState().gameMode === 'quordle'
    || useDailyStore.getState().activeWordleMode === 'practice';
}

function liveStatus() {
  return useSettingsStore.getState().gameMode === 'quordle'
    ? useQuordleStore.getState().gameStatus
    : useGameStore.getState().gameStatus;
}

// Opens Practice board (n, d): switches the right store, mirrors board count / mode /
// difficulty to settings, and flips the Daily/Practice flag to Practice. `fresh` (8-out wrap)
// discards that level's games first.
export function goToPracticeBoard(n: number, d: Difficulty, fresh = false): void {
  const S = useSettingsStore.getState();
  const game = useGameStore.getState();
  // The Daily/Practice flag only matters on the 1-out screen; leave it alone for n-out so
  // auto-advancing between n-out boards doesn't change what 1-out shows later.
  if (n === 1) useDailyStore.getState().setActiveWordleMode('practice');
  if (fresh) useQuordleStore.getState().resetLevel(n);
  S.setBoardCount(n as BoardCount);
  if (n === 1) {
    S.setGameMode('wordle');
    useGameStore.getState().switchDifficulty(d);
  } else {
    S.setGameMode('quordle');
    const q = useQuordleStore.getState();
    const landed = q.switchBoardCount(n);
    if (landed !== d) useQuordleStore.getState().switchDifficulty(d);
  }
  S.setDifficulty(d);
  game.setLastPracticeLevel(n);
  useGameStore.getState().setPendingAdvance(false);
}

// Next target from the board on screen — after a win's transition, or ↺ on a finished game.
export function advancePractice(): PracticeTarget {
  const target = nextPracticeTarget(
    allLevelStatuses(useSettingsStore.getState().language),
    currentPracticeLevel(),
  );
  goToPracticeBoard(target.boardCount, target.difficulty, target.fresh);
  return target;
}

// Records that the player manually landed on Practice level n (cycling, Settings picker), so
// Daily→Practice can return to it, and drops any pending auto-advance (a manual switch).
// For 1-out this only counts when the 1-out screen is showing Practice, not Daily.
export function markPracticeEntered(n: number): void {
  const game = useGameStore.getState();
  game.setPendingAdvance(false);
  if (n > 1 || useDailyStore.getState().activeWordleMode === 'practice') game.setLastPracticeLevel(n);
}

// Daily → Practice: reopen the last Practice board — same level, same difficulty, same board
// state. No Practice history → 1-out Easy (the stores' defaults).
export function restoreLastPracticeBoard(): void {
  const n = useGameStore.getState().lastPracticeLevel;
  let d: Difficulty;
  if (n === 1) {
    d = useGameStore.getState().lastDifficulty;
  } else {
    const q = useQuordleStore.getState();
    // The live board is the truth when it is at level n; the per-level record only updates
    // when a level is left via switchBoardCount.
    d = q.boardCount === n && q.liveLanguage === useSettingsStore.getState().language
      ? q.difficulty
      : q.lastDifficultyByBoardCount[n] ?? 'easy';
  }
  goToPracticeBoard(n, d);
}

// Startup: the app was killed after a Practice win but before its transition ran → go straight
// to the next target. Only when that win is still the board in front of us and Practice is the
// active mode. A loss never sets the flag, and reopening an old win after a manual switch finds
// the flag cleared, so neither moves. Returns true if it moved.
export function resumePracticeOnStartup(): boolean {
  const game = useGameStore.getState();
  if (!game.pendingAdvance || !isPracticeActive()) return false;
  if (liveStatus() !== 'won') {
    game.setPendingAdvance(false);
    return false;
  }
  advancePractice();
  return true;
}

// Runs cb once every store involved has finished hydrating from AsyncStorage.
export function whenPracticeHydrated(cb: () => void): () => void {
  const stores = [useSettingsStore, useDailyStore, useGameStore, useQuordleStore];
  let done = false;
  const unsubs: Array<() => void> = [];
  const check = () => {
    if (done || !stores.every(s => s.persist.hasHydrated())) return;
    done = true;
    unsubs.forEach(u => u());
    cb();
  };
  for (const s of stores) unsubs.push(s.persist.onFinishHydration(check));
  check();
  return () => { done = true; unsubs.forEach(u => u()); };
}
