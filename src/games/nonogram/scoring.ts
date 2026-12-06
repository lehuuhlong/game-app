/**
 * Nonogram deal and scoring, shared by the game (useNonogramEngine) and the server replay
 * (src/lib/replay). A puzzle is determined by the run seed and the difficulty.
 */

import { createRng } from '@/lib/seededRandom';
import { generateRandomPuzzle } from './generator';
import type { Difficulty, Puzzle } from './types';

export const DIFFICULTIES: Difficulty[] = ['EASY', 'MEDIUM', 'HARD'];
export const MAX_MISTAKES = 3;

export function dealNonogram(seed: string, difficulty: Difficulty): Puzzle {
  return generateRandomPuzzle(difficulty, createRng(seed, `nonogram:${difficulty}`));
}

const BASE_POINTS: Record<Difficulty, number> = { EASY: 100, MEDIUM: 300, HARD: 600 };
export const TARGET_TIME: Record<Difficulty, number> = { EASY: 90, MEDIUM: 240, HARD: 480 };

/** Score of a solved puzzle: base + time bonus + mistake bonus + no-hint bonus. */
export function nonogramScore(difficulty: Difficulty, seconds: number, mistakes: number, hints: number): number {
  const timeBonus = Math.max(0, Math.floor((TARGET_TIME[difficulty] - seconds) * 1.5));
  const mistakeBonus = mistakes === 0 ? 150 : mistakes === 1 ? 50 : 0;
  const hintBonus = hints === 0 ? 100 : 0;
  return BASE_POINTS[difficulty] + timeBonus + mistakeBonus + hintBonus;
}

/** Filled cells of a grid, row-major, as "0"/"1" characters. */
export function encodeFilled(grid: number[][]): string {
  return grid.map((row) => row.map((v) => (v === 1 ? '1' : '0')).join('')).join('');
}
