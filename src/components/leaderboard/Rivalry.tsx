'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { useAuth } from '@/components/auth';
import { GAMES, getGameDisplayTitle } from '@/config/games';
import { GameVisualGraphic } from '@/components/landing/GameVisualGraphic';
import { BTN_PRIMARY, BTN_SMALL, FOCUS, GENRES, HEADING, INPUT, genreOf } from '@/components/wall/ui';
import { SegmentPill } from '@/components/wall/Segment';
import { usePausedSvg } from '@/components/landing/observatory/usePausedSvg';
import { initialOf } from './board';
import { useLocale, useTranslations } from 'next-intl';

const PANEL = 'sheet relative rounded-[4px]';
const PANEL_TITLE = `${HEADING} text-[21px] leading-tight`;

// Left player writes in red pen, right player in blue ink: names, scores, bars and results.
const SIDE = {
  left: { text: 'text-pen', bar: 'color-mix(in srgb, var(--pen) 78%, transparent)' },
  right: { text: 'text-accent', bar: 'color-mix(in srgb, var(--accent) 78%, transparent)' },
} as const;

interface Rival {
  username: string;
  totalMatches: number;
}

interface GameSplit {
  total: number;
  p1Wins: number;
  p2Wins: number;
  draws: number;
}

interface H2HData {
  player1: { username: string; avatarUrl: string | null; wins: number };
  player2: { username: string; avatarUrl: string | null; wins: number };
  totalMatches: number;
  draws: number;
  byGame: Record<string, GameSplit>;
  recentMatches: { id: string; gameType: string; outcome: 'p1' | 'p2' | 'draw'; createdAt: string }[];
}

const dateFmt = (iso: string, locale: string) => new Date(iso).toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' });

function ArtChip({ id }: { id: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  usePausedSvg(ref, true);
  const info = GAMES.find((g) => g.id === id);
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className="relative block aspect-[16/10] w-16 shrink-0 -rotate-2 overflow-hidden rounded-[2px] shadow-[0_1px_2px_rgb(80_64_0/0.16),0_6px_10px_-6px_rgb(80_64_0/0.35)]"
      style={{ backgroundColor: info ? GENRES[genreOf(info)].note : 'var(--background-secondary)' }}
    >
      <GameVisualGraphic id={id} />
    </span>
  );
}

/** A little gold crown, worn by whoever leads the record. */
function Crown({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 26" className={className} aria-hidden="true" fill="none" stroke="#26379a" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M4 22.5 2.6 7.4l9.2 7.2L20 2.5l8.2 12.1 9.2-7.2L36 22.5C25.4 24 14.6 24 4 22.5Z" fill="#ffe48a" />
      <path d="M8 18.6C16 19.6 24 19.6 32 18.6" stroke="#d9a21c" />
      <circle cx="20" cy="2.6" r="1.8" fill="#cf2f46" stroke="none" />
    </svg>
  );
}

/**
 * The player's name is the picker: activating it swaps in a search combobox in place.
 * Enter only accepts a highlighted result, so an unknown name never reaches the record.
 */
function NamePicker({ value, side, onPick }: { value: string; side: 'left' | 'right'; onPick: (name: string) => void }) {
  const t = useTranslations('leaderboard.rivalry');
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<string[]>([]);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listId = useId();

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const term = q.trim();
    if (!open || !term) return;
    let alive = true;
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/users?q=${encodeURIComponent(term)}&limit=6`);
        const json = await res.json();
        if (alive) {
          setResults((json.users ?? []).map((u: { username: string }) => u.username));
          setActive(0);
        }
      } catch {
        if (alive) setResults([]);
      }
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q, open]);

  const close = (refocus: boolean) => {
    setOpen(false);
    setQ('');
    setResults([]);
    setActive(-1);
    if (refocus) requestAnimationFrame(() => triggerRef.current?.focus());
  };

  const choose = (name: string) => {
    onPick(name);
    close(true);
  };

  const align = side === 'right' ? 'sm:justify-end sm:text-right' : 'sm:justify-start sm:text-left';

  if (!open) {
    return (
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={value ? t('changePlayer', { name: value }) : t('choosePlayer')}
        className={`group flex max-w-full items-center justify-center gap-2 border-b-2 border-dashed border-border-hover px-1 pb-1 transition-colors hover:border-current ${SIDE[side].text} ${align} ${FOCUS}`}
      >
        <span className={`min-w-0 truncate font-hand text-[clamp(1.4rem,2.8vw,2.4rem)] font-bold leading-tight ${value ? '' : 'text-foreground-muted'}`}>{value || t('choosePlayer')}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 opacity-60 group-hover:opacity-100" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
    );
  }

  const show = q.trim() ? results : [];
  const optionId = (i: number) => `${listId}-opt-${i}`;
  return (
    <div
      className="relative w-full max-w-[17rem]"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) close(false);
      }}
    >
      <input
        ref={inputRef}
        role="combobox"
        aria-expanded={show.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 && show[active] ? optionId(active) : undefined}
        aria-label={value ? t('searchReplace', { name: value }) : t('searchReplaceSide')}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            close(true);
          } else if (e.key === 'ArrowDown' && show.length) {
            e.preventDefault();
            setActive((i) => (i + 1) % show.length);
          } else if (e.key === 'ArrowUp' && show.length) {
            e.preventDefault();
            setActive((i) => (i <= 0 ? show.length - 1 : i - 1));
          } else if (e.key === 'Enter' && active >= 0 && show[active]) {
            e.preventDefault();
            choose(show[active]);
          }
        }}
        placeholder={t('searchPlaceholder')}
        className={`${INPUT} h-10 text-[14px]`}
      />
      <ul id={listId} role="listbox" className={`absolute left-0 right-0 top-12 z-20 overflow-hidden rounded-[10px] border border-border bg-surface p-1 shadow-surface-lg ${show.length ? '' : 'hidden'}`}>
        {show.map((name, i) => (
          <li
            key={name}
            id={optionId(i)}
            role="option"
            aria-selected={i === active}
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            onMouseEnter={() => setActive(i)}
            onClick={() => choose(name)}
            className={`cursor-pointer rounded-[7px] px-3 py-2 text-left text-[14px] font-semibold ${i === active ? 'bg-[rgb(255_219_51/0.3)] text-foreground' : 'text-foreground-secondary'}`}
          >
            {name}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Face({
  name,
  avatarUrl,
  leading,
  side,
  onPick,
  onOpen,
}: {
  name: string;
  avatarUrl: string | null;
  leading: boolean;
  side: 'left' | 'right';
  onPick: (n: string) => void;
  onOpen: (n: string) => void;
}) {
  const t = useTranslations('leaderboard.rivalry');
  return (
    <div className={`flex min-w-0 flex-col items-center gap-4 sm:flex-row ${side === 'right' ? 'sm:flex-row-reverse' : ''}`}>
      <span className="relative shrink-0">
        {leading && <Crown className={`absolute -top-5 z-[1] h-7 w-11 sm:-top-6 sm:h-8 sm:w-12 ${side === 'right' ? '-right-2 rotate-[14deg]' : '-left-2 -rotate-[14deg]'}`} />}
        <button
          type="button"
          disabled={!name}
          onClick={() => onOpen(name)}
          aria-label={name ? t('openProfile', { name }) : undefined}
          className={`flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-[2.5px] bg-paper font-hand text-[34px] font-bold shadow-surface-md transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] enabled:hover:-rotate-3 sm:h-24 sm:w-24 sm:text-[40px] ${FOCUS} ${SIDE[side].text} ${
            name ? 'border-current' : 'border-dashed border-border-hover'
          } ${leading ? 'ring-[5px] ring-highlighter' : ''}`}
        >
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- user avatars are stored as data URLs
            <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <span aria-hidden="true">{name ? initialOf(name) : ''}</span>
          )}
        </button>
      </span>
      <NamePicker value={name} side={side} onPick={onPick} />
    </div>
  );
}

interface RivalryProps {
  initialP1?: string;
  initialP2?: string;
  onOpenPlayer: (username: string) => void;
}

export function Rivalry({ initialP1, initialP2, onOpenPlayer }: RivalryProps) {
  const { user } = useAuth();
  const t = useTranslations('leaderboard.rivalry');
  const locale = useLocale();
  // Explicit picks; the parent remounts this view (via `key`) when it opens a new pair.
  const [p1Pick, setP1] = useState(initialP1 ?? '');
  const [p2Pick, setP2] = useState(initialP2 ?? '');
  const [caroChampion, setCaroChampion] = useState('');
  const [rivalsOf, setRivalsOf] = useState<{ player: string; list: Rival[] }>({ player: '', list: [] });
  const [result, setResult] = useState<{ pair: string; data?: H2HData; failed?: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Default left corner: the signed-in player, else the reigning Caro champion.
  const p1 = p1Pick || user?.username || caroChampion;
  const rivals = rivalsOf.player === p1 ? rivalsOf.list : [];
  const p2 = p2Pick && p2Pick !== p1 ? p2Pick : rivals[0]?.username ?? '';

  useEffect(() => {
    if (p1Pick || user?.username) return;
    let active = true;
    fetch('/api/leaderboard/champions')
      .then((r) => r.json())
      .then((json) => {
        const top = json.champions?.caro?.username;
        if (active && top) setCaroChampion(top);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [p1Pick, user?.username]);

  // The left player's rivals: quick picks, and the default opponent.
  useEffect(() => {
    if (!p1) return;
    let active = true;
    fetch(`/api/matches/rivals?username=${encodeURIComponent(p1)}`)
      .then((r) => r.json())
      .then((json) => active && setRivalsOf({ player: p1, list: json.rivals ?? [] }))
      .catch(() => active && setRivalsOf({ player: p1, list: [] }));
    return () => {
      active = false;
    };
  }, [p1]);

  const pair = p1 && p2 && p1 !== p2 ? `${p1}\u0000${p2}\u0000${attempt}` : '';

  useEffect(() => {
    if (!pair) return;
    let active = true;
    fetch(`/api/matches/h2h?player1=${encodeURIComponent(p1)}&player2=${encodeURIComponent(p2)}`)
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error);
        return json as H2HData;
      })
      .then((json) => active && setResult({ pair, data: json }))
      .catch(() => active && setResult({ pair, failed: true }));
    return () => {
      active = false;
    };
  }, [pair, p1, p2]);

  const current = result?.pair === pair ? result : null;
  const status: 'idle' | 'loading' | 'ready' | 'error' = !pair ? 'idle' : !current ? 'loading' : current.failed ? 'error' : 'ready';
  const data = current?.data ?? null;

  const met = status === 'ready' && data && data.totalMatches > 0;
  const w1 = data?.player1.wins ?? 0;
  const w2 = data?.player2.wins ?? 0;
  const games = data
    ? Object.entries(data.byGame)
        .filter(([, s]) => s.total > 0)
        .sort((a, b) => b[1].total - a[1].total)
    : [];
  const maxGame = Math.max(1, ...games.map(([, s]) => Math.max(s.p1Wins, s.p2Wins)));
  const mostPlayed = games[0]?.[0];
  const rematchRoute = GAMES.find((g) => g.id === mostPlayed)?.route ?? '/games?genre=duels';

  return (
    <section aria-label={t('section')} className="mx-auto max-w-5xl px-4 pb-24 pt-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-2 items-center gap-x-4 gap-y-6 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-10">
        <Face
          name={p1}
          avatarUrl={data?.player1.avatarUrl ?? null}
          leading={Boolean(met && w1 > w2)}
          side="left"
          onPick={setP1}
          onOpen={onOpenPlayer}
        />
        <div className="col-span-2 row-start-2 text-center sm:col-span-1 sm:row-start-auto">
          {met ? (
            <>
              <p className="whitespace-nowrap font-hand text-[clamp(3rem,7vw,5rem)] font-bold leading-none tabular-nums">
                <span className={`text-pen ${w1 >= w2 ? '' : 'opacity-45'}`}>{w1}</span>
                <span className="mx-2 align-[0.18em] text-[0.55em] font-normal text-foreground-muted sm:mx-4">–</span>
                <span className={`text-accent ${w2 >= w1 ? '' : 'opacity-45'}`}>{w2}</span>
              </p>
              <p className="mt-3 font-hand text-[15px] tabular-nums text-foreground-muted">
                {t('duels', { count: data.totalMatches })}
                {data.draws ? ` · ${t('drawn', { count: data.draws })}` : ''}
                {data.recentMatches[0] ? ` · ${t('lastMet', { date: dateFmt(data.recentMatches[0].createdAt, locale) })}` : ''}
              </p>
            </>
          ) : (
            <p className="font-hand text-[34px] font-bold leading-none text-pen">{t('vs')}</p>
          )}
          <button
            type="button"
            onClick={() => {
              setP1(p2);
              setP2(p1);
            }}
            disabled={!p1 || !p2}
            aria-label={t('swap')}
            className={`mx-auto mt-4 flex h-10 w-10 items-center justify-center rounded-full border-[1.5px] border-border-hover bg-surface text-accent shadow-surface-sm transition-[border-color,rotate] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] enabled:hover:rotate-180 enabled:hover:border-accent disabled:opacity-40 ${FOCUS}`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 7h12l-3-3M17 17H5l3 3" />
            </svg>
          </button>
        </div>
        <Face
          name={p2}
          avatarUrl={data?.player2.avatarUrl ?? null}
          leading={Boolean(met && w2 > w1)}
          side="right"
          onPick={setP2}
          onOpen={onOpenPlayer}
        />
      </div>

      {met && (
        <div className="mx-auto mt-8 max-w-3xl">
          <div className="flex h-2.5 gap-1" aria-hidden="true">
            {w1 > 0 && <span className="h-full rounded-full" style={{ width: `${(w1 / data.totalMatches) * 100}%`, backgroundColor: SIDE.left.bar }} />}
            {data.draws > 0 && <span className="h-full rounded-full bg-border-hover" style={{ width: `${(data.draws / data.totalMatches) * 100}%` }} />}
            {w2 > 0 && <span className="h-full rounded-full" style={{ width: `${(w2 / data.totalMatches) * 100}%`, backgroundColor: SIDE.right.bar }} />}
          </div>
          <div className="mt-2 flex justify-between font-hand text-[15px] font-bold">
            <span className="text-pen">{data.player1.username}</span>
            <span className="text-accent">{data.player2.username}</span>
          </div>
        </div>
      )}

      {rivals.length > 1 && (
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          <span className="font-hand text-[16px] text-foreground-secondary">
            {t.rich('rivalsOf', { name: p1, b: (c) => <span className="font-bold text-pen">{c}</span> })}
          </span>
          {rivals.slice(0, 6).map((r) => {
            const on = r.username === p2;
            return (
              <button
                key={r.username}
                type="button"
                aria-pressed={on}
                onClick={() => setP2(r.username)}
                className={`relative inline-flex h-9 items-center gap-2 rounded-[8px] border bg-surface px-3.5 text-[13px] font-semibold shadow-surface-sm transition-colors duration-200 ${FOCUS} ${
                  on ? 'border-transparent text-foreground' : 'border-border text-foreground-secondary hover:border-border-hover hover:text-foreground'
                }`}
              >
                {on && <SegmentPill id={`rivals-${p1}`} className="rounded-[8px]" />}
                <span className="relative">{r.username}</span>
                <span className="relative font-mono text-[12px] tabular-nums text-foreground-muted">{r.totalMatches}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-12">
        {status === 'loading' && (
          <p className="text-center font-hand text-[17px] text-foreground-muted" aria-busy="true">
            {t('loading')}
          </p>
        )}
        {status === 'error' && (
          <div className="text-center">
            <p className="font-hand text-[17px] font-bold text-pen">{t('error')}</p>
            <button
              type="button"
              onClick={() => setAttempt((n) => n + 1)}
              className={`${BTN_SMALL} mt-3`}
            >
              {t('retry')}
            </button>
          </div>
        )}
        {status === 'idle' && (
          <p className="text-center font-hand text-[17px] text-foreground-muted">
            {p1 && p1 === p2 ? t('pickDifferent') : t('pickTwo')}
          </p>
        )}
        {status === 'ready' && data && data.totalMatches === 0 && (
          <div className="mx-auto max-w-xl text-center">
            <p className="font-hand text-[19px] text-foreground-secondary">
              {t.rich('neverMet', {
                p1,
                p2,
                a: (c) => <span className="font-bold text-pen">{c}</span>,
                b: (c) => <span className="font-bold text-accent">{c}</span>,
              })}
            </p>
            <Link href="/games?genre=duels" className={`${BTN_PRIMARY} mt-6`}>
              <span>{t('startDuel')}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
        )}
        {met && (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className={`${PANEL} taped p-5 [--tape-rot:-2deg] sm:p-7`}>
              <h2 className={PANEL_TITLE}>{t('byGame')}</h2>
              <ul className="mt-5 divide-y divide-[color:var(--rule-major)]">
                {games.map(([gid, s]) => (
                  <li key={gid} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-end gap-3">
                      <span className="font-mono text-[15px] font-bold tabular-nums text-pen">{s.p1Wins}</span>
                      <span className="h-2.5 rounded-full" style={{ width: `${(s.p1Wins / maxGame) * 100}%`, minWidth: s.p1Wins ? 6 : 0, backgroundColor: SIDE.left.bar }} />
                    </div>
                    <span className="flex w-32 flex-col items-center gap-1.5 text-center sm:w-44">
                      <ArtChip id={gid} />
                      <span className="w-full truncate font-hand text-[15px] font-bold text-foreground">{getGameDisplayTitle(gid)}</span>
                      <span className="font-mono text-[11.5px] tabular-nums text-foreground-muted">{t('played', { count: s.total })}</span>
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="h-2.5 rounded-full" style={{ width: `${(s.p2Wins / maxGame) * 100}%`, minWidth: s.p2Wins ? 6 : 0, backgroundColor: SIDE.right.bar }} />
                      <span className="font-mono text-[15px] font-bold tabular-nums text-accent">{s.p2Wins}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className={`${PANEL} taped p-5 [--tape-color:var(--tape-pink)] [--tape-rot:3deg] sm:p-7`}>
              <h2 className={PANEL_TITLE}>{t('lastMeetings')}</h2>
              <ol className="mt-4 divide-y divide-[color:var(--rule-major)]">
                {data.recentMatches.slice(0, 5).map((m) => (
                  <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-4 py-3 text-[14px]">
                    <span className="truncate font-hand text-[15px] font-bold text-foreground">{getGameDisplayTitle(m.gameType)}</span>
                    <span className={`truncate font-semibold ${m.outcome === 'draw' ? 'text-foreground-muted' : m.outcome === 'p1' ? 'text-pen' : 'text-accent'}`}>
                      {m.outcome === 'draw' ? t('draw') : t('won', { name: m.outcome === 'p1' ? data.player1.username : data.player2.username })}
                    </span>
                    <span className="font-mono text-[12px] tabular-nums text-foreground-muted">{dateFmt(m.createdAt, locale)}</span>
                  </li>
                ))}
              </ol>
              <Link href={rematchRoute} className={`${BTN_PRIMARY} mt-6`}>
                <span>{mostPlayed ? t('rematchIn', { game: getGameDisplayTitle(mostPlayed) }) : t('rematch')}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
