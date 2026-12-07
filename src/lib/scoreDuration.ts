/**
 * The play time (seconds) a solo score is checked against (`validateGameScore`). Shared by
 * `PATCH /api/users/[id]/score` and the quest/event credit of `POST /api/matches`
 * (src/lib/progression/matchRewards.ts), so a score one accepts the other accepts too.
 *
 * The run's duration is the server's clock from its first token (renewals keep it).
 * - Resumable games (a saved run continued later with a new run) may report more, up to the
 *   longest a run may last.
 * - Version 1 tokens lost the run start on renewal, so long games trusted the larger of the
 *   two; kept for runs that started before the upgrade.
 * - Pikachu has no replay: a resumed run may claim only the play time its stored checkpoint
 *   vouches for plus this run's server clock (see src/lib/pikachuSave.ts).
 */

import User from '@/models/User';
import { isProgressiveGame, isResumableGame, runMaxAgeMs } from '@/config/gameRules';
import { PIKACHU_DURATION_SLACK_S, pikachuSecondsBeforeRun } from '@/lib/pikachuSave';
import type { SessionClaims } from '@/lib/gameSession';

const V1_LONG_GAMES = ['minesweeper', 'sudoku', 'line98', 'blockdrop', 'spaceinvaders', 'typecomet'];

export async function scoreCheckSeconds(opts: {
  game: string;
  claims: Pick<SessionClaims, 'version' | 'runId'> | null | undefined;
  /** Seconds since the run started, on the server clock. */
  serverElapsed: number;
  /** Play time the client reported (0 when unknown). */
  reportedDuration: number;
  /** The account the score is for (Pikachu's stored checkpoint). */
  userId: string | null;
}): Promise<number> {
  const { game, claims, serverElapsed } = opts;
  const reported = Number.isFinite(opts.reportedDuration) && opts.reportedDuration >= 0 ? opts.reportedDuration : 0;
  let seconds = serverElapsed;
  if (isResumableGame(game)) {
    seconds = Math.max(serverElapsed, Math.min(reported, runMaxAgeMs(game) / 1000));
  } else if (claims?.version === 1) {
    const long = isProgressiveGame(game) || V1_LONG_GAMES.includes(game);
    seconds = long ? Math.max(serverElapsed, reported) : serverElapsed || reported;
  }
  if (game === 'pikachu') {
    const prev = opts.userId
      ? await User.findById(opts.userId).select('pikachuSavedGame pikachuCarry').lean()
      : null;
    const vouched = pikachuSecondsBeforeRun(prev, claims?.runId) + serverElapsed + PIKACHU_DURATION_SLACK_S;
    seconds = Math.max(serverElapsed, Math.min(seconds, vouched));
  }
  return seconds;
}
