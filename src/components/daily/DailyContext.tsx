"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * Daily Challenge mode for a game rendered by /daily, also used by the Weekly Tournament
 * (/weekly): a ranked attempt there behaves the same way, only its token comes from
 * `startBody` (`{ weekly: true }`). Games read it through their session hook
 * (src/hooks/useGameSession.ts) and, for the few choices the day fixes (difficulty), directly.
 *
 * - `ranked`: the day's one attempt. The first run token comes from the server with the day's
 *   seed. Starting another run in the same page (restart) ends the ranked attempt: the token is
 *   dropped and the game goes on as practice on the same board, which can no longer be saved.
 * - `practice`: after finishing, the same board again; never talks to the session server.
 */
export interface DailyMode {
  kind: "ranked" | "practice";
  day: string;
  /** The day's fixed difficulty, for games that have one. */
  difficulty: string | null;
  /** Ranked only: the body that asks POST /api/games/session for the ranked token
   *  (default `{ daily: true }`). */
  startBody?: Record<string, unknown>;
  /** Practice only: the day's seed. */
  seed?: string;
  /** The ranked attempt could not start (already played, signed out…). */
  onStartError?: (message: string) => void;
  /** The player restarted mid-run: the ranked attempt is over. */
  onForfeit?: () => void;
}

const DailyContext = createContext<DailyMode | null>(null);

export function DailyProvider({ value, children }: { value: DailyMode; children: ReactNode }) {
  return <DailyContext.Provider value={value}>{children}</DailyContext.Provider>;
}

/** The Daily Challenge mode of the game being played, or null for a normal run. */
export function useDailyMode(): DailyMode | null {
  return useContext(DailyContext);
}
