/**
 * Practice auto-advance + persistence. A win steps Easy -> Hard -> Extreme -> next board count
 * (8-out wraps to 1-out); a loss never moves the player. Orchestration tests call the same
 * practiceProgress functions index.tsx calls; restart tests boot a fresh module registry over
 * the same mocked storage. The peek timing and the "only after a win" gate live in index.tsx
 * (device-unverified).
 */
import { describe, test, expect, beforeEach, jest } from '@jest/globals';
import { nextPracticeStep, PRACTICE_LEVELS } from '../utils/practiceRound';
import { useSettingsStore } from '../store/settingsStore';
import { useGameStore } from '../store/gameStore';
import { useQuordleStore, resyncQuordleToSettings } from '../store/quordleStore';
import { useDailyStore } from '../store/dailyStore';
import * as progressTop from '../store/practiceProgress';
import { useStatsStore } from '../store/statsStore';
import { confirmRestartPractice } from '../utils/abandon';
import { Alert } from 'react-native';
import answersJson from '../assets/wordlists/answers_en_us.json';

const mockStorage: Record<string, string> = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: (k: string) => Promise.resolve(k in mockStorage ? mockStorage[k] : null),
    setItem: (k: string, v: string) => { mockStorage[k] = v; return Promise.resolve(); },
    removeItem: (k: string) => { delete mockStorage[k]; return Promise.resolve(); },
  },
}));

const ANSWERS = (answersJson as string[]).map(w => w.toUpperCase());

type Bag = {
  settings: typeof useSettingsStore; game: typeof useGameStore; quordle: typeof useQuordleStore;
  daily: typeof useDailyStore; progress: typeof progressTop;
};
const TOP: Bag = { settings: useSettingsStore, game: useGameStore, quordle: useQuordleStore, daily: useDailyStore, progress: progressTop };

// A fresh module registry over the same storage == an app restart.
async function boot(): Promise<Bag> {
  let bag!: Bag;
  jest.isolateModules(() => {
    bag = {
      settings: require('../store/settingsStore').useSettingsStore,
      game: require('../store/gameStore').useGameStore,
      quordle: require('../store/quordleStore').useQuordleStore,
      daily: require('../store/dailyStore').useDailyStore,
      progress: require('../store/practiceProgress'),
    };
  });
  await Promise.all([bag.settings, bag.game, bag.quordle, bag.daily].map(s => s.persist.rehydrate()));
  return bag;
}
const flush = () => new Promise(r => setImmediate(r));

// Finish the live practice board (1-out or n-out). Losses use legal Easy guesses.
function finish(B: Bag, outcome: 'won' | 'lost') {
  if (B.settings.getState().gameMode === 'quordle') {
    const q = B.quordle;
    const pool = outcome === 'won' ? [...q.getState().answers] : ANSWERS.filter(x => !q.getState().answers.includes(x));
    for (const w of pool) {
      if (q.getState().gameStatus !== 'playing') break;
      q.setState({ currentGuess: w });
      q.getState().submitGuess();
    }
    expect(q.getState().gameStatus).toBe(outcome);
    return;
  }
  const g = B.game;
  const pool = outcome === 'won' ? [g.getState().answer] : ANSWERS.filter(x => x !== g.getState().answer);
  for (const w of pool) {
    if (g.getState().gameStatus !== 'playing') break;
    g.setState({ currentGuess: w });
    g.getState().submitGuess();
  }
  expect(g.getState().gameStatus).toBe(outcome);
}

function reset() {
  useSettingsStore.setState({ language: 'en_us', difficulty: 'easy', gameMode: 'quordle', boardCount: 2 });
  useQuordleStore.getState().newGame();
  useQuordleStore.setState({ snapshots: {}, lastDifficultyByBoardCount: {}, liveLanguage: 'en_us' });
  useSettingsStore.setState({ gameMode: 'wordle', boardCount: 1 });
  useGameStore.setState({
    answer: 'CIGAR', guesses: [], currentGuess: '', gameStatus: 'playing', toast: null,
    waveShown: false, celebrationShown: false, snapshots: {}, lastDifficulty: 'easy',
    liveLanguage: 'en_us', lastPracticeLevel: 1,
  });
  useDailyStore.setState({ activeWordleMode: 'practice' });
}

const where = (B: Bag = TOP) => ({
  level: B.settings.getState().gameMode === 'quordle' ? B.settings.getState().boardCount : 1,
  diff: B.settings.getState().difficulty,
});

// ── Pure next-step function ──────────────────────────────────────────────────

describe('nextPracticeStep (pure)', () => {
  test('a win steps Easy -> Hard -> Extreme within the board count', () => {
    expect(nextPracticeStep(3, 'easy', 'won')).toEqual({ boardCount: 3, difficulty: 'hard' });
    expect(nextPracticeStep(3, 'hard', 'won')).toEqual({ boardCount: 3, difficulty: 'extreme' });
  });

  test('Extreme -> next board count in BOARD_COUNTS order at Easy (4 -> 6 -> 8, no 5-/7-out)', () => {
    expect(nextPracticeStep(1, 'extreme', 'won')).toEqual({ boardCount: 2, difficulty: 'easy' });
    expect(nextPracticeStep(3, 'extreme', 'won')).toEqual({ boardCount: 4, difficulty: 'easy' });
    expect(nextPracticeStep(4, 'extreme', 'won')).toEqual({ boardCount: 6, difficulty: 'easy' });
    expect(nextPracticeStep(6, 'extreme', 'won')).toEqual({ boardCount: 8, difficulty: 'easy' });
  });

  test('8-out Extreme wraps to 1-out Easy', () => {
    expect(nextPracticeStep(8, 'extreme', 'won')).toEqual({ boardCount: 1, difficulty: 'easy' });
  });

  test('a loss (or an unfinished game) returns no step', () => {
    for (const n of PRACTICE_LEVELS) {
      for (const d of ['easy', 'hard', 'extreme'] as const) {
        expect(nextPracticeStep(n, d, 'lost')).toBeNull();
        expect(nextPracticeStep(n, d, 'playing')).toBeNull();
      }
    }
  });

  test('every step stays on the ladder', () => {
    for (const n of PRACTICE_LEVELS) {
      for (const d of ['easy', 'hard', 'extreme'] as const) {
        expect(PRACTICE_LEVELS).toContain(nextPracticeStep(n, d, 'won')!.boardCount);
      }
    }
  });
});

// ── Orchestration across stores + settings ───────────────────────────────────

describe('auto-advance after a win (what index.tsx calls)', () => {
  beforeEach(reset);

  test('1-out: Easy -> Hard -> Extreme -> 2-out Easy, with mode/board count/difficulty following', () => {
    finish(TOP, 'won');
    expect(TOP.progress.advancePractice()).toBe(true);
    expect(where()).toEqual({ level: 1, diff: 'hard' });
    expect(TOP.game.getState()).toMatchObject({ lastDifficulty: 'hard', gameStatus: 'playing' });
    finish(TOP, 'won');
    TOP.progress.advancePractice();
    expect(where()).toEqual({ level: 1, diff: 'extreme' });
    finish(TOP, 'won');
    TOP.progress.advancePractice();
    expect(TOP.settings.getState()).toMatchObject({ gameMode: 'quordle', boardCount: 2, difficulty: 'easy' });
    expect(TOP.quordle.getState()).toMatchObject({ boardCount: 2, difficulty: 'easy', gameStatus: 'playing' });
    expect(TOP.quordle.getState().guesses).toHaveLength(0);
    expect(TOP.game.getState().lastPracticeLevel).toBe(2);
  });

  test('n-out wins step the same way, and 8-out Extreme returns to 1-out Easy', () => {
    TOP.progress.goToPracticeBoard(3, 'extreme');
    finish(TOP, 'won');
    TOP.progress.advancePractice();
    expect(where()).toEqual({ level: 4, diff: 'easy' });

    TOP.progress.goToPracticeBoard(8, 'extreme');
    finish(TOP, 'won');
    TOP.progress.advancePractice();
    expect(where()).toEqual({ level: 1, diff: 'easy' });
    expect(TOP.settings.getState().gameMode).toBe('wordle');
    expect(TOP.daily.getState().activeWordleMode).toBe('practice');
  });

  test('the step is a manual switch: a previously visited board is restored, a new one is fresh', () => {
    TOP.game.getState().switchDifficulty('hard');             // visit Hard, type something
    TOP.settings.getState().setDifficulty('hard');
    TOP.game.setState({ currentGuess: 'RE' });
    const hardAnswer = TOP.game.getState().answer;
    TOP.game.getState().switchDifficulty('easy');
    TOP.settings.getState().setDifficulty('easy');
    finish(TOP, 'won');
    TOP.progress.advancePractice();                           // Easy won -> Hard
    expect(TOP.game.getState()).toMatchObject({ answer: hardAnswer, currentGuess: 'RE' });
    TOP.game.getState().switchDifficulty('extreme');          // never visited -> fresh
    expect(TOP.game.getState()).toMatchObject({ gameStatus: 'playing', currentGuess: '' });
  });

  test('a loss does nothing: no step, the lost board stays, manual switching still works', () => {
    finish(TOP, 'lost');
    expect(TOP.progress.advancePractice()).toBe(false);
    expect(where()).toEqual({ level: 1, diff: 'easy' });
    expect(TOP.game.getState().gameStatus).toBe('lost');

    TOP.game.getState().switchDifficulty('hard');             // pick another difficulty
    TOP.settings.getState().setDifficulty('hard');
    expect(TOP.game.getState().gameStatus).toBe('playing');
    TOP.progress.goToPracticeBoard(2, 'easy');                // pick another board count
    expect(where()).toEqual({ level: 2, diff: 'easy' });
  });

  test('a loss never triggers a step — at 1-out and at n-out (the gate index.tsx relies on)', () => {
    finish(TOP, 'lost');
    expect(TOP.progress.nextPracticeStepFromScreen()).toBeNull();
    expect(TOP.progress.advancePractice()).toBe(false);
    expect(where()).toEqual({ level: 1, diff: 'easy' });

    for (const [n, d] of [[2, 'easy'], [3, 'extreme'], [8, 'extreme']] as const) {
      TOP.progress.goToPracticeBoard(n, d);
      finish(TOP, 'lost');
      expect(TOP.progress.nextPracticeStepFromScreen()).toBeNull();
      expect(TOP.progress.advancePractice()).toBe(false);
      expect(where()).toEqual({ level: n, diff: d });
      expect(TOP.quordle.getState().gameStatus).toBe('lost');
    }
  });

  test('mid-game there is no step either; a win is the only trigger', () => {
    expect(TOP.progress.nextPracticeStepFromScreen()).toBeNull();
    finish(TOP, 'won');
    expect(TOP.progress.nextPracticeStepFromScreen()).toEqual({ boardCount: 1, difficulty: 'hard' });
  });
});

// ── ↺ New Game clears only the game on screen ────────────────────────────────

describe('↺ New Game', () => {
  beforeEach(reset);

  // Seed saved games: 1-out Easy/Hard/Extreme and 3-out Easy/Hard/Extreme, each with a marker guess.
  function seedAll(B: Bag) {
    for (const n of [1, 3]) {
      for (const d of ['easy', 'hard', 'extreme'] as const) {
        B.progress.goToPracticeBoard(n, d);
        if (n === 1) B.game.setState({ currentGuess: `1${d.slice(0, 2).toUpperCase()}` });
        else B.quordle.setState({ currentGuess: `3${d.slice(0, 2).toUpperCase()}` });
      }
    }
  }
  const marker1 = (B: Bag, d: string) =>
    B.game.getState().lastDifficulty === d ? B.game.getState().currentGuess : B.game.getState().snapshots[`en_us-${d}`]?.currentGuess;
  const marker3 = (B: Bag, d: string) =>
    B.quordle.getState().boardCount === 3 && B.quordle.getState().difficulty === d
      ? B.quordle.getState().currentGuess : B.quordle.getState().snapshots[`en_us-${d}-3`]?.currentGuess;

  test('1-out Hard: only that game is replaced; 1-out Easy/Extreme and the n-out games are kept', () => {
    seedAll(TOP);
    TOP.progress.goToPracticeBoard(1, 'hard');
    const oldAnswer = TOP.game.getState().answer;
    TOP.game.getState().newGame();

    expect(TOP.game.getState()).toMatchObject({ lastDifficulty: 'hard', gameStatus: 'playing', currentGuess: '' });
    expect(TOP.game.getState().answer).not.toBe(oldAnswer);
    expect(marker1(TOP, 'easy')).toBe('1EA');
    expect(marker1(TOP, 'extreme')).toBe('1EX');
    expect(marker3(TOP, 'easy')).toBe('3EA');
    expect(marker3(TOP, 'hard')).toBe('3HA');
    expect(marker3(TOP, 'extreme')).toBe('3EX');
  });

  test('3-out Extreme: all boards replaced together; 3-out Easy/Hard and the 1-out games are kept', () => {
    seedAll(TOP);
    TOP.progress.goToPracticeBoard(3, 'extreme');
    const oldAnswers = TOP.quordle.getState().answers;
    TOP.quordle.getState().newGame();

    const q = TOP.quordle.getState();
    expect(q).toMatchObject({ boardCount: 3, difficulty: 'extreme', gameStatus: 'playing', currentGuess: '' });
    expect(q.answers).toHaveLength(3);
    expect(q.answers.some((a, i) => a !== oldAnswers[i])).toBe(true);
    expect(marker3(TOP, 'easy')).toBe('3EA');
    expect(marker3(TOP, 'hard')).toBe('3HA');
    for (const d of ['easy', 'hard', 'extreme']) expect(marker1(TOP, d)).toBe(`1${d.slice(0, 2).toUpperCase()}`);
  });

  test('the new game survives a restart, and so do the games ↺ kept', async () => {
    for (const k of Object.keys(mockStorage)) delete mockStorage[k];
    const A = await boot();
    seedAll(A);
    A.progress.goToPracticeBoard(1, 'hard');
    A.game.getState().newGame();
    const fresh = A.game.getState().answer;
    A.progress.goToPracticeBoard(3, 'extreme');
    A.quordle.getState().newGame();
    const freshBoards = A.quordle.getState().answers;
    A.progress.goToPracticeBoard(1, 'hard');             // end on 1-out Hard, the game ↺ replaced
    await flush();

    const B = await boot();
    expect(B.game.getState()).toMatchObject({ lastDifficulty: 'hard', answer: fresh, currentGuess: '', gameStatus: 'playing' });
    expect(marker1(B, 'easy')).toBe('1EA');
    expect(marker1(B, 'extreme')).toBe('1EX');
    // 3-out Extreme is the idle live n-out board (we left it for 1-out), not a snapshot.
    expect(B.quordle.getState()).toMatchObject({ boardCount: 3, difficulty: 'extreme', currentGuess: '' });
    expect(B.quordle.getState().answers).toEqual(freshBoards);
    expect(marker3(B, 'easy')).toBe('3EA');
    expect(marker3(B, 'hard')).toBe('3HA');
  });
});

// ── Practice resets ──────────────────────────────────────────────────────────

const DIFFS = ['easy', 'hard', 'extreme'] as const;

function finishLevel(n: number, outcomes: ('won' | 'lost')[]) {
  outcomes.forEach((o, i) => {
    TOP.progress.goToPracticeBoard(n, DIFFS[i]);
    finish(TOP, o);
  });
}
// The board for (n, d) after switching to it.
function visit(n: number, d: 'easy' | 'hard' | 'extreme') {
  TOP.progress.goToPracticeBoard(n, d);
  const s = n === 1 ? TOP.game.getState() : TOP.quordle.getState();
  return { status: s.gameStatus, guesses: s.guesses.length, currentGuess: s.currentGuess };
}
const FRESH = { status: 'playing', guesses: 0, currentGuess: '' };

describe('↺ on a board count with all three difficulties finished', () => {
  beforeEach(reset);

  test.each([1, 3])('%i-out: all three are cleared and it lands on Easy', (n) => {
    TOP.progress.goToPracticeBoard(2, 'hard');
    TOP.quordle.setState({ currentGuess: 'RE' });            // another level's game
    finishLevel(n, ['lost', 'won', 'won']);                  // ends on Extreme
    expect(TOP.progress.isPracticeLevelFinished(n)).toBe(true);

    TOP.progress.practiceNewGame();
    expect(where()).toEqual({ level: n, diff: 'easy' });
    for (const d of DIFFS) expect(visit(n, d)).toEqual(FRESH);
    expect(visit(2, 'hard').currentGuess).toBe('RE');
  });

  test.each([1, 3])('%i-out: with one unfinished, only the game on screen is reset', (n) => {
    finishLevel(n, ['lost', 'won']);                         // Extreme never played
    TOP.progress.goToPracticeBoard(n, 'hard');
    TOP.progress.practiceNewGame();
    expect(where()).toEqual({ level: n, diff: 'hard' });
    expect(visit(n, 'hard')).toEqual(FRESH);
    expect(visit(n, 'easy').status).toBe('lost');
  });
});

describe('Restart Practice', () => {
  beforeEach(() => { reset(); for (const k of Object.keys(mockStorage)) delete mockStorage[k]; });

  const gbKeys = (snaps: Record<string, unknown>) =>
    JSON.stringify(Object.entries(snaps).filter(([k]) => k.startsWith('en_gb')).sort());
  const protectedState = () => JSON.stringify({
    games: TOP.daily.getState().games,
    answers: TOP.daily.getState().dailyAnswers,
    diff: TOP.daily.getState().activeDailyDifficulty,
    stats: useStatsStore.getState().byMode,
    gb: [gbKeys(TOP.game.getState().snapshots), gbKeys(TOP.quordle.getState().snapshots)],
  });

  const type = (n: number, currentGuess: string) =>
    n === 1 ? TOP.game.setState({ currentGuess }) : TOP.quordle.setState({ currentGuess });

  function seed() {
    TOP.settings.getState().setLanguage('en_gb');
    for (const n of [1, 2]) {                                // en_gb: a lost Easy and a typed Hard
      TOP.progress.goToPracticeBoard(n, 'easy'); finish(TOP, 'lost');
      TOP.progress.goToPracticeBoard(n, 'hard'); type(n, 'GB');
      TOP.progress.goToPracticeBoard(n, 'easy');
    }
    TOP.settings.getState().setLanguage('en_us');
    for (const n of PRACTICE_LEVELS) for (const d of DIFFS) {
      TOP.progress.goToPracticeBoard(n, d);
      type(n, 'RE');
    }
    TOP.daily.getState().startOrResumeDailyGame('easy');
    TOP.progress.goToDaily();                                // restart from Daily, n-out idle
  }

  test('clears all Practice for the language; Daily, stats and the other language are intact', () => {
    seed();
    const before = protectedState();
    expect(before).toContain('en_gb-hard');

    TOP.progress.restartPractice();
    expect(protectedState()).toBe(before);
    expect(where()).toEqual({ level: 1, diff: 'easy' });
    expect(TOP.daily.getState().activeWordleMode).toBe('practice');
    expect(TOP.game.getState().lastPracticeLevel).toBe(1);
    for (const n of PRACTICE_LEVELS) for (const d of DIFFS) expect(visit(n, d)).toEqual(FRESH);
  });

  test('cancel in the dialog changes nothing; confirm restarts', () => {
    seed();
    const spy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const all = () => JSON.stringify([TOP.settings, TOP.game, TOP.quordle, TOP.daily].map(s => s.getState()));
    const before = all();

    confirmRestartPractice(TOP.progress.restartPractice);
    const [, message, buttons] = spy.mock.calls[0];
    expect(message).toBe('Clear all Practice games, 1-out to 8-out?');
    buttons!.find(b => b.style === 'cancel')!.onPress?.();
    expect(all()).toBe(before);

    buttons!.find(b => b.style === 'destructive')!.onPress!();
    expect(TOP.daily.getState().activeWordleMode).toBe('practice');
    expect(TOP.game.getState().currentGuess).toBe('');
    spy.mockRestore();
  });
});

describe('long-press ↺ menu', () => {
  beforeEach(reset);

  const singleTap = jest.fn(() => TOP.progress.practiceNewGame()); // what the screen's ↺ calls
  const option = (label: string) => TOP.progress.practiceResetOptions(singleTap).find(o => o.label === label)!;
  const all = () => JSON.stringify([TOP.settings, TOP.game, TOP.quordle, TOP.daily].map(s => s.getState()));

  function seed(n: number) {
    for (const d of DIFFS) {
      TOP.progress.goToPracticeBoard(n, d);
      if (n === 1) TOP.game.setState({ currentGuess: 'RE' });
      else TOP.quordle.setState({ currentGuess: 'RE' });
    }
  }

  const RESTART = 'Restart Easy, Hard, Extreme';

  // One submitted guess on the live board: the game is now in progress.
  function guess(n: number) {
    const store = n === 1 ? TOP.game : TOP.quordle;
    const taken = n === 1 ? [TOP.game.getState().answer] : TOP.quordle.getState().answers;
    const currentGuess = ANSWERS.find(w => !taken.includes(w))!;
    if (n === 1) TOP.game.setState({ currentGuess });
    else TOP.quordle.setState({ currentGuess });
    store.getState().submitGuess();
    expect(store.getState().guesses).toHaveLength(1);
  }

  test.each([1, 3])('%i-out: the four options', (n) => {
    TOP.progress.goToPracticeBoard(n, 'easy');
    expect(TOP.progress.practiceResetOptions(singleTap).map(o => o.label))
      .toEqual(['New game', RESTART, 'Restart all Practice', 'Cancel']);
  });

  test.each([1, 3])('%i-out: New game is the single tap, replacing only the game on screen', (n) => {
    seed(n);
    singleTap.mockClear();
    option('New game').run();
    expect(singleTap).toHaveBeenCalledTimes(1);
    expect(visit(n, 'extreme')).toEqual(FRESH);
    expect(visit(n, 'easy').currentGuess).toBe('RE');
  });

  test.each([1, 3])('%i-out: Restart with nothing in progress acts at once, on that count only', (n) => {
    const other = n === 1 ? 3 : 1;
    seed(other);
    TOP.progress.goToPracticeBoard(other, 'easy');
    guess(other);                                            // in progress elsewhere does not count
    seed(n);                                                 // typed letters only: not in progress
    const spy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    option(RESTART).run();
    expect(spy).not.toHaveBeenCalled();
    expect(where()).toEqual({ level: n, diff: 'easy' });
    for (const d of DIFFS) expect(visit(n, d)).toEqual(FRESH);
    expect(visit(other, 'easy').guesses).toBe(1);
    spy.mockRestore();
  });

  // The game in progress is Easy, which is not the one on screen (Extreme).
  test.each([1, 3])('%i-out: Restart with a game in progress asks first', (n) => {
    seed(n);
    TOP.progress.goToPracticeBoard(n, 'easy');
    guess(n);
    TOP.progress.goToPracticeBoard(n, 'extreme');
    const spy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const before = all();
    option(RESTART).run();
    expect(spy).toHaveBeenCalledTimes(1);
    const buttons = spy.mock.calls[0][2]!;
    buttons.find(b => b.style === 'cancel')!.onPress?.();
    expect(all()).toBe(before);

    buttons.find(b => b.style === 'destructive')!.onPress!();
    expect(where()).toEqual({ level: n, diff: 'easy' });
    for (const d of DIFFS) expect(visit(n, d)).toEqual(FRESH);
    spy.mockRestore();
  });

  test('Restart all Practice asks first: cancelling keeps everything, confirming restarts', () => {
    seed(3);
    const spy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const before = all();
    option('Restart all Practice').run();
    const [, message, buttons] = spy.mock.calls[0];
    expect(message).toBe('Clear all Practice games, 1-out to 8-out?');
    buttons!.find(b => b.style === 'cancel')!.onPress?.();
    expect(all()).toBe(before);

    buttons!.find(b => b.style === 'destructive')!.onPress!();
    expect(where()).toEqual({ level: 1, diff: 'easy' });
    for (const d of DIFFS) expect(visit(3, d)).toEqual(FRESH);
    spy.mockRestore();
  });

  test('Cancel changes nothing', () => {
    seed(3);
    const before = all();
    singleTap.mockClear();
    option('Cancel').run();
    expect(all()).toBe(before);
    expect(singleTap).not.toHaveBeenCalled();
  });
});

// ── Daily <-> Practice ───────────────────────────────────────────────────────

describe('Daily <-> Practice', () => {
  beforeEach(reset);

  function goToDaily1Out() {
    // What cycling to 1-out while Daily is the flagged mode leaves behind.
    TOP.settings.getState().setBoardCount(1);
    TOP.settings.getState().setGameMode('wordle');
    TOP.daily.getState().setActiveWordleMode('daily');
    TOP.settings.getState().setDifficulty('extreme'); // daily's difficulty drifts settings
  }

  test('Daily -> Practice returns to the last Practice board: same n, difficulty, board state', () => {
    TOP.progress.goToPracticeBoard(3, 'hard');
    TOP.quordle.setState({ currentGuess: 'RE' });
    const answers = TOP.quordle.getState().answers;
    goToDaily1Out();

    TOP.progress.restoreLastPracticeBoard();
    expect(TOP.settings.getState()).toMatchObject({ gameMode: 'quordle', boardCount: 3, difficulty: 'hard' });
    expect(TOP.quordle.getState()).toMatchObject({ boardCount: 3, difficulty: 'hard', currentGuess: 'RE' });
    expect(TOP.quordle.getState().answers).toEqual(answers);
  });

  test('n-out -> Daily -> Practice: Daily is reachable from n-out, the n-out board and Daily state come back untouched', () => {
    TOP.progress.goToPracticeBoard(4, 'hard');
    TOP.quordle.setState({ currentGuess: 'RE' });
    const answers = TOP.quordle.getState().answers;
    const dailyBefore = JSON.stringify(TOP.daily.getState().games);

    TOP.progress.goToDaily();
    expect(TOP.settings.getState().gameMode).toBe('wordle'); // 1-out screen
    expect(TOP.daily.getState().activeWordleMode).toBe('daily');
    expect(JSON.stringify(TOP.daily.getState().games)).toBe(dailyBefore);
    expect(TOP.quordle.getState()).toMatchObject({ boardCount: 4, difficulty: 'hard', currentGuess: 'RE' });

    TOP.progress.restoreLastPracticeBoard();
    expect(TOP.settings.getState()).toMatchObject({ gameMode: 'quordle', boardCount: 4, difficulty: 'hard' });
    expect(TOP.quordle.getState()).toMatchObject({ boardCount: 4, difficulty: 'hard', currentGuess: 'RE' });
    expect(TOP.quordle.getState().answers).toEqual(answers);
    expect(JSON.stringify(TOP.daily.getState().games)).toBe(dailyBefore);
  });

  test('last Practice board at 1-out returns it at its own difficulty', () => {
    TOP.game.getState().switchDifficulty('hard');
    TOP.settings.getState().setDifficulty('hard');
    TOP.game.setState({ currentGuess: 'RE' });
    goToDaily1Out();
    TOP.progress.restoreLastPracticeBoard();
    expect(TOP.settings.getState()).toMatchObject({ gameMode: 'wordle', boardCount: 1, difficulty: 'hard' });
    expect(TOP.game.getState().currentGuess).toBe('RE');
    expect(TOP.daily.getState().activeWordleMode).toBe('practice');
  });

  test('no Practice history -> 1-out Easy', () => {
    goToDaily1Out();
    TOP.progress.restoreLastPracticeBoard();
    expect(TOP.settings.getState()).toMatchObject({ gameMode: 'wordle', boardCount: 1, difficulty: 'easy' });
    expect(TOP.daily.getState().activeWordleMode).toBe('practice');
  });

  test('Practice play, auto-advance and Practice -> Daily leave Daily state untouched', () => {
    const snap = () => JSON.stringify({
      games: TOP.daily.getState().games,
      answers: TOP.daily.getState().dailyAnswers,
      diff: TOP.daily.getState().activeDailyDifficulty,
    });
    const before = snap();
    finish(TOP, 'won');
    TOP.progress.advancePractice();
    TOP.progress.goToPracticeBoard(4, 'hard');
    finish(TOP, 'won');
    TOP.progress.advancePractice();
    TOP.daily.getState().setActiveWordleMode('daily');       // what the 📅 press does
    expect(snap()).toBe(before);
  });
});

// ── Moving from n-out to 1-out ───────────────────────────────────────────────

// selectBoardCount is what ◄/► (cycleTo) and the Settings board-count picker both call.
describe('n-out -> 1-out always lands on 1-out Practice', () => {
  beforeEach(() => { reset(); useSettingsStore.getState().setFirstLaunchDate('2026-01-01T00:00:00.000Z'); });

  function saved1Out() {
    TOP.progress.goToPracticeBoard(1, 'hard');
    TOP.game.setState({ currentGuess: 'RE' });
    return TOP.game.getState().answer;
  }
  function expect1OutPractice(B: Bag, answer: string) {
    expect(B.settings.getState()).toMatchObject({ gameMode: 'wordle', boardCount: 1, difficulty: 'hard' });
    expect(B.daily.getState().activeWordleMode).toBe('practice');
    expect(B.game.getState()).toMatchObject({ answer, currentGuess: 'RE', lastDifficulty: 'hard' });
  }

  test('2-out -> ◄ / Settings "Wordout" -> 1-out Practice, even with a stale Daily flag', () => {
    const answer = saved1Out();
    TOP.progress.selectBoardCount(2);
    expect(TOP.daily.getState().activeWordleMode).toBe('practice');
    TOP.daily.getState().setActiveWordleMode('daily');       // state saved by an earlier build
    TOP.progress.selectBoardCount(1);
    expect1OutPractice(TOP, answer);
  });

  test('Daily -> 🎮 -> 2-out -> ◄ -> 1-out Practice with its saved game', () => {
    const answer = saved1Out();
    TOP.progress.selectBoardCount(2);
    TOP.progress.goToDaily();
    TOP.settings.getState().setDifficulty('easy');           // daily drifts settings
    TOP.progress.restoreLastPracticeBoard();                 // 🎮 -> 2-out
    expect(where()).toEqual({ level: 2, diff: 'easy' });
    expect(TOP.daily.getState().activeWordleMode).toBe('practice');
    TOP.progress.selectBoardCount(1);
    expect1OutPractice(TOP, answer);
  });

  test('📅 from any board -> Daily, level 1, Daily games untouched', () => {
    const before = JSON.stringify(TOP.daily.getState().games);
    for (const n of PRACTICE_LEVELS) {
      TOP.progress.selectBoardCount(n);
      TOP.progress.goToDaily();
      expect(TOP.settings.getState()).toMatchObject({ gameMode: 'wordle', boardCount: 1 });
      expect(TOP.progress.currentPracticeLevel()).toBe(1);
      expect(TOP.daily.getState().activeWordleMode).toBe('daily');
      expect(JSON.stringify(TOP.daily.getState().games)).toBe(before);
    }
  });

  test('picking 1 board while already on 1-out Daily stays on Daily', () => {
    TOP.progress.goToDaily();
    TOP.progress.selectBoardCount(1);
    expect(TOP.daily.getState().activeWordleMode).toBe('daily');
  });
});

describe('startup routing', () => {
  beforeEach(() => { for (const k of Object.keys(mockStorage)) delete mockStorage[k]; });

  const utcDay = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

  // Puts Daily in a given state for the day `offset` days from today (UTC).
  function setDaily(B: Bag, offset: number, results: Partial<Record<'easy' | 'hard' | 'extreme', 'won' | 'lost'>>) {
    const games = { ...B.daily.getState().games };
    for (const [d, r] of Object.entries(results) as ['easy' | 'hard' | 'extreme', 'won' | 'lost'][]) {
      games[d] = { ...games[d], status: 'completed', solved: r === 'won', guesses: [{ word: 'CIGAR', results: [] }] };
    }
    B.daily.setState({ games, lastPlayedDate: utcDay(offset) });
  }
  const allWon = { easy: 'won', hard: 'won', extreme: 'won' } as const;

  // Launch once, then leave the app on a Practice board at level n with a marker typed.
  async function closedInPractice(n: number) {
    const A = await boot();
    A.progress.routeOnStartup();
    A.progress.goToPracticeBoard(n, 'hard');
    if (n === 1) A.game.setState({ currentGuess: 'RE' });
    else A.quordle.setState({ currentGuess: 'RE' });
    return A;
  }
  async function relaunch() {
    await flush();
    const B = await boot();
    B.progress.routeOnStartup();
    return B;
  }
  function expectDaily(B: Bag, diff: string) {
    expect(B.settings.getState()).toMatchObject({ gameMode: 'wordle', boardCount: 1 });
    expect(B.daily.getState()).toMatchObject({ activeWordleMode: 'daily', activeDailyDifficulty: diff });
  }
  function expectPractice(B: Bag, n: number) {
    expect(where(B)).toEqual({ level: n, diff: 'hard' });
    expect(B.daily.getState().activeWordleMode).toBe('practice');
    expect((n === 1 ? B.game : B.quordle).getState().currentGuess).toBe('RE');
  }

  test('first launch opens Daily Easy', async () => {
    const A = await boot();
    A.progress.routeOnStartup();
    expectDaily(A, 'easy');
    expect(A.settings.getState().firstLaunchDate).not.toBe('');
  });

  test.each([1, 2])('practising yesterday (%i-out) + new day -> Daily', async (n) => {
    const A = await closedInPractice(n);
    setDaily(A, -1, allWon);
    expectDaily(await relaunch(), 'easy');
  });

  test.each([1, 2])('closed in Practice (%i-out) with today\'s Daily shown but unfinished -> Daily', async (n) => {
    const A = await closedInPractice(n);
    A.progress.goToDaily();
    A.daily.getState().startOrResumeDailyGame('easy');       // what showing the board does
    A.progress.restoreLastPracticeBoard();
    const B = await relaunch();
    expectDaily(B, 'easy');
    B.progress.restoreLastPracticeBoard();                   // 🎮 still returns to the board left
    expectPractice(B, n);
  });

  test('Easy won, Hard unlocked and unplayed -> Daily Hard', async () => {
    const A = await closedInPractice(2);
    setDaily(A, 0, { easy: 'won' });
    expectDaily(await relaunch(), 'hard');
  });

  test.each([1, 2])('Daily done today + closed in Practice (%i-out) -> Practice with its saved game', async (n) => {
    const A = await closedInPractice(n);
    setDaily(A, 0, allWon);
    expectPractice(await relaunch(), n);
  });

  test('Daily Easy lost (nothing else unlocked) + closed in Practice -> Practice', async () => {
    const A = await closedInPractice(1);
    setDaily(A, 0, { easy: 'lost' });
    expectPractice(await relaunch(), 1);
  });

  test('a Daily in progress is unfinished -> Daily', async () => {
    const A = await closedInPractice(1);
    A.daily.getState().startOrResumeDailyGame('easy');
    const games = A.daily.getState().games;
    A.daily.setState({ games: { ...games, easy: { ...games.easy, guesses: [{ word: 'CIGAR', results: [] }] } } });
    expectDaily(await relaunch(), 'easy');
  });

  test('Daily all done: 📅 still shows the finished results', async () => {
    const A = await closedInPractice(2);
    setDaily(A, 0, allWon);
    const B = await relaunch();
    const before = JSON.stringify(B.daily.getState().games);
    B.progress.goToDaily();
    expect(B.daily.getState().activeWordleMode).toBe('daily');
    expect(B.settings.getState().gameMode).toBe('wordle');
    expect(JSON.stringify(B.daily.getState().games)).toBe(before);
    expect(B.daily.getState().games.easy.status).toBe('completed');
  });

  test('upgrading from n-out with no lastPracticeLevel: 🎮 still returns to that board', async () => {
    const A = await closedInPractice(4);
    A.game.getState().setLastPracticeLevel(1);
    const B = await relaunch();
    B.progress.restoreLastPracticeBoard();
    expect(where(B).level).toBe(4);
  });

  test('Daily done + in n-out never leaves a Daily flag behind', async () => {
    const A = await closedInPractice(2);
    A.daily.getState().setActiveWordleMode('daily');         // state saved by an earlier build
    setDaily(A, 0, allWon);
    expectPractice(await relaunch(), 2);
  });
});

// ── Restart: persistence + migration ─────────────────────────────────────────

describe('restart', () => {
  beforeEach(() => { for (const k of Object.keys(mockStorage)) delete mockStorage[k]; });

  test('1-out Practice board restores: difficulty, board state, other difficulties, no word re-roll', async () => {
    const A = await boot();
    A.progress.goToPracticeBoard(1, 'easy');
    finish(A, 'won');
    A.progress.advancePractice();                            // Hard
    const hardAnswer = A.game.getState().answer;
    const w = ANSWERS.find(x => x !== hardAnswer)!;
    A.game.setState({ currentGuess: w });
    A.game.getState().submitGuess();
    A.game.setState({ currentGuess: 'RE' });
    const easyAnswer = A.game.getState().snapshots['en_us-easy'].answer;
    await flush();

    const B = await boot();
    const g = B.game.getState();
    expect(g).toMatchObject({ lastDifficulty: 'hard', liveLanguage: 'en_us', currentGuess: 'RE', gameStatus: 'playing' });
    expect(g.answer).toBe(hardAnswer);
    expect(g.guesses.map(x => x.word)).toEqual([w]);
    expect(g.snapshots['en_us-easy']).toMatchObject({ answer: easyAnswer, gameStatus: 'won' });
    expect(B.settings.getState()).toMatchObject({ gameMode: 'wordle', difficulty: 'hard' });
  });

  test('n-out Practice board restores: board count, difficulty, boards, guesses, other games', async () => {
    const A = await boot();
    A.progress.goToPracticeBoard(4, 'easy');
    finish(A, 'won');
    A.progress.advancePractice();                            // 4-out Hard
    const hardAnswers = A.quordle.getState().answers;
    const w = ANSWERS.find(x => !hardAnswers.includes(x))!;
    A.quordle.setState({ currentGuess: w });
    A.quordle.getState().submitGuess();
    A.quordle.setState({ currentGuess: 'RE' });
    const easyAnswers = A.quordle.getState().snapshots['en_us-easy-4'].answers;
    await flush();

    const B = await boot();
    const q = B.quordle.getState();
    expect(q).toMatchObject({ boardCount: 4, difficulty: 'hard', liveLanguage: 'en_us', currentGuess: 'RE' });
    expect(q.answers).toEqual(hardAnswers);
    expect(q.guesses.map(x => x.word)).toEqual([w]);
    expect(q.snapshots['en_us-easy-4'].answers).toEqual(easyAnswers);
    expect(B.settings.getState()).toMatchObject({ gameMode: 'quordle', boardCount: 4, difficulty: 'hard' });
    expect(B.game.getState().lastPracticeLevel).toBe(4);
  });

  test('a restart does not move the player: a won/lost board comes back as it was', async () => {
    const A = await boot();
    finish(A, 'won');                                        // killed before the transition
    await flush();
    const B = await boot();
    expect(B.game.getState()).toMatchObject({ lastDifficulty: 'easy', gameStatus: 'won' });
    expect(B.settings.getState().difficulty).toBe('easy');
  });

  const V1_STATE = {
    answer: 'CIGAR',
    guesses: [{ word: 'ABACK', results: ['absent', 'absent', 'present', 'present', 'absent'] }],
    currentGuess: 'RE', gameStatus: 'playing', waveShown: false, celebrationShown: false,
    snapshots: {
      'en_us-easy': { answer: 'TENTH', guesses: [], currentGuess: '', gameStatus: 'won', waveShown: true, celebrationShown: true },
    },
    lastDifficulty: 'hard', liveLanguage: 'en_us',
  };

  test.each([
    ['v1 (round counter)', 1, { ...V1_STATE, round: { en_us: 3, en_gb: 1 } }],
    ['v2 (pendingAdvance flag)', 2, { ...V1_STATE, lastPracticeLevel: 3, pendingAdvance: true }],
  ])('migrates %s -> v3: board and snapshots carry over, retired fields dropped', async (_n, version, state) => {
    mockStorage['wordout-practice'] = JSON.stringify({ state, version });
    const B = await boot();
    const g = B.game.getState() as any;
    expect(g).toMatchObject({ answer: 'CIGAR', currentGuess: 'RE', lastDifficulty: 'hard', gameStatus: 'playing' });
    expect(g.guesses.map((x: any) => x.word)).toEqual(['ABACK']);
    expect(g.snapshots['en_us-easy'].answer).toBe('TENTH');
    expect(g.round).toBeUndefined();
    expect(g.pendingAdvance).toBeUndefined();
    expect(g.lastPracticeLevel).toBe(version === 2 ? 3 : 1);
  });
});

// ── Pre-existing bugs fixed alongside (persistence makes them permanent otherwise) ──────

describe('persisted state is not clobbered by settings drift/hydration', () => {
  beforeEach(reset);

  test('a settings language flip matching the n-out board\'s own language is a no-op (hydration order)', () => {
    TOP.progress.goToPracticeBoard(2, 'easy');
    TOP.quordle.setState({ liveLanguage: 'en_gb' });          // as rehydrated from storage
    const before = TOP.quordle.getState();
    useSettingsStore.setState({ language: 'en_gb' });         // settings hydration arrives later
    expect(TOP.quordle.getState().answers).toBe(before.answers);
    expect(TOP.quordle.getState().snapshots).toBe(before.snapshots);
    useSettingsStore.setState({ language: 'en_us' });
  });

  test('same for the 1-out board', () => {
    TOP.game.setState({ liveLanguage: 'en_gb', snapshots: {} });
    const before = TOP.game.getState().answer;
    useSettingsStore.setState({ language: 'en_gb' });
    expect(TOP.game.getState().answer).toBe(before);
    expect(TOP.game.getState().snapshots).toEqual({});
    useSettingsStore.setState({ language: 'en_us' });
  });

  test('resync keeps the mismatched n-out board as a snapshot instead of discarding it', () => {
    TOP.progress.goToPracticeBoard(4, 'hard');
    TOP.quordle.setState({ currentGuess: 'RE' });
    const answers = TOP.quordle.getState().answers;
    useSettingsStore.setState({ gameMode: 'quordle', boardCount: 2, difficulty: 'easy' });
    resyncQuordleToSettings();
    expect(TOP.quordle.getState().boardCount).toBe(2);
    expect(TOP.quordle.getState().snapshots['en_us-hard-4']).toMatchObject({ answers, currentGuess: 'RE' });
  });

  test('switching to the current difficulty is a no-op (1-out and n-out)', () => {
    TOP.game.setState({ currentGuess: 'RE' });
    TOP.game.getState().switchDifficulty('easy');
    expect(TOP.game.getState().currentGuess).toBe('RE');

    TOP.progress.goToPracticeBoard(2, 'easy');
    TOP.quordle.setState({ currentGuess: 'RE' });
    TOP.quordle.getState().switchDifficulty('easy');
    expect(TOP.quordle.getState().currentGuess).toBe('RE');
  });

  test('Settings-style n-out difficulty switch after a loss keeps the lost board and every other level', () => {
    TOP.progress.goToPracticeBoard(2, 'easy');
    finish(TOP, 'lost');
    TOP.progress.goToPracticeBoard(3, 'easy');
    TOP.progress.goToPracticeBoard(2, 'easy');
    expect(TOP.quordle.getState().gameStatus).toBe('lost');
    TOP.quordle.getState().switchDifficulty('hard');
    TOP.settings.getState().setDifficulty('hard');
    expect(TOP.quordle.getState()).toMatchObject({ boardCount: 2, difficulty: 'hard', gameStatus: 'playing' });
    expect(TOP.quordle.getState().snapshots['en_us-easy-2']).toBeDefined();
    expect(TOP.quordle.getState().snapshots['en_us-easy-3']).toBeDefined();
  });
});
