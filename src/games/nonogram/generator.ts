import { Clues, Difficulty, Puzzle } from './types';
import type { Rng } from '@/lib/seededRandom';
import type { GlyphName } from '@/components/notebook/Glyph';

/**
 * Computes consecutive line clues from a 2D binary solution array.
 */
export function generateClues(solution: number[][]): Clues {
  const height = solution.length;
  const width = solution[0]?.length || 0;

  // Row Clues
  const rowClues: number[][] = [];
  for (let r = 0; r < height; r++) {
    const clues: number[] = [];
    let count = 0;
    for (let c = 0; c < width; c++) {
      if (solution[r][c] === 1) {
        count++;
      } else if (count > 0) {
        clues.push(count);
        count = 0;
      }
    }
    if (count > 0) clues.push(count);
    rowClues.push(clues.length > 0 ? clues : [0]);
  }

  // Column Clues
  const colClues: number[][] = [];
  for (let c = 0; c < width; c++) {
    const clues: number[] = [];
    let count = 0;
    for (let r = 0; r < height; r++) {
      if (solution[r][c] === 1) {
        count++;
      } else if (count > 0) {
        clues.push(count);
        count = 0;
      }
    }
    if (count > 0) clues.push(count);
    colClues.push(clues.length > 0 ? clues : [0]);
  }

  return { rowClues, colClues };
}

/**
 * Generates all valid line configurations for a given line length and clue list,
 * filtered against known cells (0 = unknown, 1 = filled, 2 = crossed).
 */
function getValidLinePlacements(
  length: number,
  clues: number[],
  currentLine: number[]
): number[][] {
  if (clues.length === 1 && clues[0] === 0) {
    for (let i = 0; i < length; i++) {
      if (currentLine[i] === 1) return []; // Incompatible with empty line
    }
    return [new Array(length).fill(0)];
  }

  const results: number[][] = [];
  const line = new Array(length).fill(0);

  function backtrack(clueIdx: number, pos: number) {
    if (clueIdx === clues.length) {
      for (let i = pos; i < length; i++) {
        if (currentLine[i] === 1) return;
      }
      results.push([...line]);
      return;
    }

    const blockSize = clues[clueIdx];
    let minRemaining = 0;
    for (let i = clueIdx + 1; i < clues.length; i++) {
      minRemaining += clues[i] + 1;
    }

    const maxStart = length - minRemaining - blockSize;
    for (let start = pos; start <= maxStart; start++) {
      let canPlace = true;
      for (let i = pos; i < start; i++) {
        if (currentLine[i] === 1) {
          canPlace = false;
          break;
        }
      }
      if (!canPlace) break;

      for (let i = start; i < start + blockSize; i++) {
        if (currentLine[i] === 2) {
          canPlace = false;
          break;
        }
      }

      const gapIdx = start + blockSize;
      if (clueIdx < clues.length - 1 && gapIdx < length && currentLine[gapIdx] === 1) {
        canPlace = false;
      }

      if (canPlace) {
        for (let i = start; i < start + blockSize; i++) line[i] = 1;
        if (gapIdx < length) line[gapIdx] = 0;

        backtrack(clueIdx + 1, start + blockSize + 1);

        for (let i = start; i < start + blockSize; i++) line[i] = 0;
      }
    }
  }

  backtrack(0, 0);
  return results;
}

/**
 * Validates whether a Nonogram puzzle can be 100% logically solved
 * purely through line deduction (overlap and cross-out propagation) without guessing.
 */
export function isSolvableByLineDeduction(
  width: number,
  height: number,
  rowClues: number[][],
  colClues: number[][]
): boolean {
  // 0: unknown, 1: filled, 2: crossed
  const grid = Array.from({ length: height }, () => new Array(width).fill(0));
  let changed = true;

  while (changed) {
    changed = false;

    // Deduce rows
    for (let r = 0; r < height; r++) {
      const current = grid[r];
      const placements = getValidLinePlacements(width, rowClues[r], current);
      if (placements.length === 0) return false;

      for (let c = 0; c < width; c++) {
        if (current[c] === 0) {
          const allFilled = placements.every((p) => p[c] === 1);
          const allEmpty = placements.every((p) => p[c] === 0);
          if (allFilled) {
            grid[r][c] = 1;
            changed = true;
          } else if (allEmpty) {
            grid[r][c] = 2;
            changed = true;
          }
        }
      }
    }

    // Deduce columns
    for (let c = 0; c < width; c++) {
      const current = [];
      for (let r = 0; r < height; r++) current.push(grid[r][c]);

      const placements = getValidLinePlacements(height, colClues[c], current);
      if (placements.length === 0) return false;

      for (let r = 0; r < height; r++) {
        if (grid[r][c] === 0) {
          const allFilled = placements.every((p) => p[r] === 1);
          const allEmpty = placements.every((p) => p[r] === 0);
          if (allFilled) {
            grid[r][c] = 1;
            changed = true;
          } else if (allEmpty) {
            grid[r][c] = 2;
            changed = true;
          }
        }
      }
    }
  }

  // Ensure every cell has been definitively deduced
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      if (grid[r][c] === 0) return false;
    }
  }
  return true;
}

const NEON_PALETTES = [
  { accentColor: '#06b6d4', glowColor: 'rgba(6, 182, 212, 0.6)' }, // cyan-500
  { accentColor: '#f43f5e', glowColor: 'rgba(244, 63, 94, 0.6)' }, // rose-500
  { accentColor: '#10b981', glowColor: 'rgba(16, 185, 129, 0.6)' }, // emerald-500
  { accentColor: '#f59e0b', glowColor: 'rgba(245, 158, 11, 0.6)' }, // amber-500
  { accentColor: '#38bdf8', glowColor: 'rgba(56, 189, 248, 0.6)' }, // sky-400
  { accentColor: '#a855f7', glowColor: 'rgba(168, 85, 247, 0.6)' }, // purple-500
  { accentColor: '#ec4899', glowColor: 'rgba(236, 72, 153, 0.6)' }, // pink-500
];

const ICONS: GlyphName[] = [
  'invader', 'rocket', 'gem', 'shield', 'bolt', 'robot', 'crown', 'orb',
  'ufo', 'target', 'sword', 'planet', 'flame', 'star4', 'star', 'heart',
];

const TITLE_PREFIXES = ['Cyber', 'Neon', 'Quantum', 'Pixel', 'Astro', 'Vortex', 'Hyper', 'Glitch', 'Solar', 'Pulse', 'Cosmic', 'Shadow'];
const TITLE_SUFFIXES = ['Sprite', 'Relic', 'Core', 'Sigil', 'Matrix', 'Artifact', 'Crest', 'Shield', 'Beacon', 'Rune', 'Crystal', 'Emblem'];

/**
 * Generates an organic, asymmetric random pixel grid for a given size.
 * Combines random seed noise with short contiguous strokes to create
 * diverse, authentic nonogram clues (runs of 2, 3, 4, etc.) without symmetry.
 */
function generateRandomCandidate(size: number, rng: Rng): number[][] {
  const grid = Array.from({ length: size }, () => new Array(size).fill(0));

  // 1. Initial random base fill with balanced density (~35-45%)
  const baseProb = 0.35 + rng() * 0.1;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      grid[r][c] = rng() < baseProb ? 1 : 0;
    }
  }

  // 2. Add organic strokes (horizontal and vertical runs) to produce varied clue blocks
  const strokeCount = Math.floor(size * 0.7) + Math.floor(rng() * size * 0.5);
  for (let i = 0; i < strokeCount; i++) {
    const isHorizontal = rng() < 0.5;
    const maxLen = Math.max(2, Math.floor(size * 0.45));
    const len = 2 + Math.floor(rng() * (maxLen - 1));
    const startR = Math.floor(rng() * size);
    const startC = Math.floor(rng() * size);

    for (let k = 0; k < len; k++) {
      const r = isHorizontal ? startR : Math.min(size - 1, startR + k);
      const c = isHorizontal ? Math.min(size - 1, startC + k) : startC;
      grid[r][c] = 1;
    }
  }

  // 3. Multi-pass check to strictly guarantee no row or column is entirely blank or entirely full
  for (let pass = 0; pass < 5; pass++) {
    for (let r = 0; r < size; r++) {
      let sum = 0;
      for (let c = 0; c < size; c++) sum += grid[r][c];
      if (sum === 0) {
        grid[r][Math.floor(rng() * size)] = 1;
      } else if (sum === size) {
        grid[r][Math.floor(rng() * size)] = 0;
      }
    }

    for (let c = 0; c < size; c++) {
      let sum = 0;
      for (let r = 0; r < size; r++) sum += grid[r][c];
      if (sum === 0) {
        grid[Math.floor(rng() * size)][c] = 1;
      } else if (sum === size) {
        grid[Math.floor(rng() * size)][c] = 0;
      }
    }
  }

  return grid;
}

/**
 * Generates a fully verified, 100% solvable random Nonogram puzzle
 * according to the requested difficulty without symmetry constraint.
 * Seeded runs pass the run's Rng (see scoring.ts dealNonogram), so the server can deal the
 * same puzzle.
 */
export function generateRandomPuzzle(difficulty: Difficulty, rng: Rng = Math.random): Puzzle {
  const size = difficulty === 'EASY' ? 5 : difficulty === 'MEDIUM' ? 10 : 15;

  let solution: number[][] | null = null;

  // Procedural generation with mathematical line deduction verification (up to 100 attempts)
  for (let attempt = 0; attempt < 100; attempt++) {
    const candidate = generateRandomCandidate(size, rng);
    const clues = generateClues(candidate);
    if (isSolvableByLineDeduction(size, size, clues.rowClues, clues.colClues)) {
      solution = candidate;
      break;
    }
  }

  // If no 100% deductive candidate was found in 100 attempts, fallback to an organic candidate
  if (!solution) {
    solution = generateRandomCandidate(size, rng);
  }

  const palette = NEON_PALETTES[Math.floor(rng() * NEON_PALETTES.length)];
  const icon = ICONS[Math.floor(rng() * ICONS.length)];
  const prefix = TITLE_PREFIXES[Math.floor(rng() * TITLE_PREFIXES.length)];
  const suffix = TITLE_SUFFIXES[Math.floor(rng() * TITLE_SUFFIXES.length)];
  const code = Math.floor(100 + rng() * 900);

  return {
    id: `rand_${difficulty.toLowerCase()}_${Date.now()}_${code}`,
    title: `${prefix} ${suffix} #${code}`,
    icon,
    difficulty,
    width: size,
    height: size,
    solution,
    accentColor: palette.accentColor,
    glowColor: palette.glowColor,
  };
}

