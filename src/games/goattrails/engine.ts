import { createRng, randInt } from '@/lib/seededRandom';
import { ALL_GARDENS } from '@/config/tet2027';

export const UNDO = -1;
export const RESET = -2;

// Row-major: start, gate, trees (#), envelopes ($). The second value is
// the shortest number of steps visiting all three envelopes before the gate.
export const GARDENS = [
  ['....G$..#..#.#$..$..S#...', 12],
  ['..$.G.$....#.$...##.##..S', 10],
  ['G#......#.$$....##$#S....', 10],
  ['G.##S..$#......$...$.#..#', 14],
  ['#...$.#.#$......#.$.G.#.S', 14],
  ['G...#$.#$..#..##...$S....', 14],
  ['....$.##.$...#..#...G.$#S', 16],
  ['.$..S...##.#....$.#$G#...', 16],
  ['....G#$..#.#.......$S##.$', 16],
] as const;

export interface Trail {
  gardens: number[];
  level: number;
  path: number[];
  steps: number;
  total: number;
  score: number;
}

export function startTrail(seed: string, started: number): Trail {
  const rng = createRng(seed);
  const gardens = [0, 3, 6].map((base) => base + (started >= ALL_GARDENS ? randInt(rng, 3) : 0));
  return { gardens, level: 0, path: [GARDENS[gardens[0]][0].indexOf('S')], steps: 0, total: 0, score: 0 };
}

export function garden(s: Trail) {
  return GARDENS[s.gardens[s.level]];
}

export function envelopes(s: Trail) {
  const [cells] = garden(s);
  return s.path.filter((cell) => cells[cell] === '$').length;
}

export function canMove(s: Trail, to: number) {
  if (s.level >= 3 || !Number.isInteger(to) || to < 0 || to >= 25 || s.path.includes(to)) return false;
  const from = s.path[s.path.length - 1];
  const distance = Math.abs((from % 5) - (to % 5)) + Math.abs(Math.floor(from / 5) - Math.floor(to / 5));
  const item = garden(s)[0][to];
  return distance === 1 && item !== '#' && (item !== 'G' || envelopes(s) === 3);
}

// Undo and reset restore pickups through the path, never refunding steps.
export function move(s: Trail, to: number): Trail | null {
  if (s.level >= 3) return null;
  if (to === RESET || to === UNDO) {
    return s.path.length > 1 ? { ...s, path: s.path.slice(0, to === RESET ? 1 : -1) } : null;
  }
  if (!canMove(s, to)) return null;
  const steps = s.steps + 1;
  const total = s.total + 1;
  const [cells, par] = garden(s);
  if (cells[to] !== 'G') return { ...s, path: [...s.path, to], steps, total };
  const score = s.score + 300 + Math.max(0, 100 - 10 * (steps - par));
  const level = s.level + 1;
  const path = level === 3 ? [] : [GARDENS[s.gardens[level]][0].indexOf('S')];
  return { ...s, total, steps: 0, score, level, path };
}
