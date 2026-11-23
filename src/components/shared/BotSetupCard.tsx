"use client";

import { useState } from "react";
import { BOT_LEVELS, type BotLevel } from "@/lib/botMatch";

interface SideOption<S extends string> {
  id: S;
  label: string;
}

interface BotSetupCardProps<S extends string> {
  sides: SideOption<S>[];
  defaultSide: S;
  /** Whether the player is signed in (bot games are only saved for signed-in players). */
  signedIn: boolean;
  onStart: (level: BotLevel, side: S) => void;
}

/**
 * Lobby card for starting a practice game against the built-in bot:
 * pick a difficulty and a side, then start.
 */
export function BotSetupCard<S extends string>({
  sides,
  defaultSide,
  signedIn,
  onStart,
}: BotSetupCardProps<S>) {
  const [level, setLevel] = useState<BotLevel>("medium");
  const [side, setSide] = useState<S>(defaultSide);

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 space-y-4">
      <div className="flex items-center gap-2.5">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-accent shrink-0"
          aria-hidden="true"
        >
          <rect x="4" y="8" width="16" height="12" rx="3" />
          <path d="M12 4v4" />
          <circle cx="12" cy="3" r="1" />
          <circle cx="9" cy="14" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="15" cy="14" r="1.2" fill="currentColor" stroke="none" />
          <path d="M2 13v3M22 13v3" />
        </svg>
        <h2 className="text-lg font-bold text-foreground">Play vs Bot</h2>
      </div>
      <p className="text-sm text-foreground-secondary">
        Practice against the computer. Games are saved to your match history but never count
        toward the leaderboard.
      </p>

      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold uppercase tracking-wider text-foreground-muted mb-2">
          Difficulty
        </legend>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Difficulty">
          {BOT_LEVELS.map((l) => {
            const active = l.id === level;
            return (
              <button
                key={l.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setLevel(l.id)}
                className={`rounded-xl border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  active
                    ? "border-accent bg-accent/10 text-foreground"
                    : "border-border bg-background text-foreground-secondary hover:text-foreground hover:border-border-hover"
                }`}
              >
                {l.label}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-foreground-muted">
          {BOT_LEVELS.find((l) => l.id === level)?.hint}
        </p>
      </fieldset>

      <fieldset>
        <legend className="text-xs font-semibold uppercase tracking-wider text-foreground-muted mb-2">
          You play
        </legend>
        <div
          className="grid gap-2"
          style={{ gridTemplateColumns: `repeat(${sides.length}, minmax(0, 1fr))` }}
          role="radiogroup"
          aria-label="Your side"
        >
          {sides.map((s) => {
            const active = s.id === side;
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setSide(s.id)}
                className={`rounded-xl border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  active
                    ? "border-accent bg-accent/10 text-foreground"
                    : "border-border bg-background text-foreground-secondary hover:text-foreground hover:border-border-hover"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <button
        type="button"
        onClick={() => onStart(level, side)}
        className="w-full rounded-xl bg-cta py-3 text-sm font-bold text-cta-foreground hover:bg-cta-hover transition-colors"
      >
        Start Practice Game
      </button>
      {!signedIn && (
        <p className="text-xs text-foreground-muted text-center">
          Sign in to keep your bot games in your match history.
        </p>
      )}
    </div>
  );
}

export type BotSaveState = "idle" | "saving" | "saved" | "failed" | "guest";

/** One-line status under a finished bot game's result. */
export function BotSaveNote({ state }: { state: BotSaveState }) {
  const text =
    state === "saving"
      ? "Saving to your match history..."
      : state === "saved"
      ? "Saved to your match history. Not ranked."
      : state === "failed"
      ? "Could not save this game to your history."
      : state === "guest"
      ? "Sign in to keep bot games in your match history."
      : "";
  if (!text) return null;
  return (
    <p className={`text-xs ${state === "failed" ? "text-rose-400" : "text-foreground-muted"}`}>{text}</p>
  );
}
