'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { useAuth, LoginModal } from '@/components/auth';
import { useSeasonal } from '@/components/seasonal';
import { useArcadeAudio, type ArcadeAudio } from '@/components/shared/useArcadeAudio';
import { Link } from '@/i18n/navigation';
import { useGameSession } from '@/hooks/useGameSession';
import { useVietnamDate } from '@/hooks/useVietnamDate';
import { getGameDisplayTitle } from '@/config/games';
import { gameAvailable, tetDay, TET_OPEN, TRAILS_OPEN, TET_RANKED } from '@/config/tet2027';

type Game = 'tettreats' | 'goattrails';
type Run = { seed: string; started: number; practice: boolean };
type Result = { score: number; data: Record<string, number | number[]>; summary: string };
export type RoundProps = { run: Run; audio: ArcadeAudio; finish: (result: Result) => void };
const fields = { tettreats: 'bestScoreTetTreats', goattrails: 'bestScoreGoatTrails' } as const;

export function Stats({ items }: { items: [string, string | number][] }) {
  return (
    <dl className="grid grid-cols-3 gap-2">
      {items.map(([name, value]) => (
        <div key={name} className="rounded-[6px] border-[1.5px] border-pen/55 bg-paper/80 px-1 py-1.5 text-center">
          <dt className="font-hand text-sm font-bold text-pen">{name}</dt>
          <dd className="font-mono text-xl font-bold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function isTypingTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || !!target.closest('input, textarea, select, [role="dialog"]'))
  );
}

export function TetGame({
  game,
  artwork,
  subtitle,
  rules,
  round: Round,
}: {
  game: Game;
  artwork: ReactNode;
  subtitle: string;
  rules: string[];
  round: React.ComponentType<RoundProps>;
}) {
  const t = useTranslations('tet');
  const common = useTranslations('play.common');
  const format = useFormatter();
  const { user, refreshUser } = useAuth();
  const audio = useArcadeAudio();
  const { theme } = useSeasonal();
  const now = useVietnamDate();
  const canPlay = gameAvailable(game, now);
  const preview = !canPlay && theme === 'tet';
  const day = tetDay(now);
  const date = (at: number) => format.dateTime(at, { day: 'numeric', month: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
  const { clearSession, startSession, ensureSessionToken, getSeed, getRunStart, getElapsedDuration } =
    useGameSession(game);
  const [loading, setLoading] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [login, setLogin] = useState(false);
  const [status, setStatus] = useState<'saving' | 'saved' | 'failed' | null>(null);
  const [localBest, setLocalBest] = useState(0);
  const pending = useRef<Result | null>(null);
  const starting = useRef(false);
  const title = getGameDisplayTitle(game);
  const field = fields[game];
  const best = user?.[field] ?? localBest;

  const start = async () => {
    if (starting.current) return;
    starting.current = true;
    audio.playClick();
    setLoading(true);
    setStatus(null);
    pending.current = null;
    clearSession();
    const token = canPlay && (await startSession(user?.id, user?.username, true));
    const seed = token && getSeed();
    setRun(
      seed
        ? { seed, started: getRunStart(), practice: false }
        : { seed: String(Math.random()), started: now, practice: true },
    );
    setResult(null);
    setLoading(false);
    starting.current = false;
  };

  // A guest keeps the original run. Renew it on sign-in, never submit a
  // result against a different seed, and consume each pending result once.
  const save = useCallback(async () => {
    const next = pending.current;
    if (!next || !user || !run || run.practice) return;
    pending.current = null;
    setStatus('saving');
    try {
      const token = await ensureSessionToken(user.id, user.username);
      if (!token || getSeed() !== run.seed) throw new Error('Session expired');
      const duration = getElapsedDuration();
      const headers = { 'Content-Type': 'application/json' };
      const score = await fetch(`/api/users/${user.id}/score`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ game, score: next.score, ...next.data, duration, sessionToken: token }),
      });
      if (!score.ok) throw new Error('Score not saved');
      const data = await score.json();
      refreshUser({ [field]: data[field] });
      const match = await fetch('/api/matches', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          gameType: game,
          duration,
          sessionToken: token,
          gameData: next.data,
          players: [{ userId: user.id, username: user.username, score: next.score, result: 'win' }],
        }),
      });
      setStatus(match.ok ? 'saved' : 'failed');
    } catch {
      setStatus('failed');
    }
  }, [ensureSessionToken, field, game, getElapsedDuration, getSeed, refreshUser, run, user]);

  useEffect(() => {
    if (user && result && pending.current) {
      const timer = setTimeout(() => void save(), 0);
      return () => clearTimeout(timer);
    }
  }, [user, result, save]);

  const finish = useCallback(
    (next: Result) => {
      setResult(next);
      setLocalBest((n) => Math.max(n, next.score));
      if (run?.practice) return;
      pending.current = next;
      if (user) void save();
      else setLogin(true);
    },
    [run, save, user],
  );

  return (
    <div className="mx-auto w-full max-w-lg px-4 pb-8 pt-4 sm:pt-7">
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <h1 className="font-hand text-3xl font-bold text-accent sm:text-4xl">{title}</h1>
          <p className="mt-1 text-sm text-foreground-secondary">{subtitle}</p>
        </div>
        <button
          className="btn-pencil min-h-11 min-w-11 shrink-0 !p-2"
          onClick={audio.toggleMute}
          aria-label={audio.muted ? t('unmute') : t('mute')}
          title={audio.muted ? t('unmute') : t('mute')}
        >
          <svg
            width="21"
            height="21"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 9h4l5-5v16l-5-5H3Z" />
            <path d={audio.muted ? 'M16 9l6 6m0-6-6 6' : 'M16 8q4 4 0 8m3-11q7 7 0 14'} />
          </svg>
        </button>
      </div>
      {run && !result ? (
        <>
          {run.practice && <p className="mb-2 text-center text-sm text-pen">{t('practice')}</p>}
          <Round run={run} audio={audio} finish={finish} />
        </>
      ) : (
        <div className="sheet taped mt-7 flex flex-col items-center gap-4 p-5 text-center">
          {result ? (
            <div className="sticky-note stamp-in w-full p-4 [--note-color:var(--sticky-green)]" role="status">
              <h2 className="font-hand text-xl font-bold text-accent">{t('finished')}</h2>
              <p className="font-hand text-4xl font-bold tabular-nums text-pen">{format.number(result.score)}</p>
              <p className="mt-1 text-sm">{result.summary}</p>
              {status && <p className="mt-2 text-sm font-semibold">{t(status)}</p>}
              {run?.practice && <p className="mt-2 text-sm">{t('practice')}</p>}
            </div>
          ) : (
            artwork
          )}
          <p className="font-hand font-bold text-accent">
            {common('best')} · <span className="font-mono tabular-nums">{format.number(best)}</span>
          </p>
          {canPlay || preview ? (
            <button className="btn-ink w-full" onClick={start} disabled={loading || status === 'saving'}>
              {loading ? t('loading') : result ? common('playAgain') : common('startGame')}
            </button>
          ) : (
            now > 0 && <p>{t('soon', { game: title, date: date(game === 'goattrails' ? TRAILS_OPEN : TET_OPEN) })}</p>
          )}
          {result && !user && !run?.practice && (
            <button className="btn-pencil" onClick={() => setLogin(true)}>
              {common('saveTitle')}
            </button>
          )}
          {game === 'tettreats' &&
            day > 0 &&
            (day <= 2 ? (
              <p className="text-sm">{t('ranked', { date: date(TET_RANKED) })}</p>
            ) : (
              <Link className="btn-pencil" href="/rewards?tab=event#tet-board">
                {t('board')}
              </Link>
            ))}
          {canPlay && (
            <Link href={`/leaderboard?game=${game}`} className="scribble-link py-2 text-sm font-bold text-accent">
              {common('viewLeaderboard')}
            </Link>
          )}
        </div>
      )}
      {(!run || result) && (
        <ol className="mt-7 space-y-3">
          {rules.map((rule, i) => (
            <li key={i} className="flex items-start gap-3 text-sm leading-6">
              <span className="font-hand text-lg font-bold tabular-nums text-pen">{i + 1}.</span>
              {rule}
            </li>
          ))}
        </ol>
      )}
      {login && result && (
        <LoginModal
          title={common('saveTitle')}
          subtitle={common('saveSubtitle', { score: result.score })}
          onSuccess={() => setLogin(false)}
          onClose={() => setLogin(false)}
        />
      )}
    </div>
  );
}
