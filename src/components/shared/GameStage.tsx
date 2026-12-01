"use client";

import { useId, useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { GAME_MODES, getGameById, type GamePlayMode } from "@/config/games";
import { PortalDialog } from "./PortalDialog";

const MODE_BADGE_LABELS: Record<GamePlayMode, string> = {
  solo: "Solo",
  online: "Online",
  bot: "vs Bot",
  local: "Local 2P",
};

const ICON_BTN =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-surface text-foreground-secondary transition-colors hover:border-border-hover hover:bg-surface-hover hover:text-foreground active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-40";

const TEXT_BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold text-foreground-secondary transition-colors hover:border-border-hover hover:bg-surface-hover hover:text-foreground active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-40";

export interface GameStageProps {
  /** Game ID in `GAMES` (auto-populates title, mode badge, and leaderboard link). */
  gameId?: string;
  /** Override display title. */
  title?: string;
  /** Concise single-line subtitle beneath the title. */
  subtitle?: string;
  /** Explicit mode badge text (e.g. "Solo", "1v1 Duel", "Expert"). */
  modeBadge?: string;
  /** Max container width class (defaults to `max-w-5xl`). */
  maxWidthClassName?: string;
  /** Rules drawer title (defaults to `How to Play`). */
  rulesTitle?: string;
  /** Rules content; when provided, displays the `?` Rules button and PortalDialog drawer. */
  rules?: ReactNode;
  /** Current audio mute state; controls icon & aria-pressed when `onToggleMute` is supplied. */
  muted?: boolean;
  onToggleMute?: () => void;
  /** Current pause state; controls icon & aria-pressed when `onTogglePause` is supplied. */
  paused?: boolean;
  onTogglePause?: () => void;
  /** Restart handler; when provided, renders the Restart button. */
  onRestart?: () => void;
  restartLabel?: string;
  restartDisabled?: boolean;
  /** Override back link (defaults to `/games`). */
  backHref?: string;
  backLabel?: string;
  /** Override leaderboard link (defaults to `/leaderboard?game=<gameId>` or `/leaderboard`). */
  leaderboardHref?: string;
  /** Optional right-aligned stats strip (e.g. Score, Best, Moves). */
  statsSlot?: ReactNode;
  /** Optional extra controls rendered in the top utility row. */
  headerExtra?: ReactNode;
  className?: string;
  children: ReactNode;
}

/**
 * Canonical game arena wrapper (`<div>`, never nested `<main>`):
 * unified top utility row (`← Games`, `Leaderboard`, `?` Rules drawer, Mute/Pause/Restart with
 * automatic `.blur()` on click so Space/Enter stay locked to gameplay), aligned header, and stats slot.
 */
export function GameStage({
  gameId,
  title,
  subtitle,
  modeBadge,
  maxWidthClassName = "max-w-5xl",
  rulesTitle,
  rules,
  muted = false,
  onToggleMute,
  paused = false,
  onTogglePause,
  onRestart,
  restartLabel = "Restart",
  restartDisabled = false,
  backHref = "/games",
  backLabel = "Games",
  leaderboardHref,
  statsSlot,
  headerExtra,
  className = "",
  children,
}: GameStageProps) {
  const [rulesOpen, setRulesOpen] = useState(false);
  const rulesTitleId = useId();

  const gameMeta = gameId ? getGameById(gameId) : undefined;
  const resolvedTitle = title ?? gameMeta?.title ?? "Game Arena";
  const resolvedLeaderboardHref =
    leaderboardHref ??
    (gameId ? `/leaderboard?game=${encodeURIComponent(gameId)}` : "/leaderboard");

  const resolvedModeBadge =
    modeBadge ??
    (gameId && GAME_MODES[gameId]
      ? GAME_MODES[gameId].map((m) => MODE_BADGE_LABELS[m]).join(" · ")
      : undefined);

  const runAndBlur =
    (fn?: () => void) => (e: MouseEvent<HTMLButtonElement>) => {
      e.currentTarget.blur();
      fn?.();
    };

  return (
    <div
      data-surface="arena"
      className={`mx-auto w-full ${maxWidthClassName} px-4 py-4 sm:px-6 sm:py-6 ${className}`}
    >
      {/* Top utility row */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
        <div className="flex items-center gap-2">
          <Link href={backHref} className={TEXT_BTN}>
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
            <span>{backLabel}</span>
          </Link>

          <Link href={resolvedLeaderboardHref} className={TEXT_BTN}>
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M8 21h8" />
              <path d="M12 17v4" />
              <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
              <path d="M7 6H4v2a3 3 0 0 0 3 3" />
              <path d="M17 6h3v2a3 3 0 0 1-3 3" />
            </svg>
            <span>Leaderboard</span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          {headerExtra}

          {rules && (
            <button
              type="button"
              onClick={runAndBlur(() => setRulesOpen(true))}
              aria-haspopup="dialog"
              aria-label={`How to play ${resolvedTitle}`}
              title="How to play"
              className={ICON_BTN}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M9.5 9.5a2.5 2.5 0 0 1 4.9.7c0 1.7-2.4 2.1-2.4 3.5" />
                <circle cx="12" cy="17.2" r="0.6" fill="currentColor" stroke="none" />
              </svg>
            </button>
          )}

          {onToggleMute && (
            <button
              type="button"
              onClick={runAndBlur(onToggleMute)}
              aria-pressed={muted}
              aria-label={muted ? "Unmute sound" : "Mute sound"}
              title={muted ? "Unmute sound" : "Mute sound"}
              className={ICON_BTN}
            >
              {muted ? (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="22" y1="9" x2="16" y2="15" />
                  <line x1="16" y1="9" x2="22" y2="15" />
                </svg>
              ) : (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              )}
            </button>
          )}

          {onTogglePause && (
            <button
              type="button"
              onClick={runAndBlur(onTogglePause)}
              aria-pressed={paused}
              aria-label={paused ? "Resume game" : "Pause game"}
              title={paused ? "Resume" : "Pause"}
              className={ICON_BTN}
            >
              {paused ? (
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <polygon points="7 4 20 12 7 20 7 4" />
                </svg>
              ) : (
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <rect x="6" y="4" width="4" height="16" rx="1" />
                  <rect x="14" y="4" width="4" height="16" rx="1" />
                </svg>
              )}
            </button>
          )}

          {onRestart && (
            <button
              type="button"
              onClick={runAndBlur(onRestart)}
              disabled={restartDisabled}
              aria-label={restartLabel}
              title={restartLabel}
              className={TEXT_BTN}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              <span className="hidden sm:inline">{restartLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* Aligned Title / Mode Badge / Optional Stats */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              {resolvedTitle}
            </h1>
            {resolvedModeBadge && (
              <span className="inline-flex items-center rounded-full border border-border bg-surface px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-accent">
                {resolvedModeBadge}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="mt-1 text-sm text-foreground-secondary">{subtitle}</p>
          )}
        </div>

        {statsSlot && (
          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
            {statsSlot}
          </div>
        )}
      </div>

      {children}

      {/* Rules drawer modal */}
      {rules && (
        <PortalDialog
          open={rulesOpen}
          onClose={() => setRulesOpen(false)}
          surface="arena"
          labelledBy={rulesTitleId}
          maxWidthClassName="max-w-md"
          closeLabel="Close rules"
        >
          <div className="p-6">
            <div className="mb-4 pr-10">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
                {resolvedTitle}
              </p>
              <h2
                id={rulesTitleId}
                className="mt-1 text-lg font-bold tracking-tight text-foreground"
              >
                {rulesTitle ?? `How to Play ${resolvedTitle}`}
              </h2>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-foreground-secondary">
              {rules}
            </div>
            <button
              type="button"
              onClick={() => setRulesOpen(false)}
              className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-cta px-4 text-sm font-bold text-cta-foreground transition-colors hover:bg-cta-hover"
            >
              Got it
            </button>
          </div>
        </PortalDialog>
      )}
    </div>
  );
}

export function StageStat({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string | number;
  highlight?: boolean;
}) {
  return (
    <div
      className={`flex min-w-[76px] flex-col rounded-xl border px-3 py-1.5 ${
        highlight
          ? "border-accent/40 bg-accent/10"
          : "border-border bg-surface"
      }`}
    >
      <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground-muted">
        {label}
      </span>
      <span className="font-mono text-base font-bold tabular-nums text-foreground">
        {typeof value === "number" ? value.toLocaleString("en-US") : value}
      </span>
    </div>
  );
}
