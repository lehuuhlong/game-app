'use client';

/**
 * Keystroke Comet duel overlay cards: lobby (create / join), waiting room, countdown, the
 * "station lost" wait, and the result. Rendered inside the arena by GameTypeComet.
 */

import { useState } from 'react';
import type { TypeCometGameOver, TypeCometProgress, TypeCometWords } from '@/types/socket';
import { getLanguage, getLevel } from './words';
import type { Language, LanguageInfo } from './words';
import { BTN_PRIMARY, BTN_SECONDARY, FOCUS_RING } from './ui';
import { ModeTabs, WordPicker } from './WordPicker';
import { normalizeRoomCode } from '@/lib/roomDeepLink';

export type DuelView = 'lobby' | 'waiting' | 'countdown' | 'defeated' | 'finished' | 'lost';

export const DUEL_RULES =
  'Same opening comets for both. Every 20-key combo, and every heavy comet you type down, sends a heavy comet to your rival (at most one every 1.5 s). Lose your station and you lose; after 3:00 the higher score wins. No pausing: a tab hidden for 5 s forfeits.';

export function wordsLabel(words: TypeCometWords | null): string {
  if (!words) return '';
  const lang = getLanguage(words.lang);
  return `${lang.name} · ${getLevel(lang, words.level).label}`;
}

interface DuelPanelProps {
  view: DuelView;
  me: string | null;
  language: LanguageInfo;
  levelId: string;
  onSelectWords(lang: Language, levelId: string): void;
  onModeChange(mode: 'solo' | 'duel'): void;
  roomId: string;
  roomWords: TypeCometWords | null;
  players: string[];
  error: string;
  joinCode: string;
  onJoinCode(code: string): void;
  countdown: number;
  result: TypeCometGameOver | null;
  /** Usernames that asked for a rematch (it starts when both did). */
  rematchVotes: string[];
  onCreate(): void;
  onJoin(): void;
  onLeave(): void;
  onRematch(): void;
  /** Why the duel can't go on (connection, word list); shown on the 'lost' card. */
  lostReason: string | null;
}

export function DuelPanel(props: DuelPanelProps) {
  const { view, me, roomWords, error } = props;
  const opponentName = props.players.find((p) => p !== me) ?? null;

  if (view === 'lobby') {
    return (
      <>
        <ModeTabs mode="duel" onChange={props.onModeChange} />
        <h2 className="text-lg font-bold tracking-tight text-foreground">Duel a rival</h2>
        <WordPicker language={props.language} levelId={props.levelId} onSelect={props.onSelectWords} />
        <button type="button" onClick={props.onCreate} className={`${BTN_PRIMARY} mt-4 w-full`}>
          <IconPlus />
          <span>Create Room</span>
        </button>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            props.onJoin();
          }}
        >
          <label htmlFor="typecomet-room-code" className="sr-only">
            Room code
          </label>
          <input
            id="typecomet-room-code"
            value={props.joinCode}
            onChange={(e) => props.onJoinCode(normalizeRoomCode(e.target.value))}
            placeholder="ROOM CODE"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={6}
            className={`min-h-11 w-full min-w-0 rounded-xl border border-border bg-background px-3 text-center font-mono text-sm font-bold uppercase tracking-[0.3em] text-foreground placeholder:tracking-[0.15em] placeholder:text-foreground-muted ${FOCUS_RING}`}
            style={{ fontSize: 16 }}
          />
          <button type="submit" className={`${BTN_SECONDARY} shrink-0`} disabled={props.joinCode.length !== 6}>
            Join
          </button>
        </form>
        {error && (
          <p role="alert" className="mt-2 text-xs font-medium text-red-400">
            {error}
          </p>
        )}
        <p className="mt-3 text-xs leading-relaxed text-foreground-secondary">{DUEL_RULES}</p>
      </>
    );
  }

  if (view === 'waiting') {
    return <WaitingRoom {...props} />;
  }

  if (view === 'countdown') {
    return (
      <>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-foreground-secondary">Duel starts in</p>
        <div className="mt-1 font-mono text-5xl font-extrabold tabular-nums text-foreground" aria-live="polite">
          {Math.max(1, props.countdown)}
        </div>
        <p className="mt-2 text-sm text-foreground">
          vs <span className="font-semibold">{opponentName ?? 'rival'}</span>
        </p>
        <p className="mt-0.5 text-xs text-foreground-secondary">{wordsLabel(roomWords)}</p>
        <p className="mt-3 text-xs leading-relaxed text-foreground-secondary">
          Combos send heavy comets across. Keep your station alive.
        </p>
        <button type="button" onClick={props.onLeave} className={`${BTN_SECONDARY} mt-3 w-full`}>
          Leave (forfeit)
        </button>
      </>
    );
  }

  if (view === 'lost') {
    return (
      <>
        <h2 className="text-lg font-bold tracking-tight text-foreground">Duel interrupted</h2>
        <p role="alert" className="mt-2 text-xs leading-relaxed text-foreground-secondary">
          {props.lostReason}
        </p>
        <button type="button" onClick={props.onLeave} className={`${BTN_PRIMARY} mt-4 w-full`}>
          Back to lobby
        </button>
      </>
    );
  }

  if (view === 'defeated') {
    return (
      <>
        <h2 className="text-lg font-bold tracking-tight text-foreground">Station lost</h2>
        <p className="mt-2 flex items-center justify-center gap-2 text-xs text-foreground-secondary" role="status">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-border-hover border-t-accent motion-reduce:animate-none" aria-hidden />
          Waiting for the result…
        </p>
        <button type="button" onClick={props.onLeave} className={`${BTN_SECONDARY} mt-4 w-full`}>
          Leave
        </button>
      </>
    );
  }

  return <ResultCard {...props} opponentName={opponentName} />;
}

function WaitingRoom({ roomId, roomWords, players, error, onLeave }: DuelPanelProps) {
  const [copied, setCopied] = useState(false);
  const copyLink = () => {
    const url = `${window.location.origin}/games/typecomet?room=${roomId}`;
    navigator.clipboard
      ?.writeText(url)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {
        /* clipboard blocked: the code is still on screen */
      });
  };
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-foreground-secondary">Room code</p>
      <div className="mt-1 font-mono text-3xl font-extrabold tabular-nums tracking-[0.25em] text-foreground">{roomId}</div>
      <p className="mt-1 text-xs text-foreground-secondary">{wordsLabel(roomWords)}</p>
      <button type="button" onClick={copyLink} className={`${BTN_SECONDARY} mt-3 w-full`}>
        {copied ? <IconCheck /> : <IconLink />}
        <span>{copied ? 'Link copied' : 'Copy invite link'}</span>
      </button>
      <p className="mt-3 flex items-center justify-center gap-2 text-xs text-foreground-secondary" role="status">
        <span className="font-mono tabular-nums text-foreground">{Math.min(2, players.length)}/2</span>
        {players.length < 2 ? 'Waiting for a rival to join…' : 'Rival found, starting…'}
      </p>
      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-red-400">
          {error}
        </p>
      )}
      <button type="button" onClick={onLeave} className={`${BTN_SECONDARY} mt-3 w-full`}>
        Leave Room
      </button>
    </>
  );
}

function ResultCard({
  me,
  result,
  players,
  rematchVotes,
  onLeave,
  onRematch,
  opponentName,
}: DuelPanelProps & { opponentName: string | null }) {
  if (!result) return null;
  const won = result.winner !== null && result.winner === me;
  const draw = result.winner === null;
  const title = draw ? 'Draw' : won ? 'Victory' : 'Defeat';
  let reason: string;
  if (result.reason === 'station') reason = won ? "Your rival's station fell." : 'Your station fell.';
  else if (result.reason === 'disconnect') reason = won ? 'Your rival left the match.' : 'You left the match.';
  else if (result.reason === 'forfeit') reason = won ? 'Your rival hid their game and forfeited.' : 'Your tab was hidden too long: forfeited.';
  else reason = draw ? "Time's up: dead even." : "Time's up: the higher score wins.";

  const mine = result.players.find((p) => p.username === me);
  const theirs = result.players.find((p) => p.username !== me);
  const rivalHere = opponentName !== null && players.length >= 2;
  const iVoted = me !== null && rematchVotes.includes(me);
  const rivalVoted = opponentName !== null && rematchVotes.includes(opponentName);

  return (
    <>
      <h2 className={`text-2xl font-extrabold tracking-tight ${won ? 'text-accent' : 'text-foreground'}`}>{title}</h2>
      <p className="mt-1 text-xs text-foreground-secondary">{reason}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <ScoreColumn label="You" p={mine} highlight={won} />
        <ScoreColumn label={theirs?.username ?? 'Rival'} p={theirs} highlight={!draw && !won} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={onLeave} className={BTN_SECONDARY}>
          Leave
        </button>
        <button type="button" onClick={onRematch} disabled={!rivalHere || iVoted} className={BTN_PRIMARY} aria-pressed={iVoted}>
          <IconRematch />
          <span>{iVoted ? 'Ready' : rivalVoted ? 'Accept' : 'Rematch'}</span>
        </button>
      </div>
      <p className="mt-2 min-h-4 text-[11px] text-foreground-secondary" role="status">
        {!rivalHere
          ? 'Your rival left the room.'
          : iVoted
            ? `Waiting for ${opponentName} to accept…`
            : rivalVoted
              ? `${opponentName} wants a rematch.`
              : ''}
      </p>
    </>
  );
}

function ScoreColumn({ label, p, highlight }: { label: string; p?: TypeCometProgress; highlight: boolean }) {
  return (
    <div className={`rounded-xl border px-2 py-2.5 ${highlight ? 'border-accent/50 bg-accent/10' : 'border-border bg-background-secondary/60'}`}>
      <span className="block truncate text-[11px] font-semibold uppercase tracking-wider text-foreground-secondary">{label}</span>
      <span className="block font-mono text-xl font-bold tabular-nums text-foreground">{(p?.score ?? 0).toLocaleString('en-US')}</span>
      <span className="block font-mono text-[11px] tabular-nums text-foreground-secondary">
        wave {p?.wave ?? 1} · {p?.defeated ? 'station lost' : `${p?.shields ?? 0} shields`}
      </span>
    </div>
  );
}

const ICON = {
  width: 16,
  height: 16,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

function IconPlus() {
  return (
    <svg {...ICON}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function IconLink() {
  return (
    <svg {...ICON}>
      <path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1 1" />
      <path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1-1" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg {...ICON}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function IconRematch() {
  return (
    <svg {...ICON}>
      <polyline points="1 4 1 10 7 10" />
      <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
    </svg>
  );
}
