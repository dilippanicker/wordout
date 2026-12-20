import type { Difficulty } from '@/store/settingsStore';

export const PRACTICE_DIFFICULTIES: Difficulty[] = ['easy', 'hard', 'extreme'];
// The Practice ladder: n-out levels in play order (there is no 5-out or 7-out, so "next level"
// means the next entry here, not n+1).
export const PRACTICE_LEVELS = [1, 2, 3, 4, 6, 8] as const;

// undefined = never opened at this level; 'playing' = opened, unfinished.
export type PracticeStatus = 'playing' | 'won' | 'lost' | undefined;
export type LevelStatuses = Record<Difficulty, PracticeStatus>;

export interface PracticeTarget {
  boardCount: number;
  difficulty: Difficulty;
  // True only for the wrap after the whole ladder is finished: the level's games are discarded
  // and replaced (new words, all three unfinished).
  fresh: boolean;
}

function firstUnfinished(s: LevelStatuses): Difficulty | null {
  for (const d of PRACTICE_DIFFICULTIES) {
    if (s[d] === undefined || s[d] === 'playing') return d;
  }
  return null;
}

// Where Practice goes next from level `current`: the first unfinished difficulty at this level
// (Easy → Hard → Extreme, not "the one after the current"), else the first unfinished game on
// a later level (skipping any level that is already fully finished, so the player never lands
// where there is nothing to play). If nothing is left anywhere above, wrap to a fresh 8-out.
export function nextPracticeTarget(
  levels: Record<number, LevelStatuses>,
  current: number,
): PracticeTarget {
  const here = firstUnfinished(levels[current]);
  if (here) return { boardCount: current, difficulty: here, fresh: false };

  const idx = PRACTICE_LEVELS.indexOf(current as typeof PRACTICE_LEVELS[number]);
  for (const n of PRACTICE_LEVELS.slice(idx + 1)) {
    const d = firstUnfinished(levels[n]);
    if (d) return { boardCount: n, difficulty: d, fresh: false };
  }
  return { boardCount: 8, difficulty: 'easy', fresh: true };
}
