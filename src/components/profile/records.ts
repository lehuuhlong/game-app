/**
 * Player profile data: the public user record and, per game, how its stats read on the
 * profile page. This is the profile's single touchpoint for a new stat field: add the field
 * to `ProfileData`, then to that game's entry in `RECORDS` (and to `MERGE_MAX_FIELDS` when
 * it is a "higher is better" value the client may know before the server does).
 */

import { GAMES, MULTIPLAYER_GAMES } from '@/config/games';
import { ELO, type EloGame } from '@/config/elo';

export interface ProfileData {
  _id?: string;
  id?: string;
  username: string;
  avatarUrl: string | null;
  createdAt?: string;
  bestScore2048?: number;
  highest2048Tile?: number;
  caroWins?: number;
  caroTotal?: number;
  msBestBeginner?: number;
  msBestIntermediate?: number;
  msBestExpert?: number;
  wordleWins?: number;
  wordleTotal?: number;
  wordleGuesses1?: number;
  wordleGuesses2?: number;
  wordleGuesses3?: number;
  wordleGuesses4?: number;
  wordleGuesses5?: number;
  wordleGuesses6?: number;
  bestScoreTrex?: number;
  bestScoreFlappy?: number;
  wordchainWins?: number;
  wordchainTotal?: number;
  sudokuBestEasy?: number;
  sudokuBestMedium?: number;
  sudokuBestHard?: number;
  chessWins?: number;
  chessTotal?: number;
  aimTrainerBestScore?: number;
  aimTrainerBestAccuracy?: number;
  battleshipWins?: number;
  battleshipTotal?: number;
  monopolyWins?: number;
  monopolyTotal?: number;
  billiardsWins?: number;
  billiardsTotal?: number;
  pikachuBestScore?: number;
  pikachuHighestLevel?: number;
  bestScoreLine98?: number;
  bestScoreNeonSnake?: number;
  bestScoreBlockDrop?: number;
  bestScoreEggPop?: number;
  bestScoreNonogram?: number;
  bestScoreBrickBreaker?: number;
  bestScoreSpaceInvaders?: number;
  bestScoreTypeComet?: number;
  typecometWins?: number;
  typecometTotal?: number;
  bestScoreTankBattle?: number;
  bestScoreMazeMuncher?: number;
  bestScoreLatticeBurst?: number;
  nonogramBestEasy?: number;
  nonogramBestMedium?: number;
  nonogramBestHard?: number;
  /** Elo per rated 1v1 game (src/config/elo.ts); absent until the first rated match. */
  ratings?: Partial<Record<EloGame, { rating?: number; games?: number; peak?: number }>>;
}

type NumKey = { [K in keyof ProfileData]-?: ProfileData[K] extends number | undefined ? K : never }[keyof ProfileData];

/**
 * "Higher is better" fields where the signed-in player's own client copy can be ahead of
 * the server (a score saved this session); the profile shows the larger of the two.
 */
export const MERGE_MAX_FIELDS: NumKey[] = [
  'bestScore2048',
  'highest2048Tile',
  'bestScoreTrex',
  'bestScoreFlappy',
  'pikachuBestScore',
  'pikachuHighestLevel',
  'aimTrainerBestScore',
  'bestScoreLine98',
  'bestScoreNeonSnake',
  'bestScoreBlockDrop',
  'bestScoreEggPop',
  'bestScoreNonogram',
  'bestScoreBrickBreaker',
  'bestScoreSpaceInvaders',
  'bestScoreTypeComet',
  'typecometWins',
  'typecometTotal',
  'bestScoreTankBattle',
  'bestScoreMazeMuncher',
  'bestScoreLatticeBurst',
];

export function mergeOwnProfile(server: ProfileData, local: Partial<ProfileData>): ProfileData {
  const merged: ProfileData = { ...server };
  for (const key of MERGE_MAX_FIELDS) {
    merged[key] = Math.max(server[key] ?? 0, local[key] ?? 0);
  }
  return merged;
}

const n = (v: number | undefined) => v ?? 0;

export function formatTime(seconds: number | undefined): string {
  if (!seconds || seconds <= 0) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const formatNumber = (v: number) => v.toLocaleString('en-US');

export type RecordKind = 'score' | 'time' | 'duel' | 'wordle';

export interface StatLine {
  label: string;
  value: string;
}

export interface GameRecord {
  id: string;
  title: string;
  route: string;
  kind: RecordKind;
  played: boolean;
  /** Headline number and what it measures. */
  headline: string;
  headlineLabel: string;
  /** Smaller supporting stats. */
  lines: StatLine[];
  /** Duels only. */
  wins?: number;
  total?: number;
}

/** Rating lines of a rated game, or none before the first rated match. */
export function ratingLines(p: ProfileData, game: EloGame, label = 'Rating'): StatLine[] {
  const r = p.ratings?.[game];
  if (!r || !n(r.games)) return [];
  const provisional = n(r.games) < ELO.provisionalGames;
  return [
    { label, value: `${formatNumber(n(r.rating))}${provisional ? '?' : ''}` },
    { label: 'Peak', value: formatNumber(n(r.peak)) },
  ];
}

const duel = (wins: number | undefined, total: number | undefined, rating: StatLine[] = []) => {
  const w = n(wins);
  const t = n(total);
  return {
    played: t > 0,
    headline: t > 0 ? `${Math.round((w / t) * 100)}%` : '—',
    headlineLabel: 'Win rate',
    lines: [
      ...rating,
      { label: 'Wins', value: formatNumber(w) },
      { label: 'Losses', value: formatNumber(Math.max(0, t - w)) },
      { label: 'Played', value: formatNumber(t) },
    ],
    wins: w,
    total: t,
  };
};

const score = (best: number | undefined, extra: StatLine[] = []) => ({
  played: n(best) > 0,
  headline: n(best) > 0 ? formatNumber(n(best)) : '—',
  headlineLabel: 'Best score',
  lines: extra,
});

/** Fastest clear among tiers, as the headline for time-trial games. */
const times = (tiers: [string, number | undefined][]) => {
  const cleared = tiers.map(([, t]) => n(t)).filter((t) => t > 0);
  return {
    played: cleared.length > 0,
    headline: cleared.length > 0 ? formatTime(Math.min(...cleared)) : '—',
    headlineLabel: 'Fastest clear',
    lines: tiers.map(([label, t]) => ({ label, value: formatTime(t) })),
  };
};

type Builder = (p: ProfileData) => Omit<GameRecord, 'id' | 'title' | 'route' | 'kind'> & { kind?: RecordKind };

const RECORDS: Record<string, Builder> = {
  '2048': (p) => score(p.bestScore2048, [{ label: 'Top tile', value: n(p.highest2048Tile) > 0 ? formatNumber(n(p.highest2048Tile)) : '—' }]),
  pikachu: (p) => score(p.pikachuBestScore, [{ label: 'Top level', value: n(p.pikachuHighestLevel) > 0 ? String(p.pikachuHighestLevel) : '—' }]),
  trex: (p) => score(p.bestScoreTrex),
  flappybird: (p) => score(p.bestScoreFlappy),
  aimtrainer: (p) => score(p.aimTrainerBestScore, [{ label: 'Accuracy', value: n(p.aimTrainerBestAccuracy) > 0 ? `${p.aimTrainerBestAccuracy}%` : '—' }]),
  line98: (p) => score(p.bestScoreLine98),
  neonsnake: (p) => score(p.bestScoreNeonSnake),
  blockdrop: (p) => score(p.bestScoreBlockDrop),
  eggpop: (p) => score(p.bestScoreEggPop),
  brickbreaker: (p) => score(p.bestScoreBrickBreaker),
  spaceinvaders: (p) => score(p.bestScoreSpaceInvaders),
  tankbattle: (p) => score(p.bestScoreTankBattle),
  mazemuncher: (p) => score(p.bestScoreMazeMuncher),
  latticeburst: (p) => score(p.bestScoreLatticeBurst),
  typecomet: (p) => {
    const s = score(p.bestScoreTypeComet, [
      { label: 'Duel wins', value: formatNumber(n(p.typecometWins)) },
      { label: 'Duels', value: formatNumber(n(p.typecometTotal)) },
      ...ratingLines(p, 'typecomet', 'Duel rating').slice(0, 1),
    ]);
    return { ...s, played: s.played || n(p.typecometTotal) > 0 };
  },
  nonogram: (p) => {
    const t = times([
      ['5×5', p.nonogramBestEasy],
      ['10×10', p.nonogramBestMedium],
      ['15×15', p.nonogramBestHard],
    ]);
    return { ...t, kind: 'time', lines: [...t.lines, { label: 'Best score', value: n(p.bestScoreNonogram) > 0 ? formatNumber(n(p.bestScoreNonogram)) : '—' }] };
  },
  minesweeper: (p) => ({
    kind: 'time',
    ...times([
      ['Beginner', p.msBestBeginner],
      ['Intermediate', p.msBestIntermediate],
      ['Expert', p.msBestExpert],
    ]),
  }),
  sudoku: (p) => ({
    kind: 'time',
    ...times([
      ['Easy', p.sudokuBestEasy],
      ['Medium', p.sudokuBestMedium],
      ['Hard', p.sudokuBestHard],
    ]),
  }),
  wordle: (p) => {
    const wins = n(p.wordleWins);
    const total = Math.max(n(p.wordleTotal), wins);
    return {
      kind: 'wordle',
      played: total > 0,
      headline: total > 0 ? `${Math.round((wins / total) * 100)}%` : '—',
      headlineLabel: 'Solve rate',
      lines: [
        { label: 'Solved', value: formatNumber(wins) },
        { label: 'Played', value: formatNumber(total) },
      ],
    };
  },
  caro: (p) => duel(p.caroWins, p.caroTotal, ratingLines(p, 'caro')),
  chess: (p) => duel(p.chessWins, p.chessTotal, ratingLines(p, 'chess')),
  battleship: (p) => duel(p.battleshipWins, p.battleshipTotal, ratingLines(p, 'battleship')),
  wordchain: (p) => duel(p.wordchainWins, p.wordchainTotal, ratingLines(p, 'wordchain')),
  monopoly: (p) => duel(p.monopolyWins, p.monopolyTotal),
  billiards: (p) => duel(p.billiardsWins, p.billiardsTotal, ratingLines(p, 'billiards')),
};

/** Every registered game's record for this player, in registry order. */
export function buildRecords(p: ProfileData): GameRecord[] {
  return GAMES.flatMap((g) => {
    const build = RECORDS[g.id];
    if (!build) return [];
    const { kind, ...rest } = build(p);
    const resolved: RecordKind = kind ?? (MULTIPLAYER_GAMES.includes(g.id) ? 'duel' : 'score');
    return [{ id: g.id, title: g.title, route: g.route, kind: resolved, ...rest }];
  });
}

/** Wordle wins by guess count, index 0 = solved on guess 1. */
export function wordleDistribution(p: ProfileData): number[] {
  return [p.wordleGuesses1, p.wordleGuesses2, p.wordleGuesses3, p.wordleGuesses4, p.wordleGuesses5, p.wordleGuesses6].map(n);
}

export function playerHref(username: string) {
  return `/players/${encodeURIComponent(username)}`;
}
