import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSettingsStore, Language, Difficulty, maxGuessesForDifficulty } from './settingsStore';
import { useStatsStore } from './statsStore';
import answerListEnUs from '../assets/wordlists/answers_en_us.json';
import answerListEnGb from '../assets/wordlists/answers_en_gb.json';
import guessListEnUs from '../assets/wordlists/guesses_en_us.json';
import guessListEnGb from '../assets/wordlists/guesses_en_gb.json';

const ANSWERS: Record<Language, string[]> = {
  en_us: (answerListEnUs as string[]).map(w => w.toUpperCase()),
  en_gb: (answerListEnGb as string[]).map(w => w.toUpperCase()),
};

export const WORD_COUNT_ANSWERS: Record<Language, number> = {
  en_us: (answerListEnUs as string[]).length,
  en_gb: (answerListEnGb as string[]).length,
};

export const WORD_COUNT_GUESSES: Record<Language, number> = {
  en_us: (answerListEnUs as string[]).length + (guessListEnUs as string[]).length,
  en_gb: (answerListEnGb as string[]).length + (guessListEnGb as string[]).length,
};

// Union answers into valid words so no answer is ever rejected as invalid.
const VALID_WORDS: Record<Language, Set<string>> = {
  en_us: new Set([...ANSWERS.en_us, ...(guessListEnUs as string[]).map(w => w.toUpperCase())]),
  en_gb: new Set([...ANSWERS.en_gb, ...(guessListEnGb as string[]).map(w => w.toUpperCase())]),
};

export type LetterResult = 'correct' | 'present' | 'absent';

export interface GuessResult {
  word: string;
  results: LetterResult[];
}

export type GameStatus = 'playing' | 'won' | 'lost';

interface PracticeSnapshot {
  answer: string;
  guesses: GuessResult[];
  currentGuess: string;
  gameStatus: GameStatus;
  waveShown: boolean;
  celebrationShown: boolean;
}

interface GameState {
  answer: string;
  guesses: GuessResult[];
  currentGuess: string;
  gameStatus: GameStatus;
  toast: string | null;
  waveShown: boolean;
  celebrationShown: boolean;
  snapshots: Record<string, PracticeSnapshot>;
  // The difficulty the LIVE board was built for. Also what callers entering practice from
  // elsewhere (quordle, daily) restore, instead of leaving whatever difficulty was last
  // active there. All switch*/submit logic keys off this, never settingsStore.difficulty,
  // which drifts whenever 1-out/Daily is entered (same bug class as quordleStore, v1.9.2).
  lastDifficulty: Difficulty;
  // Language the live board belongs to. switchLanguage keys off this (not the `old` argument),
  // so a settings hydration that flips the language can't re-save a rehydrated board under the
  // wrong key.
  liveLanguage: Language;
  // The level (board count) of the last Practice board shown — Daily→Practice returns to it.
  // Lives here because this store owns the practice persistence key (n-out boards are in
  // quordleStore).
  lastPracticeLevel: number;
  setLastPracticeLevel: (n: number) => void;
  addLetter: (letter: string) => void;
  removeLetter: () => void;
  submitGuess: () => void;
  clearToast: () => void;
  clearCurrentGuess: () => void;
  setCurrentGuess: (guess: string) => void;
  setWaveShown: (v: boolean) => void;
  setCelebrationShown: (v: boolean) => void;
  newGame: () => void;
  // Clears every difficulty's 1-out game for the live language and leaves a fresh Easy board.
  resetPracticeGames: () => void;
  switchDifficulty: (difficulty: Difficulty) => void;
  // Snapshot-aware language switch, mirroring switchDifficulty — called from the
  // settingsStore subscribe below, which has both the old and new language in hand.
  switchLanguage: (oldLanguage: Language, newLanguage: Language) => void;
}

function snapshotKey(language: Language, difficulty: Difficulty): string {
  return `${language}-${difficulty}`;
}

function pickAnswer(language: Language): string {
  const list = ANSWERS[language];
  return list[Math.floor(Math.random() * list.length)];
}

function evaluateGuess(guess: string, answer: string): LetterResult[] {
  const result: LetterResult[] = Array(5).fill('absent');
  const answerUsed = Array(5).fill(false);

  for (let i = 0; i < 5; i++) {
    if (guess[i] === answer[i]) {
      result[i] = 'correct';
      answerUsed[i] = true;
    }
  }

  for (let i = 0; i < 5; i++) {
    if (result[i] === 'correct') continue;
    for (let j = 0; j < 5; j++) {
      if (!answerUsed[j] && guess[i] === answer[j]) {
        result[i] = 'present';
        answerUsed[j] = true;
        break;
      }
    }
  }

  return result;
}

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th'];

function checkHardModeConstraints(guesses: GuessResult[], guess: string): string | null {
  const requiredAtPos = new Map<number, string>();
  const requiredLetters = new Set<string>();

  for (const { word, results } of guesses) {
    for (let i = 0; i < 5; i++) {
      if (results[i] === 'correct') requiredAtPos.set(i, word[i]);
      else if (results[i] === 'present') requiredLetters.add(word[i]);
    }
  }

  for (const [pos, letter] of requiredAtPos) {
    if (guess[pos] !== letter) return `${ORDINALS[pos]} letter must be ${letter}`;
  }

  const lockedLetters = new Set(requiredAtPos.values());
  for (const letter of requiredLetters) {
    if (!lockedLetters.has(letter) && !guess.includes(letter)) return `Guess must contain ${letter}`;
  }

  return null;
}

function freshGame(language: Language) {
  return {
    answer: pickAnswer(language),
    guesses: [] as GuessResult[],
    currentGuess: '',
    gameStatus: 'playing' as GameStatus,
    waveShown: false,
    celebrationShown: false,
  };
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
  answer: pickAnswer(useSettingsStore.getState().language),
  guesses: [],
  currentGuess: '',
  gameStatus: 'playing',
  toast: null,
  waveShown: false,
  celebrationShown: false,
  snapshots: {},
  lastDifficulty: 'easy',
  liveLanguage: useSettingsStore.getState().language,
  lastPracticeLevel: 1,
  setLastPracticeLevel: (n) => set({ lastPracticeLevel: n }),

  addLetter: (letter) => {
    const { currentGuess, gameStatus } = get();
    if (gameStatus !== 'playing' || currentGuess.length >= 5) return;
    set({ currentGuess: currentGuess + letter });
  },

  removeLetter: () => {
    const { currentGuess } = get();
    if (currentGuess.length === 0) return;
    set({ currentGuess: currentGuess.slice(0, -1) });
  },

  submitGuess: () => {
    const { currentGuess, answer, guesses, gameStatus, lastDifficulty: difficulty } = get();
    if (gameStatus !== 'playing') return;

    if (currentGuess.length < 5) {
      set({ toast: 'Too short' });
      return;
    }

    const { language } = useSettingsStore.getState();
    const maxGuesses = maxGuessesForDifficulty(difficulty, 1);

    if (!VALID_WORDS[language].has(currentGuess)) {
      set({ toast: 'Not in word list' });
      return;
    }

    if (guesses.some(g => g.word === currentGuess)) {
      set({ toast: 'Already guessed' });
      return;
    }

    if (difficulty === 'hard') {
      const violation = checkHardModeConstraints(guesses, currentGuess);
      if (violation) {
        set({ toast: violation });
        return;
      }
    }

    const results = evaluateGuess(currentGuess, answer);
    const newGuesses = [...guesses, { word: currentGuess, results }];
    const won = currentGuess === answer;
    const lost = !won && newGuesses.length >= maxGuesses;

    set({
      guesses: newGuesses,
      currentGuess: '',
      gameStatus: won ? 'won' : lost ? 'lost' : 'playing',
    });

    if (won || lost) {
      useStatsStore.getState().recordResult(won, newGuesses.length, 'wordle');
      if (won) useSettingsStore.getState().incrementTotalWins();
    }
  },

  clearToast: () => set({ toast: null }),
  clearCurrentGuess: () => set({ currentGuess: '' }),
  setCurrentGuess: (guess) => set({ currentGuess: guess }),
  setWaveShown: (v) => set({ waveShown: v }),
  setCelebrationShown: (v) => set({ celebrationShown: v }),

  newGame: () => {
    // Explicit new game (↺): discards only the game on screen — a fresh word for this language +
    // difficulty. Saved games for other difficulties are kept (as are all n-out games, which live
    // in quordleStore).
    const { liveLanguage, lastDifficulty, snapshots } = get();
    const kept = { ...snapshots };
    delete kept[snapshotKey(liveLanguage, lastDifficulty)];
    set({ ...freshGame(liveLanguage), toast: null, snapshots: kept });
  },

  resetPracticeGames: () => {
    // Replace and delete in one set: switching would save the old board straight back.
    const { liveLanguage, snapshots } = get();
    const kept = { ...snapshots };
    for (const d of ['easy', 'hard', 'extreme'] as const) delete kept[snapshotKey(liveLanguage, d)];
    set({ ...freshGame(liveLanguage), lastDifficulty: 'easy', toast: null, snapshots: kept });
  },

  switchDifficulty: (newDiff) => {
    const { liveLanguage: language, lastDifficulty: currDiff, answer, guesses, currentGuess, gameStatus, waveShown, celebrationShown, snapshots } = get();
    if (newDiff === currDiff) return;
    // Snapshot current difficulty state before switching
    const newSnapshots = {
      ...snapshots,
      [snapshotKey(language, currDiff)]: { answer, guesses, currentGuess, gameStatus, waveShown, celebrationShown },
    };
    const snap = snapshots[snapshotKey(language, newDiff)];
    if (snap) {
      set({ ...snap, snapshots: newSnapshots, lastDifficulty: newDiff, toast: null });
    } else {
      set({ ...freshGame(language), toast: null, snapshots: newSnapshots, lastDifficulty: newDiff });
    }
  },

  switchLanguage: (_oldLanguage, newLanguage) => {
    const { liveLanguage: oldLanguage, lastDifficulty: difficulty, answer, guesses, currentGuess, gameStatus, waveShown, celebrationShown, snapshots } = get();
    if (oldLanguage === newLanguage) return;
    const newSnapshots = {
      ...snapshots,
      [snapshotKey(oldLanguage, difficulty)]: { answer, guesses, currentGuess, gameStatus, waveShown, celebrationShown },
    };
    const snap = snapshots[snapshotKey(newLanguage, difficulty)];
    if (snap) {
      set({ ...snap, snapshots: newSnapshots, liveLanguage: newLanguage, toast: null });
    } else {
      set({ ...freshGame(newLanguage), toast: null, snapshots: newSnapshots, liveLanguage: newLanguage });
    }
  },
    }),
    {
      // 1-out Practice survives restart: the live board and the other difficulties' snapshots.
      // Answers are stored (practice words are random, not seeded), so a restart never re-rolls
      // a word. n-out boards persist in quordleStore under 'wordout-practice-multi'.
      // Unreleased history: v1 stored a per-language `round` counter, v2 a `pendingAdvance`
      // flag; v3 drops both — the live board and snapshots carry over untouched.
      name: 'wordout-practice',
      storage: createJSONStorage(() => AsyncStorage),
      version: 3,
      migrate: (persisted: any, fromVersion: number) => {
        if (fromVersion < 3 && persisted) {
          const { round: _round, pendingAdvance: _pending, ...rest } = persisted;
          return rest;
        }
        return persisted;
      },
      partialize: (s) => ({
        answer: s.answer,
        guesses: s.guesses,
        currentGuess: s.currentGuess,
        gameStatus: s.gameStatus,
        waveShown: s.waveShown,
        celebrationShown: s.celebrationShown,
        snapshots: s.snapshots,
        lastDifficulty: s.lastDifficulty,
        liveLanguage: s.liveLanguage,
        lastPracticeLevel: s.lastPracticeLevel,
      }),
    },
  ),
);

// Language switches are snapshot-aware, same as difficulty — see switchLanguage.
// The subscribe callback fires after settingsStore has already committed the new language,
// so prev/curr here are the only place both the old and new language are available together.
useSettingsStore.subscribe((curr, prev) => {
  if (curr.language !== prev.language) {
    useGameStore.getState().switchLanguage(prev.language, curr.language);
  }
});
