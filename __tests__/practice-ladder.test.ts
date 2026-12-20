/**
 * Practice ladder — n-out levels (1,2,3,4,6,8), three games (Easy/Hard/Extreme) per level,
 * auto-advance on WIN only, persistence of 1-out and n-out boards, Daily <-> Practice.
 * Orchestration tests call the same practiceProgress functions index.tsx calls; restart tests
 * boot a fresh module registry over the same mocked storage. The peek timing and the
 * "advance only after a win" gate live in index.tsx (device-unverified).
 */
import { describe, test, expect, beforeEach, jest } from '@jest/globals';
import { nextPracticeTarget, LevelStatuses, PracticeStatus, PRACTICE_LEVELS } from '../utils/practiceRound';
import { useSettingsStore, Difficulty } from '../store/settingsStore';
import { useGameStore } from '../store/gameStore';
import { useQuordleStore, resyncQuordleToSettings } from '../store/quordleStore';
import { useDailyStore } from '../store/dailyStore';
import * as progressTop from '../store/practiceProgress';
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

const st = (easy: PracticeStatus, hard: PracticeStatus, extreme: PracticeStatus): LevelStatuses => ({ easy, hard, extreme });
const OPEN = st(undefined, undefined, undefined);
const DONE = st('won', 'lost', 'won');
function ladder(over: Record<number, LevelStatuses> = {}): Record<number, LevelStatuses> {
  const out: Record<number, LevelStatuses> = {};
  for (const n of PRACTICE_LEVELS) out[n] = over[n] ?? OPEN;
  return out;
}

// Finish the live practice board (1-out or n-out). Losses use legal Easy/Extreme guesses
// (Hard mode would reject filler guesses).
function finish(B: Bag, outcome: 'won' | 'lost') {
  if (B.settings.getState().gameMode === 'quordle') {
    const q = B.quordle;
    if (outcome === 'won') {
      for (const a of [...q.getState().answers]) {
        if (q.getState().gameStatus !== 'playing') break;
        q.setState({ currentGuess: a });
        q.getState().submitGuess();
      }
    } else {
      const answers = q.getState().answers;
      for (const w of ANSWERS.filter(x => !answers.includes(x))) {
        if (q.getState().gameStatus !== 'playing') break;
        q.setState({ currentGuess: w });
        q.getState().submitGuess();
      }
    }
    expect(q.getState().gameStatus).toBe(outcome);
    return;
  }
  const g = B.game;
  if (outcome === 'won') {
    g.setState({ currentGuess: g.getState().answer });
    g.getState().submitGuess();
  } else {
    for (const w of ANSWERS.filter(x => x !== g.getState().answer)) {
      if (g.getState().gameStatus !== 'playing') break;
      g.setState({ currentGuess: w });
      g.getState().submitGuess();
    }
  }
  expect(g.getState().gameStatus).toBe(outcome);
}

function reset(B: Bag = TOP) {
  B.settings.setState({ language: 'en_us', difficulty: 'easy', gameMode: 'wordle', boardCount: 1 });
  B.game.setState({
    answer: 'CIGAR', guesses: [], currentGuess: '', gameStatus: 'playing', toast: null,
    waveShown: false, celebrationShown: false, snapshots: {}, lastDifficulty: 'easy',
    liveLanguage: 'en_us', lastPracticeLevel: 1, pendingAdvance: false,
  });
  B.quordle.getState().resetLevel(2);
  B.quordle.getState().resetLevel(2); // second call: live is level 2 now, so nothing else gets saved
  B.quordle.setState({ snapshots: {}, lastDifficultyByBoardCount: {} });
  B.daily.setState({ activeWordleMode: 'practice' });
}

const live = (B: Bag = TOP) => ({
  level: B.settings.getState().gameMode === 'quordle' ? B.settings.getState().boardCount : 1,
  diff: B.settings.getState().difficulty,
});

// ── Pure ladder logic ────────────────────────────────────────────────────────

describe('nextPracticeTarget (pure)', () => {
  test('within a level: first unfinished of Easy -> Hard -> Extreme; a loss counts as finished', () => {
    expect(nextPracticeTarget(ladder({ 1: st('won', undefined, undefined) }), 1)).toEqual({ boardCount: 1, difficulty: 'hard', fresh: false });
    expect(nextPracticeTarget(ladder({ 1: st('lost', 'won', undefined) }), 1).difficulty).toBe('extreme');
  });

  test('out of order: Hard first -> Easy; Hard then Easy -> Extreme; Extreme first with Easy open -> Easy', () => {
    expect(nextPracticeTarget(ladder({ 1: st(undefined, 'won', undefined) }), 1).difficulty).toBe('easy');
    expect(nextPracticeTarget(ladder({ 1: st('won', 'won', undefined) }), 1).difficulty).toBe('extreme');
    expect(nextPracticeTarget(ladder({ 1: st(undefined, undefined, 'won') }), 1).difficulty).toBe('easy');
  });

  test('an opened-but-unfinished game is still a target', () => {
    expect(nextPracticeTarget(ladder({ 3: st('won', 'playing', 'won') }), 3).difficulty).toBe('hard');
  });

  test('level finished -> next level on the ladder (4 -> 6 -> 8, there is no 5-out/7-out)', () => {
    expect(nextPracticeTarget(ladder({ 1: DONE }), 1)).toEqual({ boardCount: 2, difficulty: 'easy', fresh: false });
    expect(nextPracticeTarget(ladder({ 4: DONE }), 4)).toEqual({ boardCount: 6, difficulty: 'easy', fresh: false });
    expect(nextPracticeTarget(ladder({ 6: DONE }), 6).boardCount).toBe(8);
  });

  test('skips fully finished levels, landing on the first unfinished game above', () => {
    expect(nextPracticeTarget(ladder({ 1: DONE, 2: DONE, 3: st('won', undefined, undefined) }), 1))
      .toEqual({ boardCount: 3, difficulty: 'hard', fresh: false });
  });

  test('8-out finished (or nothing unfinished above) wraps to a FRESH 8-out at Easy', () => {
    expect(nextPracticeTarget(ladder({ 8: DONE }), 8)).toEqual({ boardCount: 8, difficulty: 'easy', fresh: true });
    expect(nextPracticeTarget(ladder({ 4: DONE, 6: DONE, 8: DONE }), 4).fresh).toBe(true);
  });
});

// ── Orchestration across stores + settings ───────────────────────────────────

describe('win advances within a level and across levels', () => {
  beforeEach(() => reset());

  test('1-out: Easy -> Hard -> Extreme -> 2-out Easy (board count, mode and difficulty all follow)', () => {
    finish(TOP, 'won');
    expect(TOP.game.getState().pendingAdvance).toBe(true);
    TOP.progress.advancePractice();
    expect(live()).toEqual({ level: 1, diff: 'hard' });
    finish(TOP, 'won');
    TOP.progress.advancePractice();
    expect(live()).toEqual({ level: 1, diff: 'extreme' });
    finish(TOP, 'won');
    TOP.progress.advancePractice();

    expect(TOP.settings.getState()).toMatchObject({ gameMode: 'quordle', boardCount: 2, difficulty: 'easy' });
    const q = TOP.quordle.getState();
    expect(q).toMatchObject({ boardCount: 2, difficulty: 'easy', gameStatus: 'playing' });
    expect(q.guesses).toHaveLength(0);
    expect(TOP.game.getState().lastPracticeLevel).toBe(2);
    expect(TOP.game.getState().pendingAdvance).toBe(false);
  });

  test('n-out wins advance the same way, and an out-of-order finish targets the first unfinished', () => {
    TOP.progress.goToPracticeBoard(3, 'hard');
    finish(TOP, 'won');
    TOP.progress.advancePractice();
    expect(live()).toEqual({ level: 3, diff: 'easy' });
    finish(TOP, 'won');
    TOP.progress.advancePractice();
    expect(live()).toEqual({ level: 3, diff: 'extreme' });
    finish(TOP, 'won');
    TOP.progress.advancePractice();
    expect(live()).toEqual({ level: 4, diff: 'easy' });
  });

  test('8-out wrap: all three finished -> fresh 8-out Easy with new words and nothing finished', () => {
    TOP.progress.goToPracticeBoard(8, 'easy');
    const firstWords = TOP.quordle.getState().answers;
    finish(TOP, 'won');
    TOP.progress.advancePractice();           // Hard
    finish(TOP, 'won');
    TOP.progress.advancePractice();           // Extreme
    finish(TOP, 'won');
    expect(TOP.progress.levelStatuses('en_us', 8)).toEqual(st('won', 'won', 'won'));

    TOP.progress.advancePractice();           // wrap
    expect(live()).toEqual({ level: 8, diff: 'easy' });
    const q = TOP.quordle.getState();
    expect(q.answers).not.toEqual(firstWords);
    expect(q.guesses).toHaveLength(0);
    expect(TOP.progress.levelStatuses('en_us', 8)).toEqual(st('playing', undefined, undefined));
  });
});

describe('a loss never moves the player', () => {
  beforeEach(() => reset());

  test('no pending advance after a loss; startup does not move; the lost board stays and counts as finished', () => {
    finish(TOP, 'lost');
    expect(TOP.game.getState().pendingAdvance).toBe(false);
    expect(TOP.progress.resumePracticeOnStartup()).toBe(false);
    expect(live()).toEqual({ level: 1, diff: 'easy' });
    expect(TOP.game.getState().gameStatus).toBe('lost');
    expect(TOP.progress.levelStatuses('en_us', 1).easy).toBe('lost');
  });

  test('switching difficulty, switching board count and ↺ all work after a loss', () => {
    finish(TOP, 'lost');
    // pick another difficulty
    TOP.game.getState().switchDifficulty('hard');
    TOP.settings.getState().setDifficulty('hard');
    expect(TOP.game.getState().gameStatus).toBe('playing');
    TOP.game.getState().switchDifficulty('easy');          // the lost board is still there, read-only
    expect(TOP.game.getState().gameStatus).toBe('lost');
    // pick another board count
    TOP.progress.goToPracticeBoard(2, 'easy');
    expect(live()).toEqual({ level: 2, diff: 'easy' });
    TOP.progress.goToPracticeBoard(1, 'easy');
    // ↺ on the finished lost game jumps to the next target (Hard, still unfinished here)
    TOP.progress.advancePractice();
    expect(live()).toEqual({ level: 1, diff: 'hard' });
  });

  test('↺ after the final loss in a level moves to the next level', () => {
    TOP.game.setState({ snapshots: {
      'en_us-hard': { answer: 'CIGAR', guesses: [], currentGuess: '', gameStatus: 'won', waveShown: true, celebrationShown: true },
      'en_us-extreme': { answer: 'CIGAR', guesses: [], currentGuess: '', gameStatus: 'won', waveShown: true, celebrationShown: true },
    } });
    finish(TOP, 'lost');                                    // Easy is the last unfinished game
    TOP.progress.advancePractice();
    expect(live()).toEqual({ level: 2, diff: 'easy' });
  });

  test('Settings-style n-out difficulty switch after a loss keeps the lost board and every other level', () => {
    TOP.progress.goToPracticeBoard(2, 'easy');
    finish(TOP, 'lost');
    TOP.progress.goToPracticeBoard(3, 'easy');
    TOP.progress.goToPracticeBoard(2, 'easy');              // the lost 2-out Easy board is restored
    expect(TOP.quordle.getState().gameStatus).toBe('lost');
    TOP.quordle.getState().switchDifficulty('hard');
    TOP.settings.getState().setDifficulty('hard');
    expect(TOP.quordle.getState()).toMatchObject({ boardCount: 2, difficulty: 'hard', gameStatus: 'playing' });
    expect(TOP.progress.levelStatuses('en_us', 2).easy).toBe('lost');
    expect(TOP.quordle.getState().snapshots['en_us-easy-3']).toBeDefined();
  });
});

describe('↺ New Game re-rolls only the current game', () => {
  beforeEach(() => reset());

  test('1-out: new word, still unfinished, level\'s other games untouched', () => {
    finish(TOP, 'won');
    TOP.progress.advancePractice();                          // Hard live
    const before = TOP.game.getState().answer;
    TOP.game.getState().newGame();
    expect(TOP.game.getState().answer).not.toBe(before);
    expect(TOP.progress.levelStatuses('en_us', 1)).toEqual(st('won', 'playing', undefined));
  });

  test('n-out: re-rolls the boards, other difficulties and levels survive', () => {
    TOP.progress.goToPracticeBoard(2, 'easy');
    finish(TOP, 'won');
    TOP.progress.advancePractice();                          // 2-out Hard
    const before = TOP.quordle.getState().answers;
    useSettingsStore.setState({ gameMode: 'quordle', boardCount: 2, difficulty: 'hard' });
    TOP.quordle.getState().newGame();
    expect(TOP.quordle.getState().answers).not.toEqual(before);
    expect(TOP.progress.levelStatuses('en_us', 2)).toEqual(st('won', 'playing', undefined));
  });
});

// ── Daily <-> Practice ───────────────────────────────────────────────────────

describe('Daily -> Practice', () => {
  beforeEach(() => reset());

  function goToDaily1Out() {
    // What cycling to 1-out while Daily is the flagged mode leaves behind.
    TOP.settings.getState().setBoardCount(1);
    TOP.settings.getState().setGameMode('wordle');
    TOP.daily.getState().setActiveWordleMode('daily');
    TOP.settings.getState().setDifficulty('extreme'); // daily's difficulty drifts settings
  }

  test('returns to the last Practice board: same n, same difficulty, same board state', () => {
    TOP.progress.goToPracticeBoard(3, 'hard');
    TOP.quordle.setState({ currentGuess: 'RE' });
    const answers = TOP.quordle.getState().answers;
    TOP.progress.markPracticeEntered(3);
    goToDaily1Out();

    TOP.progress.restoreLastPracticeBoard();
    expect(TOP.settings.getState()).toMatchObject({ gameMode: 'quordle', boardCount: 3, difficulty: 'hard' });
    expect(TOP.quordle.getState()).toMatchObject({ boardCount: 3, difficulty: 'hard', currentGuess: 'RE' });
    expect(TOP.quordle.getState().answers).toEqual(answers);
  });

  test('last Practice board at 1-out returns the 1-out board at its own difficulty', () => {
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

  test('Practice play and the Practice -> Daily switch leave Daily state untouched', () => {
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
    TOP.daily.getState().setActiveWordleMode('daily');       // what the 📅 press does
    expect(snap()).toBe(before);
  });
});

// ── Restart: persistence, rollover, migration ───────────────────────────────

describe('restart', () => {
  beforeEach(() => { for (const k of Object.keys(mockStorage)) delete mockStorage[k]; });

  test('multi-board game restores after restart: boards, guesses, other difficulties, other levels', async () => {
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
    A.progress.markPracticeEntered(4);
    await flush();

    const B = await boot();
    const q = B.quordle.getState();
    expect(q).toMatchObject({ boardCount: 4, difficulty: 'hard', liveLanguage: 'en_us', currentGuess: 'RE' });
    expect(q.answers).toEqual(hardAnswers);                  // no word re-rolled
    expect(q.guesses.map(g => g.word)).toEqual([w]);
    expect(q.snapshots['en_us-easy-4'].answers).toEqual(easyAnswers);
    expect(B.progress.levelStatuses('en_us', 4)).toEqual(st('won', 'playing', undefined));
    expect(B.settings.getState()).toMatchObject({ gameMode: 'quordle', boardCount: 4, difficulty: 'hard' });
    expect(B.game.getState().lastPracticeLevel).toBe(4);
  });

  test('startup rollover: a win whose transition never ran goes straight to the next target', async () => {
    const A = await boot();
    finish(A, 'won');                                        // killed here, before advancePractice
    await flush();

    const B = await boot();
    expect(B.game.getState().pendingAdvance).toBe(true);
    expect(B.progress.resumePracticeOnStartup()).toBe(true);
    expect(B.settings.getState()).toMatchObject({ difficulty: 'hard', gameMode: 'wordle' });
    expect(B.game.getState()).toMatchObject({ lastDifficulty: 'hard', gameStatus: 'playing', pendingAdvance: false });
  });

  test('startup rollover works for an n-out win too', async () => {
    const A = await boot();
    A.progress.goToPracticeBoard(2, 'easy');
    finish(A, 'won');
    await flush();
    const B = await boot();
    expect(B.progress.resumePracticeOnStartup()).toBe(true);
    expect(B.settings.getState()).toMatchObject({ boardCount: 2, difficulty: 'hard' });
  });

  test('startup after a LOSS restores the lost board and does not move', async () => {
    const A = await boot();
    finish(A, 'lost');
    await flush();
    const B = await boot();
    expect(B.progress.resumePracticeOnStartup()).toBe(false);
    expect(B.game.getState()).toMatchObject({ lastDifficulty: 'easy', gameStatus: 'lost' });
    expect(B.settings.getState().difficulty).toBe('easy');
  });

  test('reopening an old win after a manual switch does not move', async () => {
    const A = await boot();
    finish(A, 'won');                                        // Easy won, pending...
    A.game.getState().switchDifficulty('hard');              // ...player moves manually to Hard,
    A.settings.getState().setDifficulty('hard');
    A.game.getState().switchDifficulty('easy');              // then back to the old win
    A.settings.getState().setDifficulty('easy');
    await flush();
    const B = await boot();
    expect(B.progress.resumePracticeOnStartup()).toBe(false);
    expect(B.settings.getState().difficulty).toBe('easy');
    expect(B.game.getState().gameStatus).toBe('won');
  });

  test('v1 -> v2 migration: v1 data becomes the 1-out level, round counter dropped', async () => {
    mockStorage['wordout-practice'] = JSON.stringify({
      state: {
        answer: 'CIGAR',
        guesses: [{ word: 'ABACK', results: ['absent', 'absent', 'present', 'present', 'absent'] }],
        currentGuess: 'RE', gameStatus: 'playing', waveShown: false, celebrationShown: false,
        snapshots: {
          'en_us-easy': { answer: 'TENTH', guesses: [], currentGuess: '', gameStatus: 'won', waveShown: true, celebrationShown: true },
        },
        lastDifficulty: 'hard', liveLanguage: 'en_us',
        round: { en_us: 3, en_gb: 1 },
      },
      version: 1,
    });
    const B = await boot();
    const g = B.game.getState() as any;
    expect(g.answer).toBe('CIGAR');
    expect(g.guesses.map((x: any) => x.word)).toEqual(['ABACK']);
    expect(g.currentGuess).toBe('RE');
    expect(g.lastDifficulty).toBe('hard');
    expect(g.round).toBeUndefined();
    expect(g.lastPracticeLevel).toBe(1);
    expect(g.pendingAdvance).toBe(false);
    expect(B.progress.levelStatuses('en_us', 1)).toEqual(st('won', 'playing', undefined));
  });
});

// ── quordleStore hardening that persistence depends on ───────────────────────

describe('persisted n-out state is not clobbered by settings drift/hydration', () => {
  beforeEach(() => reset());

  test('a settings language flip that matches the board\'s own language is a no-op (hydration order)', () => {
    TOP.progress.goToPracticeBoard(2, 'easy');
    TOP.quordle.setState({ liveLanguage: 'en_gb' });          // as rehydrated from storage
    const before = TOP.quordle.getState();
    useSettingsStore.setState({ language: 'en_gb' });         // settings hydration arrives later
    expect(TOP.quordle.getState().answers).toBe(before.answers);
    expect(TOP.quordle.getState().snapshots).toBe(before.snapshots);   // nothing re-saved under a wrong key
    useSettingsStore.setState({ language: 'en_us' });
  });

  test('resync keeps the mismatched board as a snapshot instead of discarding it', () => {
    TOP.progress.goToPracticeBoard(4, 'hard');
    TOP.quordle.setState({ currentGuess: 'RE' });
    const answers = TOP.quordle.getState().answers;
    useSettingsStore.setState({ gameMode: 'quordle', boardCount: 2, difficulty: 'easy' });
    resyncQuordleToSettings();
    expect(TOP.quordle.getState().boardCount).toBe(2);
    expect(TOP.quordle.getState().snapshots['en_us-hard-4'].answers).toEqual(answers);
    expect(TOP.quordle.getState().snapshots['en_us-hard-4'].currentGuess).toBe('RE');
  });
});
