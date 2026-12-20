/**
 * Practice navigation — the one place that coordinates gameStore (1-out), quordleStore (n-out),
 * settingsStore (mode/board count/difficulty) and dailyStore (mode flag) when Practice moves to
 * another board. index.tsx and settings.tsx call these instead of re-implementing the switch
 * sequence, and the tests call the same functions. No state of its own.
 *
 * The game store switches BEFORE setDifficulty (the old board is saved under its own key), same
 * rule as the header toggle.
 */
import { useSettingsStore, Difficulty, BoardCount } from './settingsStore';
import { useGameStore } from './gameStore';
import { useQuordleStore } from './quordleStore';
import { useDailyStore } from './dailyStore';
import { nextPracticeStep, PracticeStep } from '../utils/practiceRound';

// The practice level on screen: n-out when in multi-board mode, else 1-out.
export function currentPracticeLevel(): number {
  const s = useSettingsStore.getState();
  return s.gameMode === 'quordle' ? s.boardCount : 1;
}

function liveStatus() {
  return useSettingsStore.getState().gameMode === 'quordle'
    ? useQuordleStore.getState().gameStatus
    : useGameStore.getState().gameStatus;
}

// Opens Practice board (n, d) exactly as a manual press would: the right store restores a
// previously visited board or starts fresh, and board count / mode / difficulty mirror to settings.
export function goToPracticeBoard(n: number, d: Difficulty): void {
  const S = useSettingsStore.getState();
  // The Daily/Practice flag only matters on the 1-out screen; leave it alone for n-out.
  if (n === 1) useDailyStore.getState().setActiveWordleMode('practice');
  S.setBoardCount(n as BoardCount);
  if (n === 1) {
    S.setGameMode('wordle');
    useGameStore.getState().switchDifficulty(d);
  } else {
    S.setGameMode('quordle');
    const landed = useQuordleStore.getState().switchBoardCount(n);
    if (landed !== d) useQuordleStore.getState().switchDifficulty(d);
  }
  S.setDifficulty(d);
  useGameStore.getState().setLastPracticeLevel(n);
}

// The step the screen would take after a win right now (null after a loss / mid-game).
export function nextPracticeStepFromScreen(): PracticeStep | null {
  return nextPracticeStep(currentPracticeLevel(), useSettingsStore.getState().difficulty, liveStatus());
}

// Takes that step. Returns false when there is none.
export function advancePractice(): boolean {
  const next = nextPracticeStepFromScreen();
  if (!next) return false;
  goToPracticeBoard(next.boardCount, next.difficulty);
  return true;
}

// Records that the player manually landed on Practice level n (cycling, Settings picker), so
// Daily→Practice can return to it. For 1-out this only counts when the 1-out screen is showing
// Practice, not Daily.
export function markPracticeEntered(n: number): void {
  if (n > 1 || useDailyStore.getState().activeWordleMode === 'practice') {
    useGameStore.getState().setLastPracticeLevel(n);
  }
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

// Practice (any level) → Daily. Daily lives on the 1-out screen, so n-out must hand the screen
// back to single-board mode. Nothing is saved or cleared: the idle n-out board keeps its state in
// quordleStore and Daily state is only read, so restoreLastPracticeBoard() returns to it exactly.
export function goToDaily(): void {
  useSettingsStore.getState().setGameMode('wordle');
  useDailyStore.getState().setActiveWordleMode('daily');
}
