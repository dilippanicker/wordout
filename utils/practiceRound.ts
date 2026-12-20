import type { Difficulty } from '@/store/settingsStore';

export const PRACTICE_DIFFICULTIES: Difficulty[] = ['easy', 'hard', 'extreme'];

// undefined = never opened in this round; 'playing' = opened, unfinished.
export type PracticeStatus = 'playing' | 'won' | 'lost' | undefined;

// Where Practice goes after a game finishes: the first unfinished difficulty in
// Easy → Hard → Extreme order (not "the one after the current"), so finishing Hard then Easy
// lands on Extreme, and finishing Extreme with Easy still open lands on Easy.
// All three finished → 'next-round' (round n+1, back at Easy).
export function nextPracticeTarget(
  statuses: Record<Difficulty, PracticeStatus>,
): Difficulty | 'next-round' {
  for (const d of PRACTICE_DIFFICULTIES) {
    if (statuses[d] === undefined || statuses[d] === 'playing') return d;
  }
  return 'next-round';
}

// The difficulty the header should peek at before the transition.
export function practiceTargetDifficulty(target: Difficulty | 'next-round'): Difficulty {
  return target === 'next-round' ? 'easy' : target;
}
