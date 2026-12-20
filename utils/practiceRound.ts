import type { Difficulty } from '@/store/settingsStore';

// Practice ladder: n-out board counts in play order (there is no 5-out or 7-out, so "next
// board count" means the next entry here, not n+1). Same values as settingsStore's BOARD_COUNTS.
export const PRACTICE_LEVELS = [1, 2, 3, 4, 6, 8] as const;
const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'hard', 'extreme'];

export interface PracticeStep {
  boardCount: number;
  difficulty: Difficulty;
}

// What Practice does after a game ends: Easy → Hard → Extreme → next board count at Easy, and
// after 8-out Extreme back to 1-out Easy. Only a win moves; anything else returns null (the
// player stays and moves on manually).
export function nextPracticeStep(
  boardCount: number,
  difficulty: Difficulty,
  outcome: 'won' | 'lost' | 'playing',
): PracticeStep | null {
  if (outcome !== 'won') return null;
  const d = DIFFICULTY_ORDER.indexOf(difficulty);
  if (d < DIFFICULTY_ORDER.length - 1) return { boardCount, difficulty: DIFFICULTY_ORDER[d + 1] };
  const lvl = PRACTICE_LEVELS.indexOf(boardCount as typeof PRACTICE_LEVELS[number]);
  return { boardCount: PRACTICE_LEVELS[(lvl + 1) % PRACTICE_LEVELS.length], difficulty: 'easy' };
}
