'use client';

import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useTranslations } from 'next-intl';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { motion } from 'framer-motion';
import { useHydratedReducedMotion } from '@/components/shared/useHydratedReducedMotion';
import { useAuth } from '@/components/auth';
import { useVietnamDate } from '@/hooks/useVietnamDate';
import { gameAvailable } from '@/config/tet2027';
import { GAMES } from '@/config/games';
import { ArtNote } from '@/components/notebook/ArtNote';
import { GenrePill } from '@/components/wall/Genre';
import { PLACE_TONES, PrizeDoodle } from '@/components/notebook/Prize';
import { FrameRing, PlayerBadges } from '@/components/progress';
import { GamePicker } from './GamePicker';
import { SegmentPill } from '@/components/wall/Segment';
import { BTN_PRIMARY, BTN_SMALL, FOCUS, GENRES, HEADING, genreOf, segment, SEGMENTS, type GenreId } from '@/components/wall/ui';
import {
  BOARD_GAMES,
  boardIndex,
  boardUrl,
  climbLine,
  defaultLevel,
  initialOf,
  isDuelBoard,
  leadLine,
  levelLabel,
  toRow,
  useBoardText,
  type BoardGame,
  type BoardText,
  type BoardRow,
} from './board';

type Champion = { username: string; avatarUrl: string | null } | null;
type Boards = Record<string, BoardRow[] | 'error' | undefined>;

const keyOf = (game: BoardGame, level?: string, friends = false) => `${game.id}:${level ?? ''}${friends ? ':friends' : ''}`;

async function loadBoard(game: BoardGame, text: BoardText, level?: string, friends = false): Promise<BoardRow[]> {
  // Friends boards are per player: never reuse a cached copy across accounts.
  const res = await fetch(boardUrl(game.id, level, friends), friends ? { cache: 'no-store' } : undefined);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const list = Array.isArray(json.leaderboard) ? json.leaderboard : [];
  return list.map((raw: Parameters<typeof toRow>[2]) => toRow(game, level, raw, text));
}

function boardGenre(game: BoardGame): GenreId {
  const info = GAMES.find((g) => g.id === game.id);
  return info ? genreOf(info) : game.duel ? 'duels' : 'arcade';
}


// The steps of the drawn podium, and the prize standing on each.
const STEP_H: Record<number, string> = { 1: 'h-24 sm:h-32', 2: 'h-16 sm:h-[5.5rem]', 3: 'h-11 sm:h-16' };
const PRIZE_SIZE: Record<number, string> = {
  1: 'h-[4.9rem] w-[4.25rem] sm:h-[7rem] sm:w-[6rem]',
  2: 'h-[3.75rem] w-12 sm:h-[4.9rem] sm:w-[3.9rem]',
  3: 'h-[3.3rem] w-[2.6rem] sm:h-[4.3rem] sm:w-[3.45rem]',
};

/** Colored-pencil fill of a podium step: the place's tone, hatched with its deeper shade. */
const stepFill = (place: number): CSSProperties => {
  const tone = PLACE_TONES[place];
  return {
    backgroundColor: tone.fill,
    backgroundImage: `repeating-linear-gradient(120deg, color-mix(in srgb, ${tone.deep} 45%, transparent) 0 1.2px, transparent 1.2px 7px)`,
  };
};

/** The yellow highlighter wash under the signed-in player's row. */
const ME_ROW = 'bg-[rgb(255_219_51/0.24)]';

function Avatar({
  name,
  avatarUrl,
  size,
  frame,
  className = '',
}: {
  name: string;
  avatarUrl: string | null;
  size: string;
  frame?: string | null;
  className?: string;
}) {
  const face = (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border-accent bg-paper font-hand font-bold text-accent ${size} ${frame ? '' : className}`}
    >
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- user avatars are stored as data URLs
        <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <span aria-hidden="true">{initialOf(name)}</span>
      )}
    </span>
  );
  if (!frame) return face;
  // The player's frame, drawn around the face (everyone sees it). It hangs outside the face:
  // the inset is a share of the face itself (the ring sits where FramedAvatar draws it), so the
  // face keeps its size and the podium's place ring and the rows stay centred on it.
  return (
    <span className={`relative flex shrink-0 ${className}`}>
      {face}
      <span className="pointer-events-none absolute -inset-[14%] [&>svg]:h-full [&>svg]:w-full">
        <FrameRing frameId={frame} size={64} />
      </span>
    </span>
  );
}

/** The board's game as a sticky note slapped onto the page (a new note each time the game changes). */
const isTimeTrial = (game: BoardGame) => game.id === 'minesweeper' || game.id === 'sudoku' || game.id === 'nonogram';

type StageT = ReturnType<typeof useTranslations<'leaderboard.stage'>>;

function inviteText(t: StageT, game: BoardGame, place: number) {
  if (game.duel) return t('invite.duel', { place });
  if (isTimeTrial(game)) return t('invite.time', { place });
  return t('invite.score', { place });
}

interface PodiumProps {
  game: BoardGame;
  rows: BoardRow[];
  me?: string;
  onOpenPlayer: (username: string) => void;
}

/** Share of the leader's mark, 0–1; lower is better for clear times. */
function shareOf(r: BoardRow, leader: BoardRow) {
  if (!leader.value || !r.value) return 0;
  return r.metric === 'time' ? Math.min(1, leader.value / r.value) : Math.min(1, r.value / leader.value);
}

/** A hand-drawn line the podium stands on, a little longer than the podium. */
function GroundLine() {
  return (
    <svg viewBox="0 0 400 8" preserveAspectRatio="none" aria-hidden="true" className="-mx-3 -mt-[5px] block h-2 w-[calc(100%+1.5rem)] text-accent sm:-mx-5 sm:w-[calc(100%+2.5rem)]">
      <path d="M2 4.6C90 3 190 5.6 280 3.8S370 4.4 398 3.6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/**
 * The top three on a podium drawn in the notebook, 2nd–1st–3rd: each place is a pencil-shaded
 * step with its number, and the player stands on it under their prize (the cup for the
 * champion, medals for the others). Each column is one button to the player's profile, and the
 * columns rise once per board.
 */
function Podium({ game, rows, me, onOpenPlayer }: PodiumProps) {
  const reduce = useHydratedReducedMotion();
  const t = useTranslations('leaderboard.stage');
  const text = useBoardText();
  const places = [2, 1, 3];
  const delay: Record<number, number> = { 3: 0.04, 2: 0.12, 1: 0.2 };
  const champion = rows[0];
  const lead = champion ? leadLine(champion, rows[1], text) : null;
  return (
    <div className="mx-auto max-w-3xl px-1 sm:px-6">
      <ol className="grid grid-cols-3 items-end">
        {places.map((place) => {
          const r = rows.find((row) => row.rank === place);
          const first = place === 1;
          const isMe = r?.username === me;
          const step = (
            <span
              aria-hidden="true"
              className={`relative flex items-start justify-center rounded-t-[5px] border-[2.5px] border-b-0 border-accent pt-1.5 sm:pt-2.5 ${STEP_H[place]} ${
                first ? 'z-[1] w-[calc(100%+5px)]' : 'w-full'
              }`}
              style={stepFill(place)}
            >
              <span className="font-hand text-[30px] font-bold leading-none text-accent sm:text-[42px]">
                {t.rich('placeNumber', { place, s: (c) => <span className="align-super text-[0.42em]">{c}</span> })}
              </span>
            </span>
          );
          const top = r ? (
            <>
              <PrizeDoodle place={place} className={`${PRIZE_SIZE[place]} motion-safe:group-hover:animate-[wiggle_0.45s_ease-in-out]`} />
              <Avatar
                name={r.username}
                avatarUrl={r.avatarUrl}
                frame={r.look?.frame}
                size="h-10 w-10 border-2 text-[17px] sm:h-14 sm:w-14 sm:text-[23px]"
                // A frame hangs a little outside the face: leave it room below the medal.
                className={r.look?.frame ? 'mt-3 sm:mt-4' : 'mt-1.5 sm:mt-2'}
              />
              <span className="mt-2 flex h-6 max-w-full items-center justify-center gap-1.5">
                <span className={`truncate font-hand text-[14px] font-bold text-foreground sm:text-[17px] ${isMe ? 'hl' : ''}`}>{r.username}</span>
                {isMe && <span className="hidden shrink-0 font-hand text-[13px] font-bold text-pen sm:inline">{t('you')}</span>}
              </span>
              <PlayerBadges ids={r.look?.badges} size={16} className="h-5" />
              <span className="font-mono text-[13px] font-bold leading-6 tabular-nums text-accent sm:text-[16px]">{r.primary}</span>
              <span className="hidden h-5 font-mono text-[11.5px] leading-5 tabular-nums text-foreground-muted sm:block">{r.detail ?? ''}</span>
            </>
          ) : (
            <>
              <PrizeDoodle place={place} className={`${PRIZE_SIZE[place]} opacity-30`} />
              <span className="mt-1.5 h-10 w-10 rounded-full border-2 border-dashed border-border-hover sm:mt-2 sm:h-14 sm:w-14" aria-hidden="true" />
              <span className="mt-2 flex h-6 items-center font-hand text-[14px] font-bold text-foreground-muted sm:text-[16px]">{t('open')}</span>
              <Link href={game.route} className={`scribble-link font-hand text-[13px] font-bold leading-6 text-accent sm:text-[15px] ${FOCUS}`}>
                {t('take', { place })}
              </Link>
              <span className="hidden h-5 sm:block" />
            </>
          );
          return (
            <motion.li
              key={place}
              initial={reduce ? false : { y: 18, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: reduce ? 0 : 0.5, delay: reduce ? 0 : delay[place], ease: [0.16, 1, 0.3, 1] }}
              className={`min-w-0 ${first ? 'z-[1]' : ''}`}
            >
              {r ? (
                <button
                  type="button"
                  onClick={() => onOpenPlayer(r.username)}
                  aria-label={t('placeLabel', { place, name: r.username, you: isMe ? 'yes' : 'no', mark: r.primary })}
                  className={`group flex w-full flex-col items-center rounded-t-lg text-center ${FOCUS}`}
                >
                  <span className="flex w-full min-w-0 flex-col items-center px-1 pb-3 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:group-hover:-translate-y-1 sm:px-2">
                    {top}
                  </span>
                  {step}
                </button>
              ) : (
                <div className="flex w-full flex-col items-center text-center">
                  <span className="flex w-full min-w-0 flex-col items-center px-1 pb-3 sm:px-2">{top}</span>
                  {step}
                </div>
              )}
            </motion.li>
          );
        })}
      </ol>
      <GroundLine />
      {lead && (
        <p className="mt-3 text-center font-hand text-[15px] text-foreground-secondary sm:text-[16px]">
          <span className="font-bold text-accent">{champion.username}</span> · {lead}
        </p>
      )}
    </div>
  );
}

/**
 * Places 4–10 on a ruled sheet: the rank sits in the red margin, a marker stroke in the
 * game's genre pencil shows each mark against the leader's, and the signed-in player's
 * line is highlighted.
 */
function Table({ game, rows, me, onOpenPlayer, accent }: PodiumProps & { accent: string }) {
  const t = useTranslations('leaderboard.stage');
  const text = useBoardText();
  const rest = rows.filter((r) => r.rank > 3);
  const mine = me ? rows.find((r) => r.username === me) : undefined;
  const above = mine ? rows.find((r) => r.rank === mine.rank - 1) : undefined;
  const nextPlace = rows.length + 1;
  // The API returns the top 10 only; a full board reads as a cut, not a total.
  const capped = rows.length >= 10;
  const showInvite = !capped && nextPlace > 3;
  const cols = 'grid-cols-[2.75rem_auto_minmax(0,1fr)_auto] sm:grid-cols-[3.25rem_auto_minmax(0,1fr)_minmax(6rem,11rem)_6.5rem]';
  return (
    <div className="sheet taped relative mx-auto max-w-3xl rounded-[4px] [--tape-rot:-2deg] [--tape-w:104px]">
      {/* The red double margin line */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-[3.1rem] z-[1] w-[1.5px] sm:left-[3.6rem]"
        style={{ background: 'var(--margin-rule)', boxShadow: '3px 0 0 rgb(224 96 122 / 0.35)' }}
      />
      {(rest.length > 0 || showInvite) && (
        <ol>
          {rest.map((r) => {
            const isMe = r.username === me;
            return (
              <li key={`${r.rank}-${r.username}`} className="border-b border-[color:var(--rule-major)]">
                <button
                  type="button"
                  onClick={() => onOpenPlayer(r.username)}
                  className={`grid w-full items-center gap-x-3 py-2.5 pr-4 text-left transition-colors duration-200 hover:bg-[var(--accent-light)] sm:gap-x-4 sm:pr-5 ${cols} ${FOCUS} ${isMe ? ME_ROW : ''}`}
                >
                  <span className="pr-1.5 text-right font-hand text-[19px] font-bold leading-none tabular-nums text-pen">{r.rank}</span>
                  <Avatar name={r.username} avatarUrl={r.avatarUrl} frame={r.look?.frame} size="h-9 w-9 border-[1.5px] text-[15px]" className="ml-1.5" />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className={`truncate text-[15px] font-semibold text-foreground ${isMe ? 'hl' : ''}`}>{r.username}</span>
                      <PlayerBadges ids={r.look?.badges} size={16} />
                      {isMe && <span className="shrink-0 font-hand text-[13px] font-bold text-pen">{t('you')}</span>}
                    </span>
                    {r.detail && <span className="block truncate font-mono text-[12px] tabular-nums text-foreground-muted">{r.detail}</span>}
                  </span>
                  <span className="relative hidden h-2 sm:block" aria-hidden="true">
                    <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t-2 border-dotted border-border" />
                    <span
                      className="absolute left-0 top-0 h-2 rounded-full"
                      style={{ width: `${Math.max(4, shareOf(r, rows[0]) * 100)}%`, backgroundColor: `color-mix(in srgb, ${accent} 78%, transparent)` }}
                    />
                  </span>
                  <span className="text-right font-mono text-[15px] font-bold tabular-nums text-accent">{r.primary}</span>
                </button>
              </li>
            );
          })}
          {showInvite && (
            <li className={`grid items-center gap-x-3 border-b border-[color:var(--rule-major)] py-2.5 pr-4 sm:gap-x-4 sm:pr-5 ${cols}`}>
              <span className="pr-1.5 text-right font-hand text-[19px] font-bold leading-none tabular-nums text-pen/60">{nextPlace}</span>
              <span className="ml-1.5 h-9 w-9 rounded-full border-[1.5px] border-dashed border-border-hover" aria-hidden="true" />
              <Link href={game.route} className={`scribble-link w-fit font-hand text-[16px] font-bold text-accent ${FOCUS}`}>
                {inviteText(t, game, nextPlace)}
              </Link>
            </li>
          )}
        </ol>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 pl-[3.9rem] pr-4 font-hand text-[15px] text-foreground-muted sm:pl-[4.4rem] sm:pr-5">
        <span className="tabular-nums">{capped ? t('top10') : t('ranked', { count: rows.length })}</span>
        {mine && mine.rank > 1 ? (
          <span className="text-foreground-secondary">
            {t.rich('youAre', { rank: mine.rank, b: (c) => <span className="font-bold tabular-nums text-pen">{c}</span> })}
            {climbLine(mine, above, text) ? <span className="text-foreground-muted"> · {climbLine(mine, above, text)}</span> : null}
          </span>
        ) : mine ? (
          <span className="font-bold text-pen">{t('holdTitle')}</span>
        ) : null}
      </div>
    </div>
  );
}

export function ChampionStage({
  onOpenPlayer,
  params,
}: {
  onOpenPlayer: (username: string) => void;
  /** The page's search params (the page reads them once, so its static fallback renders too). */
  params: Pick<URLSearchParams, 'get' | 'toString'>;
}) {
  const { user } = useAuth();
  const t = useTranslations('leaderboard.stage');
  const tg = useTranslations('genres');
  const text = useBoardText();
  const me = user?.username;
  const reduce = useHydratedReducedMotion();
  const router = useRouter();
  const pathname = usePathname();

  // The selected game and level live in the URL, so a title fight can be linked and
  // switching tabs comes back to the same board.
  const today = useVietnamDate();
  const requested = params.get('game');
  const index = boardIndex(requested && gameAvailable(requested, today) ? requested : null);
  const game = BOARD_GAMES[index];
  const requestedLevel = params.get('level');
  const level = game.levels?.some((l) => l.id === requestedLevel) ? (requestedLevel as string) : defaultLevel(game);
  // Everyone, or the signed-in player and their friends (`?scope=friends`).
  const friendsScope = Boolean(user) && params.get('scope') === 'friends';
  const key = keyOf(game, level, friendsScope) + (friendsScope ? `:${user?.id}` : '');
  // Copy and calls to action follow the selected board (Keystroke Comet's Duel tab reads like a duel game)
  const shownGame = isDuelBoard(game, level) && !game.duel ? { ...game, duel: true } : game;
  const genre = boardGenre(game);

  const [boards, setBoards] = useState<Boards>({});
  const [champions, setChampions] = useState<Record<string, Champion> | null>(null);

  const board = boards[key];

  const navigate = (gameId: string, lv?: string, scope: 'all' | 'friends' = friendsScope ? 'friends' : 'all') => {
    const next = new URLSearchParams(params.toString());
    next.set('game', gameId);
    if (lv) next.set('level', lv);
    else next.delete('level');
    if (scope === 'friends') next.set('scope', 'friends');
    else next.delete('scope');
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  // One request for every game's reigning #1: picker labels and title counts.
  useEffect(() => {
    let active = true;
    fetch('/api/leaderboard/champions')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((json) => active && setChampions(json.champions ?? {}))
      .catch(() => active && setChampions({}));
    return () => {
      active = false;
    };
  }, []);

  // The full top 10 only for the selected board; boards are cached once loaded.
  useEffect(() => {
    if (boards[key] !== undefined) return;
    let active = true;
    loadBoard(game, text, level, friendsScope)
      .then((rows) => active && setBoards((b) => ({ ...b, [key]: rows })))
      .catch(() => active && setBoards((b) => ({ ...b, [key]: 'error' })));
    return () => {
      active = false;
    };
  }, [boards, game, key, level, friendsScope, text]);

  const retry = () =>
    setBoards((b) => {
      const next = { ...b };
      delete next[key];
      return next;
    });

  const titlesHeld = useMemo(() => {
    if (!me || !champions) return 0;
    return Object.values(champions).filter((c) => c?.username === me).length;
  }, [champions, me]);

  const loaded = Array.isArray(board);
  const rows = loaded ? board : [];
  const champion = rows[0];
  const fade = { duration: reduce ? 0 : 0.3, ease: [0.16, 1, 0.3, 1] as const };

  // Hold the label until the board resolves, so it never flips mid-load.
  const ctaLabel = !loaded
    ? shownGame.duel
      ? t('cta.challenge')
      : t('cta.play')
    : !champion
      ? t('cta.first')
      : shownGame.duel
        ? t('cta.challenge')
        : t('cta.beat');
  const announcement = !loaded
    ? ''
    : champion
      ? t('announceHeld', { game: game.title, name: champion.username, mark: champion.primary })
      : t('announceVacant', { game: game.title });

  return (
    <section aria-label={t('standings', { game: game.title })} className="mx-auto max-w-5xl px-4 pb-24 pt-9 sm:px-6 sm:pt-11 lg:px-8">
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      <div className="relative z-20 flex flex-wrap items-center gap-x-5 gap-y-5 sm:flex-nowrap sm:gap-x-7">
        <ArtNote
          key={game.id}
          id={game.id}
          note={GENRES[genre].note}
          className="drop-in w-[6.5rem] [--note-rot:-3deg] [--tape-w:44px] sm:w-44 sm:[--tape-w:64px]"
        />
        <div className="min-w-0 flex-1">
          <GamePicker
            games={BOARD_GAMES.filter((g) => gameAvailable(g.id, today))}
            value={game.id}
            champions={champions}
            onChange={(id) => {
              const g = BOARD_GAMES.find((x) => x.id === id);
              if (g) navigate(g.id, defaultLevel(g));
            }}
          />
          <div className="mt-1.5 flex flex-wrap items-center gap-2 pl-[1.4rem]">
            <GenrePill genre={genre}>{tg(genre)}</GenrePill>
            {shownGame.duel && genre !== 'duels' && <GenrePill genre="duels">{tg('duels')}</GenrePill>}
            {me && titlesHeld > 0 && (
              <span className="font-hand text-[15px] text-foreground-secondary">
                {t.rich('titlesHeld', { count: titlesHeld, b: (c) => <span className="font-bold tabular-nums text-pen">{c}</span> })}
              </span>
            )}
          </div>
        </div>
        <Link href={game.route} className={`${BTN_PRIMARY} shrink-0 max-sm:w-full`}>
          {ctaLabel}
          <span className="sr-only">{t('ctaIn', { game: game.title })}</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </Link>
      </div>

      {(game.levels || user) && (
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
          {game.levels ? (
            <div role="group" aria-label={t('difficulty')} className={`${SEGMENTS} max-w-full overflow-x-auto [scrollbar-width:none]`}>
              {game.levels.map((lv) => (
                <button key={lv.id} type="button" aria-pressed={lv.id === level} onClick={() => navigate(game.id, lv.id)} className={segment(lv.id === level)}>
                  {lv.id === level && <SegmentPill id={`level-${game.id}`} />}
                  <span className="relative">{levelLabel(game, lv, text)}</span>
                </button>
              ))}
            </div>
          ) : (
            <span />
          )}
          {user && (
            <div role="group" aria-label={t('playersShown')} className={SEGMENTS}>
              {(['all', 'friends'] as const).map((s) => {
                const active = (s === 'friends') === friendsScope;
                return (
                  <button key={s} type="button" aria-pressed={active} onClick={() => navigate(game.id, level, s)} className={segment(active)}>
                    {active && <SegmentPill id="board-scope" />}
                    <span className="relative">{s === 'all' ? t('everyone') : t('friends')}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      <motion.div
        key={key + (loaded ? '' : board === 'error' ? ':error' : ':loading')}
        initial={reduce ? false : { opacity: 0.4, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={fade}
        className="mt-10"
      >
        {board === undefined ? (
          <div aria-busy="true">
            <p className="sr-only">{t('loading')}</p>
            <div className="mx-auto max-w-3xl px-1 motion-safe:animate-pulse sm:px-6">
              <div className="grid grid-cols-3 items-end">
                {[2, 1, 3].map((place) => (
                  <div key={place} className="flex flex-col items-center">
                    <span className={`mb-3 rounded-full bg-border/70 ${place === 1 ? 'h-[8.5rem] w-24 sm:h-44' : 'h-28 w-20 sm:h-32'}`} />
                    <span className={`w-full rounded-t-[5px] border-[2.5px] border-b-0 border-border ${STEP_H[place]}`} />
                  </div>
                ))}
              </div>
              <span className="block h-[2.5px] rounded-full bg-border" />
            </div>
            <div className="sheet mx-auto mt-10 h-56 max-w-3xl rounded-[4px] motion-safe:animate-pulse" />
          </div>
        ) : board === 'error' ? (
          <div className="sheet mx-auto max-w-xl rounded-[4px] px-6 py-8 text-center">
            <p className="font-hand text-[18px] font-bold text-pen">{t('unavailable')}</p>
            <button type="button" onClick={retry} className={`${BTN_SMALL} mt-4`}>
              {t('tryAgain')}
            </button>
          </div>
        ) : champion ? (
          <div className="space-y-12">
            <Podium game={shownGame} rows={rows} me={me} onOpenPlayer={onOpenPlayer} />
            <Table game={shownGame} rows={rows} me={me} onOpenPlayer={onOpenPlayer} accent={GENRES[genre].color} />
          </div>
        ) : (
          <div className="mx-auto flex max-w-xl flex-col items-center gap-2 rounded-[6px] border-2 border-dashed border-border-hover bg-surface/70 px-6 py-10 text-center">
            <PrizeDoodle place={1} className="h-24 w-20 opacity-40" />
            <p className={`${HEADING} mt-1 text-[28px] leading-none`}>{t('vacant')}</p>
            <p className="mt-1 text-[15px] text-foreground-secondary">
              {friendsScope ? t('vacantFriends') : t('vacantAll')}{' '}
              <Link href={game.route} className={`scribble-link font-bold text-accent ${FOCUS}`}>
                {inviteText(t, shownGame, 1)}
              </Link>
            </p>
          </div>
        )}
      </motion.div>
    </section>
  );
}
