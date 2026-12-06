// Games whose online rooms can be watched live (/watch). Keep in sync with the socket-server
// modules flagged `spectatable: true` (socket-server/games/*.ts): their room broadcasts carry no
// hidden information.

export const SPECTATE_GAMES = ["caro", "chess", "wordchain"] as const;
export type SpectateGame = (typeof SPECTATE_GAMES)[number];

export const isSpectateGame = (game: string): game is SpectateGame =>
  (SPECTATE_GAMES as readonly string[]).includes(game);
