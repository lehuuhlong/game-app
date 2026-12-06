/**
 * Elo ratings for online 1v1 games. A rating moves only on a signed result between two
 * different registered accounts (POST /api/matches): never for bot games, guests or Monopoly
 * (more than two players, much of it dice).
 *
 * Keep the formula in sync with scripts/backfill-elo-2026-12.mjs (rebuilds ratings from the
 * stored signed matches).
 */

export const ELO_GAMES = ['caro', 'chess', 'battleship', 'wordchain', 'billiards', 'typecomet'] as const;
export type EloGame = (typeof ELO_GAMES)[number];

export const ELO = {
  /** Rating of a player's first rated game. */
  start: 1200,
  /** A rating never drops below this. */
  floor: 100,
  /** K-factor while a player's rating is still settling, then afterwards. */
  kNew: 40,
  kSettled: 24,
  settledAfter: 20,
  /** Fewer rated games than this: shown as provisional. */
  provisionalGames: 10,
} as const;

export function isEloGame(game: string): game is EloGame {
  return (ELO_GAMES as readonly string[]).includes(game);
}

/** Chance of `rating` beating `opponent`, 0..1. */
export function expectedScore(rating: number, opponent: number): number {
  return 1 / (1 + 10 ** ((opponent - rating) / 400));
}

/** Rating change for one player: `score` 1 = win, 0.5 = draw, 0 = loss. */
export function eloDelta(rating: number, games: number, opponent: number, score: 0 | 0.5 | 1): number {
  const k = games < ELO.settledAfter ? ELO.kNew : ELO.kSettled;
  return Math.round(k * (score - expectedScore(rating, opponent)));
}
