import { createRng, shuffleInPlace } from '@/lib/seededRandom';

export const ROUND_MS = 60_000;
export const SNACKS = ['coconut', 'ginger', 'lotus', 'melon', 'citrus', 'peanut'] as const;

export interface Kitchen {
  order: number;
  served: number;
  streak: number;
  longest: number;
  score: number;
}

// One bit per bowl. A mistake keeps the same ticket on the counter.
function ticket(seed: string, served: number) {
  const choices = shuffleInPlace(createRng(seed, String(served)), [1, 2, 4, 8, 16, 32]);
  return choices.slice(0, Math.min(5, 3 + Math.floor(served / 3))).reduce((mask, bit) => mask | bit, 0);
}

export function kitchen(seed: string): Kitchen {
  return { order: ticket(seed, 0), served: 0, streak: 0, longest: 0, score: 0 };
}

export function serve(seed: string, state: Kitchen, tray: number): Kitchen {
  if (tray !== state.order) return { ...state, streak: 0 };
  const served = state.served + 1;
  return {
    order: ticket(seed, served),
    served,
    streak: state.streak + 1,
    longest: Math.max(state.longest, state.streak + 1),
    score: state.score + 100 + 20 * Math.min(5, state.streak),
  };
}
