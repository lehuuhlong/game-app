/**
 * Server rules for game sessions, scores and matches: the single source for every list the
 * session route, score route, matches route and `src/lib/gameSession.ts` used to duplicate.
 *
 * Imported by server code only (route handlers and `src/lib`). The client learns a token's
 * lifetime from the `expiresAt` the session endpoints return, so nothing here is mirrored in
 * the browser.
 */

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** Games that may start a session (`POST /api/games/session`). */
export const SESSION_GAMES = [
  '2048',
  'caro',
  'minesweeper',
  'wordle',
  'trex',
  'flappybird',
  'wordchain',
  'sudoku',
  'chess',
  'aimtrainer',
  'tettreats',
  'goattrails',
  'battleship',
  'monopoly',
  'pikachu',
  'line98',
  'billiards',
  'neonsnake',
  'blockdrop',
  'eggpop',
  'nonogram',
  'brickbreaker',
  'spaceinvaders',
  'typecomet',
  'tankbattle',
  'mazemuncher',
  'latticeburst',
] as const;

/**
 * Online 1v1 games: their win/total stats come only from results the socket server signed
 * (`POST /api/matches`), never from a client-reported `won` flag.
 */
export const SIGNED_RESULT_GAMES = ['caro', 'chess', 'battleship', 'monopoly', 'wordchain', 'billiards'] as const;

/** Games whose results `PATCH /api/users/[id]/score` accepts (solo scores, times and Wordle). */
export const SCORE_GAMES = SESSION_GAMES.filter((g) => !(SIGNED_RESULT_GAMES as readonly string[]).includes(g));

/** Short restart-heavy arcade runs: raised session (120/min) and match (60/min) rate limits. */
export const FAST_ARCADE_GAMES = [
  'flappybird',
  'trex',
  'neonsnake',
  'blockdrop',
  'eggpop',
  'brickbreaker',
  'spaceinvaders',
  'typecomet',
  'tankbattle',
  'mazemuncher',
] as const;

/**
 * One run submits many checkpoint scores (`isFinal: false`) before its final one; a token of
 * these games may record a score more than once until it is completed.
 */
export const PROGRESSIVE_GAMES = [
  'pikachu',
  '2048',
  'brickbreaker',
  'tankbattle',
  'mazemuncher',
  'latticeburst',
] as const;

/**
 * Runs that are saved and resumed later (across reloads or devices) with a new run token, so
 * the client's cumulative play time may legitimately exceed the server's clock for the run.
 */
export const RESUMABLE_GAMES = ['pikachu', 'latticeburst'] as const;

/**
 * Token lifetime, from the moment a token is issued or renewed. A token past it cannot record
 * anything; the client renews in the background at 75 % of it.
 */
const TOKEN_TTL_MS: Record<string, number> = {
  flappybird: 30 * MIN,
  trex: 30 * MIN,
  aimtrainer: 15 * MIN,
  tettreats: 15 * MIN,
  goattrails: 60 * MIN,
  wordle: 60 * MIN,
  minesweeper: 4 * HOUR, // long expert games and breaks
  sudoku: 6 * HOUR, // difficult puzzles and breaks
  pikachu: DAY, // overnight pauses between levels
  '2048': DAY,
  line98: DAY,
  neonsnake: 60 * MIN,
  blockdrop: 60 * MIN,
  brickbreaker: 60 * MIN,
  spaceinvaders: 60 * MIN,
  typecomet: 60 * MIN, // runs are 3–15 min
  tankbattle: 60 * MIN,
  mazemuncher: 60 * MIN,
  latticeburst: DAY, // turn-based
};
const DEFAULT_TOKEN_TTL_MS = 2 * HOUR;

/**
 * Longest a run may last, measured from its first token. Renewing keeps the run's start, so
 * this caps the server clock a long chain of renewals can build up.
 */
const RUN_MAX_AGE_MS: Record<string, number> = {
  pikachu: 7 * DAY,
  latticeburst: 7 * DAY,
};

const has = (list: readonly string[], game: string) => list.includes(game);

export const isSessionGame = (game: string) => has(SESSION_GAMES, game);
export const isScoreGame = (game: string) => has(SCORE_GAMES, game);
export const isFastArcade = (game: string) => has(FAST_ARCADE_GAMES, game);
export const isProgressiveGame = (game: string) => has(PROGRESSIVE_GAMES, game);
export const isResumableGame = (game: string) => has(RESUMABLE_GAMES, game);

export function tokenTtlMs(game: string): number {
  return TOKEN_TTL_MS[game] ?? DEFAULT_TOKEN_TTL_MS;
}

export function runMaxAgeMs(game: string): number {
  return RUN_MAX_AGE_MS[game] ?? 2 * tokenTtlMs(game);
}
