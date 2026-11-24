'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/auth';
import { GAMES, getGameDisplayTitle } from '@/config/games';
import { GameVisualGraphic } from '@/components/landing/GameVisualGraphic';
import { BTN_PRIMARY, DISPLAY, FOCUS, LABEL, PANEL } from '@/components/landing/observatory/ui';
import { usePausedSvg } from '@/components/landing/observatory/usePausedSvg';
import { initialOf } from './board';

const NAME = 'font-[family-name:var(--font-display)] font-extralight tracking-[0.03em] [font-stretch:110%]';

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

const dateFmt = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function ArtChip({ id }: { id: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  usePausedSvg(ref, true);
  return (
    <span ref={ref} aria-hidden="true" className="relative block aspect-[16/10] w-12 shrink-0 overflow-hidden rounded-md border border-white/10 bg-black">
      <GameVisualGraphic id={id} />
    </span>
  );
}

/**
 * The player's name is the picker: activating it swaps in a search combobox in place.
 * Enter only accepts a highlighted result, so an unknown name never reaches the record.
 */
function NamePicker({ value, side, onPick }: { value: string; side: 'left' | 'right'; onPick: (name: string) => void }) {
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
        aria-label={value ? `${value}, change player` : 'Choose a player'}
        className={`group flex max-w-full items-center justify-center gap-2 rounded border-b border-white/20 pb-1 text-white transition-colors hover:border-white/50 ${align} ${FOCUS}`}
      >
        <span className={`min-w-0 truncate text-[clamp(1.25rem,2.6vw,2.25rem)] ${NAME}`}>{value || 'Choose a player'}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="shrink-0 text-slate-400 group-hover:text-white" aria-hidden="true">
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
        aria-label={`Search players to replace ${value || 'this side'}`}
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
        placeholder="Search players"
        className={`h-10 w-full rounded-full border border-white/25 bg-black/60 px-4 text-sm text-slate-100 placeholder:text-slate-400 ${FOCUS}`}
      />
      <ul id={listId} role="listbox" className={`absolute left-0 right-0 top-12 z-20 overflow-hidden rounded-2xl border border-white/15 bg-[#05070d] py-1 ${show.length ? '' : 'hidden'}`}>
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
            className={`cursor-pointer px-4 py-2 text-left text-sm ${i === active ? 'bg-white/[0.07] text-white' : 'text-slate-300'}`}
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
  return (
    <div className={`flex min-w-0 flex-col items-center gap-4 sm:flex-row ${side === 'right' ? 'sm:flex-row-reverse' : ''}`}>
      <button
        type="button"
        disabled={!name}
        onClick={() => onOpen(name)}
        aria-label={name ? `Open ${name}'s profile` : undefined}
        className={`flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border ${DISPLAY} text-[34px] sm:h-24 sm:w-24 sm:text-[40px] ${FOCUS} ${
          leading ? 'border-amber-200/70 text-amber-50' : 'border-white/20 text-slate-300'
        } ${name ? '' : 'border-dashed'}`}
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- user avatars are stored as data URLs
          <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <span aria-hidden="true">{name ? initialOf(name) : ''}</span>
        )}
      </button>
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
    <section aria-label="Head-to-head" className="mx-auto max-w-7xl px-4 pb-24 pt-12 sm:px-6 sm:pt-16 lg:px-8">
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
              <p className={`${DISPLAY} whitespace-nowrap text-[clamp(2.5rem,6vw,4.75rem)] leading-none tracking-[0.04em]`}>
                <span className={w1 >= w2 ? 'text-white' : 'text-slate-400'}>{w1}</span>
                <span className="mx-2 text-slate-400 sm:mx-4">–</span>
                <span className={w2 >= w1 ? 'text-white' : 'text-slate-400'}>{w2}</span>
              </p>
              <p className="mt-3 font-mono text-xs tabular-nums text-slate-400">
                {data.totalMatches} duels{data.draws ? ` · ${data.draws} drawn` : ''}
                {data.recentMatches[0] ? ` · last met ${dateFmt(data.recentMatches[0].createdAt)}` : ''}
              </p>
            </>
          ) : (
            <p className={`${DISPLAY} text-2xl tracking-[0.2em] text-slate-400`}>vs</p>
          )}
          <button
            type="button"
            onClick={() => {
              setP1(p2);
              setP2(p1);
            }}
            disabled={!p1 || !p2}
            aria-label="Swap sides"
            className={`mx-auto mt-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-slate-300 transition-colors hover:border-white/40 hover:text-white disabled:opacity-40 ${FOCUS}`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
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
          <div className="flex h-1.5 overflow-hidden rounded-full bg-white/[0.06]" aria-hidden="true">
            <span className="h-full bg-slate-100" style={{ width: `${(w1 / data.totalMatches) * 100}%` }} />
            <span className="h-full bg-white/[0.12]" style={{ width: `${(data.draws / data.totalMatches) * 100}%` }} />
            <span className="h-full bg-slate-500" style={{ width: `${(w2 / data.totalMatches) * 100}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-xs text-slate-400">
            <span>{data.player1.username}</span>
            <span>{data.player2.username}</span>
          </div>
        </div>
      )}

      {rivals.length > 1 && (
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          <span className="text-sm text-slate-400">{p1}&apos;s rivals:</span>
          {rivals.slice(0, 6).map((r) => {
            const on = r.username === p2;
            return (
              <button
                key={r.username}
                type="button"
                aria-pressed={on}
                onClick={() => setP2(r.username)}
                className={`inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm transition-colors ${FOCUS} ${
                  on ? 'border-amber-200/55 bg-amber-300/[0.07] text-amber-100' : 'border-white/12 text-slate-300 hover:border-white/35'
                }`}
              >
                {r.username}
                <span className="font-mono text-xs tabular-nums text-current/70">{r.totalMatches}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-12">
        {status === 'loading' && (
          <p className="text-center text-sm text-slate-400" aria-busy="true">
            Reading the record…
          </p>
        )}
        {status === 'error' && (
          <div className="text-center">
            <p className="text-sm text-slate-300">The record is unavailable right now.</p>
            <button
              type="button"
              onClick={() => setAttempt((n) => n + 1)}
              className={`mt-3 inline-flex h-9 items-center rounded-full border border-white/20 px-4 text-xs uppercase tracking-[0.2em] text-slate-200 transition-colors hover:border-white/45 hover:text-white ${FOCUS}`}
            >
              Try again
            </button>
          </div>
        )}
        {status === 'idle' && (
          <p className="text-center text-sm text-slate-400">
            {p1 && p1 === p2 ? 'Pick two different players.' : 'Pick two players to compare their record.'}
          </p>
        )}
        {status === 'ready' && data && data.totalMatches === 0 && (
          <div className="mx-auto max-w-xl text-center">
            <p className="text-base text-slate-200">
              {p1} and {p2} have never met in a ranked duel.
            </p>
            <Link href="/games?genre=duels" className={`${BTN_PRIMARY} mt-6`}>
              <span>Start a duel</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-current/30">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </Link>
          </div>
        )}
        {met && (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className={`${PANEL} p-5 sm:p-7`}>
              <h2 className={`${LABEL} text-slate-400`}>By game</h2>
              <ul className="mt-5 space-y-4">
                {games.map(([gid, s]) => (
                  <li key={gid} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
                    <div className="flex items-center justify-end gap-3">
                      <span className="font-mono text-sm tabular-nums text-slate-100">{s.p1Wins}</span>
                      <span className="h-2 rounded-full bg-slate-100" style={{ width: `${(s.p1Wins / maxGame) * 100}%`, minWidth: s.p1Wins ? 4 : 0 }} />
                    </div>
                    <span className="flex w-36 flex-col items-center gap-1.5 text-center sm:w-44">
                      <ArtChip id={gid} />
                      <span className="w-full truncate text-xs uppercase tracking-[0.16em] text-slate-300">{getGameDisplayTitle(gid)}</span>
                      <span className="font-mono text-[11px] tabular-nums text-slate-400">{s.total} played</span>
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="h-2 rounded-full bg-slate-500" style={{ width: `${(s.p2Wins / maxGame) * 100}%`, minWidth: s.p2Wins ? 4 : 0 }} />
                      <span className="font-mono text-sm tabular-nums text-slate-300">{s.p2Wins}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className={`${PANEL} p-5 sm:p-7`}>
              <h2 className={`${LABEL} text-slate-400`}>Last meetings</h2>
              <ol className="mt-4 divide-y divide-white/[0.06]">
                {data.recentMatches.slice(0, 5).map((m) => (
                  <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-4 py-3 text-sm">
                    <span className="truncate text-slate-200">{getGameDisplayTitle(m.gameType)}</span>
                    <span className="truncate text-slate-300">
                      {m.outcome === 'draw' ? 'Draw' : `${m.outcome === 'p1' ? data.player1.username : data.player2.username} won`}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-slate-400">{dateFmt(m.createdAt)}</span>
                  </li>
                ))}
              </ol>
              <Link href={rematchRoute} className={`${BTN_PRIMARY} mt-6`}>
                <span>Rematch{mostPlayed ? ` in ${getGameDisplayTitle(mostPlayed)}` : ''}</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-current/30">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
