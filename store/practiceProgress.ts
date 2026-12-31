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
import { confirmAbandon, confirmRestartPractice } from '../utils/abandon';
import { useGameStore } from './gameStore';
import { useQuordleStore } from './quordleStore';
import { useDailyStore } from './dailyStore';
import { nextPracticeStep, PracticeStep } from '../utils/practiceRound';
import { accessibleDailyDifficulties } from '../utils/dailyDifficultyCycle';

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
  // Every Practice board, n-out included, sets the flag: a stale 'daily' left behind in n-out
  // would send a later move to 1-out into Daily.
  useDailyStore.getState().setActiveWordleMode('practice');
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

// Opens Practice level n at its own saved difficulty and board (1-out: gameStore.lastDifficulty).
export function openPracticeLevel(n: number): void {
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

// Manual board-count move (◄/►, Settings picker). Any move from n-out to 1-out lands on 1-out
// Practice. Picking 1 board while already on the 1-out screen is not a move, so it leaves
// Daily or Practice as it is.
export function selectBoardCount(n: number): void {
  if (n === 1 && useSettingsStore.getState().gameMode !== 'quordle') {
    useSettingsStore.getState().setBoardCount(1);
    return;
  }
  openPracticeLevel(n);
}

// Daily → Practice: reopen the last Practice board — same level, same difficulty, same board
// state. No Practice history → 1-out Easy (the stores' defaults).
export function restoreLastPracticeBoard(): void {
  openPracticeLevel(useGameStore.getState().lastPracticeLevel);
}

// App launch, after the stores have hydrated. Today's Daily comes first while a playable
// difficulty is unfinished; otherwise the player reopens where they left off.
export function routeOnStartup(): void {
  const settings = useSettingsStore.getState();
  if (!settings.firstLaunchDate) settings.setFirstLaunchDate(new Date().toISOString());

  useDailyStore.getState().checkAndReset(); // same UTC day boundary as the rest of Daily
  const { games } = useDailyStore.getState();
  // Playable = unlocked (Easy, then each difficulty after a win). A locked one can never be
  // finished, so it does not count.
  const unfinished = accessibleDailyDifficulties(games).find((d) => games[d].status !== 'completed');
  if (unfinished) {
    // Remember the n-out board for 🎮: installs from before lastPracticeLevel existed have 1.
    if (settings.gameMode === 'quordle') useGameStore.getState().setLastPracticeLevel(settings.boardCount);
    goToDaily(); // also hands the screen back from n-out
    useDailyStore.getState().setActiveDailyDifficulty(unfinished);
    return;
  }
  // Left off where the stored state says. n-out is always Practice, so clear a stale 'daily'.
  if (settings.gameMode === 'quordle') useDailyStore.getState().setActiveWordleMode('practice');
}

// The saved Easy, Hard and Extreme games at level n (current language); undefined = never played.
function levelGames(n: number) {
  return (['easy', 'hard', 'extreme'] as const).map((d) => {
    // The live board is read directly: its snapshot, if any, is a stale copy.
    if (n === 1) {
      const g = useGameStore.getState();
      return g.lastDifficulty === d ? g : g.snapshots[`${g.liveLanguage}-${d}`];
    }
    const q = useQuordleStore.getState();
    return q.boardCount === n && q.difficulty === d ? q : q.snapshots[`${q.liveLanguage}-${d}-${n}`];
  });
}

// True when Easy, Hard and Extreme at level n have all been won or lost.
export function isPracticeLevelFinished(n: number): boolean {
  return levelGames(n).every((g) => g?.gameStatus === 'won' || g?.gameStatus === 'lost');
}

// Same rule as isGameInProgress (a submitted guess, not yet finished), for any of the three.
function isPracticeLevelInProgress(n: number): boolean {
  return levelGames(n).some((g) => g?.gameStatus === 'playing' && g.guesses.length > 0);
}

// ↺ in Practice. A fully finished board count starts over at Easy; otherwise only the game on
// screen is replaced.
export function practiceNewGame(): void {
  const n = currentPracticeLevel();
  const store = n === 1 ? useGameStore.getState() : useQuordleStore.getState();
  if (!isPracticeLevelFinished(n)) {
    store.newGame();
    return;
  }
  restartPracticeLevel(n);
}

// Clears Easy, Hard and Extreme at board count n (current language) and lands on Easy.
export function restartPracticeLevel(n: number): void {
  if (n === 1) useGameStore.getState().resetPracticeGames();
  else useQuordleStore.getState().resetPracticeGames(n);
  useSettingsStore.getState().setDifficulty('easy');
}

// The long-press ↺ menu, in display order. `newGame` is the screen's single-tap handler.
export function practiceResetOptions(newGame: () => void): { label: string; run: () => void }[] {
  const n = currentPracticeLevel();
  return [
    { label: 'New game', run: newGame },
    {
      label: 'Restart Easy, Hard, Extreme',
      run: () => {
        const restart = () => restartPracticeLevel(n);
        if (isPracticeLevelInProgress(n)) confirmAbandon(restart);
        else restart();
      },
    },
    { label: 'Restart all Practice', run: () => confirmRestartPractice(restartPractice) },
    { label: 'Cancel', run: () => {} },
  ];
}

// Settings → Restart Practice: every Practice game of the current language, then 1-out Easy.
// Daily games and all stats are left alone.
export function restartPractice(): void {
  useGameStore.getState().resetPracticeGames();
  useQuordleStore.getState().resetPracticeGames();
  goToPracticeBoard(1, 'easy');
}

// Practice (any level) → Daily. Daily lives on the 1-out screen, so n-out must hand the screen
// back to single-board mode. Nothing is saved or cleared: the idle n-out board keeps its state in
// quordleStore and Daily state is only read, so restoreLastPracticeBoard() returns to it exactly.
export function goToDaily(): void {
  useSettingsStore.getState().setBoardCount(1);
  useSettingsStore.getState().setGameMode('wordle');
  useDailyStore.getState().setActiveWordleMode('daily');
}
