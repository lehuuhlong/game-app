/**
 * Shared helpers for practice games against the built-in bot (Caro, Chess).
 *
 * Bot games are recorded in the Match collection so they show up in the
 * player's match history, but the server never counts them towards the
 * win/total stats that power the leaderboards.
 */

export type BotLevel = "easy" | "medium" | "hard";

export const BOT_LEVELS: { id: BotLevel; label: string; hint: string }[] = [
  { id: "easy", label: "Easy", hint: "Makes mistakes, good for learning" },
  { id: "medium", label: "Medium", hint: "Solid play, misses deep tactics" },
  { id: "hard", label: "Hard", hint: "Looks ahead several moves" },
];

/** Games that offer a bot opponent. Mirrored in src/app/api/matches/route.ts. */
export const BOT_GAMES = ["caro", "chess"] as const;
export type BotGame = (typeof BOT_GAMES)[number];

export function isBotLevel(value: unknown): value is BotLevel {
  return value === "easy" || value === "medium" || value === "hard";
}

/** Display name stored for the bot player, e.g. "Hard Bot". */
export function botDisplayName(level: BotLevel): string {
  const meta = BOT_LEVELS.find((l) => l.id === level);
  return `${meta ? meta.label : "Practice"} Bot`;
}

export interface BotMatchPayload {
  gameType: BotGame;
  botLevel: BotLevel;
  user: { id?: string; username: string };
  /** Result from the human player's point of view. */
  result: "win" | "loss" | "draw";
  /** Which side the human played ("X"/"O" for Caro, "w"/"b" for Chess). */
  playerSide: string;
  moves: number;
  durationSeconds: number;
  reason: string;
}

/** A unique id per bot game, used by the server's duplicate-submission guard. */
export function createBotGameId(): string {
  return `bot-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * POST a finished bot game to /api/matches. The server marks the bot player,
 * fixes its name from `botLevel` and skips all leaderboard stat updates.
 */
export async function recordBotMatch(
  gameId: string,
  payload: BotMatchPayload
): Promise<boolean> {
  const botResult =
    payload.result === "draw" ? "draw" : payload.result === "win" ? "loss" : "win";
  try {
    const res = await fetch("/api/matches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        gameType: payload.gameType,
        duration: payload.durationSeconds,
        players: [
          {
            userId: payload.user.id,
            username: payload.user.username,
            result: payload.result,
            score: payload.result === "win" ? 1 : 0,
          },
          {
            username: botDisplayName(payload.botLevel),
            isBot: true,
            result: botResult,
            score: botResult === "win" ? 1 : 0,
          },
        ],
        gameData: {
          roomId: gameId,
          mode: "bot",
          botLevel: payload.botLevel,
          playerSide: payload.playerSide,
          moves: payload.moves,
          reason: payload.reason,
        },
      }),
    });
    return res.ok;
  } catch (err) {
    console.error(`Failed to record ${payload.gameType} bot match:`, err);
    return false;
  }
}
