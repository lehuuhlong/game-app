"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { BOT_LEVELS, type BotLevel } from "@/lib/botMatch";

interface SideOption<S extends string> {
  id: S;
  label: string;
}

export interface BotSetupCardProps<S extends string> {
  sides: SideOption<S>[];
  defaultSide: S;
  /** Whether the player is signed in (bot games are only saved for signed-in players). */
  signedIn: boolean;
  onStart: (level: BotLevel, side: S) => void;
}

interface RadioOption<T extends string> {
  id: T;
  label: string;
}

function RovingRadioGroup<T extends string>({
  options,
  value,
  onChange,
  label,
  columns = options.length,
}: {
  options: readonly RadioOption<T>[];
  value: T;
  onChange: (next: T) => void;
  label: string;
  columns?: number;
}) {
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  // One id per group: the card renders two groups (level, side), and a shared layoutId would
  // fly the pill from one group to the other.
  const pillId = `bot-option-pill-${useId()}`;
  const reduce = useReducedMotion();

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIndex = (index + 1) % options.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIndex = (index - 1 + options.length) % options.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = options.length - 1;
    }

    if (nextIndex === null) return;
    e.preventDefault();
    const nextOption = options[nextIndex];
    if (nextOption) {
      onChange(nextOption.id);
      buttonRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      className="grid gap-2"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      role="radiogroup"
      aria-label={label}
    >
      {options.map((opt, idx) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            ref={(el) => {
              buttonRefs.current[idx] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(opt.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`relative min-h-11 rounded-xl border border-border bg-background px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              active
                ? "text-foreground"
                : "text-foreground-secondary hover:border-border-hover hover:text-foreground"
            }`}
          >
            {/* The selected pill slides between options (DESIGN.md "Sliding indicators") */}
            {active && (
              <motion.span
                layoutId={pillId}
                aria-hidden="true"
                transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 40, mass: 0.9 }}
                className="absolute -inset-px rounded-xl border border-accent bg-accent/15"
              />
            )}
            <span className="relative">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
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
    <div className="space-y-4 rounded-2xl border border-border bg-surface p-6">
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
          className="shrink-0 text-accent"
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
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-foreground-secondary">
          Difficulty
        </legend>
        <RovingRadioGroup
          options={BOT_LEVELS}
          value={level}
          onChange={setLevel}
          label="Difficulty"
          columns={3}
        />
        <p className="text-xs text-foreground-muted">
          {BOT_LEVELS.find((l) => l.id === level)?.hint}
        </p>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-foreground-secondary">
          You play
        </legend>
        <RovingRadioGroup
          options={sides}
          value={side}
          onChange={setSide}
          label="Your side"
        />
      </fieldset>

      <button
        type="button"
        onClick={() => onStart(level, side)}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-cta py-3 text-sm font-bold text-cta-foreground shadow-surface-sm transition-colors hover:bg-cta-hover active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        Start Practice Game
      </button>
      {!signedIn && (
        <p className="text-center text-xs text-foreground-muted">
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
    <p
      className={`text-xs ${state === "failed" ? "text-red-400" : "text-foreground-muted"}`}
      role={state === "failed" ? "alert" : undefined}
    >
      {text}
    </p>
  );
}
