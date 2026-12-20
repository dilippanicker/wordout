/**
 * Practice rounds — "Practice #n", three games (Easy/Hard/Extreme) per round, auto-advance to
 * the next unfinished difficulty, rollover to n+1, persistence across restart.
 * Pure store logic only; the peek/transition timing lives in index.tsx (device-unverified).
 */
import { describe, test, expect, beforeEach, jest } from '@jest/globals';
import { nextPracticeTarget, PracticeStatus } from '../utils/practiceRound';
import { useSettingsStore, Difficulty } from '../store/settingsStore';
import { useGameStore } from '../store/gameStore';
import answersJson from '../assets/wordlists/answers_en_us.json';

// In-memory AsyncStorage shared across module registries, so a "restart" (fresh registry,
// same storage) really reads back what the first run persisted.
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

type Statuses = Record<Difficulty, PracticeStatus>;
const st = (easy: PracticeStatus, hard: PracticeStatus, extreme: PracticeStatus): Statuses => ({ easy, hard, extreme });

describe('nextPracticeTarget (pure)', () => {
  test('Easy -> Hard -> Extreme in order', () => {
    expect(nextPracticeTarget(st('won', undefined, undefined))).toBe('hard');
    expect(nextPracticeTarget(st('won', 'lost', undefined))).toBe('extreme');
  });

  test('a loss counts as finished, same as a win', () => {
    expect(nextPracticeTarget(st('lost', undefined, undefined))).toBe('hard');
  });

  test('out of order: Hard then Easy -> Extreme', () => {
    expect(nextPracticeTarget(st(undefined, 'won', undefined))).toBe('easy');
    expect(nextPracticeTarget(st('won', 'won', undefined))).toBe('extreme');
  });

  test('finishing Extreme first with Easy open goes to Easy, not to a new round', () => {
    expect(nextPracticeTarget(st(undefined, undefined, 'won'))).toBe('easy');
    expect(nextPracticeTarget(st('won', undefined, 'lost'))).toBe('hard');
  });

  test('an opened-but-unfinished game is still a target', () => {
    expect(nextPracticeTarget(st('won', 'playing', 'won'))).toBe('hard');
  });

  test('all three finished -> next-round', () => {
    expect(nextPracticeTarget(st('won', 'lost', 'won'))).toBe('next-round');
  });
});

function reset() {
  useSettingsStore.setState({ language: 'en_us', difficulty: 'easy' });
  useGameStore.setState({
    answer: 'CIGAR', guesses: [], currentGuess: '', gameStatus: 'playing', toast: null,
    waveShown: false, celebrationShown: false, snapshots: {},
    lastDifficulty: 'easy', liveLanguage: 'en_us', round: { en_us: 1, en_gb: 1 },
  });
}

// Finish the live board: win by guessing the answer, or lose with distinct wrong words.
function finish(store: typeof useGameStore, outcome: 'won' | 'lost') {
  const g = store.getState();
  if (outcome === 'won') {
    store.setState({ currentGuess: g.answer });
    store.getState().submitGuess();
  } else {
    const wrong = ANSWERS.filter(w => w !== g.answer).slice(0, 6);
    for (const w of wrong) {
      if (store.getState().gameStatus !== 'playing') break;
      store.setState({ currentGuess: w });
      store.getState().submitGuess();
    }
  }
  expect(store.getState().gameStatus).toBe(outcome);
}

// What the UI does after a finish: advance the store, then mirror to settings.
function advance(): Difficulty {
  const d = useGameStore.getState().advancePractice();
  useSettingsStore.setState({ difficulty: d });
  return d;
}

describe('practice round auto-advance (store)', () => {
  beforeEach(reset);

  test('Easy -> Hard -> Extreme -> round 2 at Easy with a clean slate', () => {
    finish(useGameStore, 'lost');             // a loss advances too (Hard-mode losses need legal guesses, so lose on Easy)
    expect(advance()).toBe('hard');
    finish(useGameStore, 'won');
    expect(advance()).toBe('extreme');
    finish(useGameStore, 'won');
    expect(advance()).toBe('easy');

    const s = useGameStore.getState();
    expect(s.round.en_us).toBe(2);
    expect(s.lastDifficulty).toBe('easy');
    expect(s.gameStatus).toBe('playing');
    expect(s.guesses).toHaveLength(0);
    expect(s.practiceStatuses()).toEqual(st('playing', undefined, undefined));
  });

  test('out of order: Hard first, then Easy, then Extreme; round does not advance early', () => {
    useGameStore.getState().switchDifficulty('hard');
    finish(useGameStore, 'won');
    expect(advance()).toBe('easy');           // first unfinished in order
    finish(useGameStore, 'won');
    expect(advance()).toBe('extreme');        // Hard + Easy done -> Extreme
    expect(useGameStore.getState().round.en_us).toBe(1);
  });

  test('finishing Extreme with Easy open does not roll the round', () => {
    useGameStore.getState().switchDifficulty('extreme');
    finish(useGameStore, 'lost');
    expect(advance()).toBe('easy');
    expect(useGameStore.getState().round.en_us).toBe(1);
  });

  test('a finished difficulty stays read-only when revisited', () => {
    const easyAnswer = useGameStore.getState().answer;
    finish(useGameStore, 'won');
    advance();                                 // now Hard
    useGameStore.getState().switchDifficulty('easy');
    const s = useGameStore.getState();
    expect(s.gameStatus).toBe('won');
    expect(s.answer).toBe(easyAnswer);
    s.addLetter('A');                          // no-op on a finished board
    expect(useGameStore.getState().currentGuess).toBe('');
  });

  test('next round discards only this language\'s snapshots', () => {
    useSettingsStore.setState({ language: 'en_gb' });   // saves en_us-easy, goes fresh en_gb
    useSettingsStore.setState({ language: 'en_us' });
    useGameStore.getState().switchDifficulty('hard');
    useGameStore.setState({ snapshots: { ...useGameStore.getState().snapshots, 'en_gb-easy': { answer: 'CIGAR', guesses: [], currentGuess: '', gameStatus: 'won', waveShown: true, celebrationShown: true } } });
    useGameStore.getState().startNextRound();
    const s = useGameStore.getState();
    expect(Object.keys(s.snapshots).filter(k => k.startsWith('en_us-'))).toHaveLength(0);
    expect(s.snapshots['en_gb-easy']).toBeDefined();
    expect(s.round).toEqual({ en_us: 2, en_gb: 1 });
  });

  test('newGame re-rolls only the current difficulty; the round\'s other games survive', () => {
    finish(useGameStore, 'won');
    advance();                                 // Hard live, Easy snapshot won
    useGameStore.getState().newGame();
    const s = useGameStore.getState();
    expect(s.lastDifficulty).toBe('hard');
    expect(s.round.en_us).toBe(1);
    expect(s.practiceStatuses().easy).toBe('won');
  });

  test('switching to the current difficulty is a no-op (does not re-roll or drop the board)', () => {
    useGameStore.setState({ currentGuess: 'RE' });
    const answer = useGameStore.getState().answer;
    useGameStore.getState().switchDifficulty('easy');
    expect(useGameStore.getState().answer).toBe(answer);
    expect(useGameStore.getState().currentGuess).toBe('RE');
  });

  test('max guesses and hard-mode follow the store\'s own difficulty, not drifted settings', () => {
    useGameStore.getState().switchDifficulty('extreme');   // 4 rows
    useSettingsStore.setState({ difficulty: 'easy' });     // settings drifted (e.g. Daily Easy)
    finish(useGameStore, 'lost');
    expect(useGameStore.getState().guesses).toHaveLength(4);
  });
});

describe('practice rounds survive restart', () => {
  test('mid-round state restores: round n, per-difficulty statuses, in-progress board, no word re-roll', async () => {
    for (const k of Object.keys(mockStorage)) delete mockStorage[k];

    let first!: typeof useGameStore;
    jest.isolateModules(() => { first = require('../store/gameStore').useGameStore; });
    // Round 2: Easy won, Hard in progress with one guess + a half-typed guess.
    first.setState({ round: { en_us: 2, en_gb: 1 } });
    first.setState({ answer: 'CIGAR' });
    finish(first, 'won');
    first.getState().advancePractice();                          // -> Hard
    const hardAnswer = first.getState().answer;
    const w = ANSWERS.find(x => x !== hardAnswer)!;
    first.setState({ currentGuess: w });
    first.getState().submitGuess();
    first.setState({ currentGuess: 'RE' });
    await new Promise(r => setImmediate(r));                     // let persist flush

    // "Restart": fresh module registry, same storage.
    let second!: typeof useGameStore;
    jest.isolateModules(() => { second = require('../store/gameStore').useGameStore; });
    await second.persist.rehydrate();

    const s = second.getState();
    expect(s.round.en_us).toBe(2);
    expect(s.lastDifficulty).toBe('hard');
    expect(s.answer).toBe(hardAnswer);
    expect(s.guesses.map(g => g.word)).toEqual([w]);
    expect(s.currentGuess).toBe('RE');
    expect(s.practiceStatuses()).toEqual(st('won', 'playing', undefined));
    expect(s.snapshots['en_us-easy'].answer).toBe('CIGAR');
  });
});
