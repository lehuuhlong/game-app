/**
 * Shared Socket.io type definitions.
 *
 * These types are used on both the client and the server to ensure
 * type-safe event emission and handling.
 */

// ── Common ────────────────────────────────────────────────────────

export interface Player {
  id: string;
  username: string;
  userId?: string;
  socketId: string;
}

export interface Room {
  id: string;
  gameType: GameType;
  players: Player[];
  status: "waiting" | "playing" | "finished";
  createdAt: Date;
  /** Word Chain only — selected language for the room */
  language?: WordChainLanguage;
  /** Keystroke Comet duel only — word list chosen by the host */
  words?: TypeCometWords;
}

export type GameType = "2048" | "caro" | "wordchain" | "battleship" | "monopoly" | "chess" | "billiards" | "typecomet";

/** What a friend is doing (socket-server/core/presence.ts). */
export interface FriendPresence {
  online: boolean;
  /** The room the account sits in, if any (a waiting room can be joined, a spectatable match watched). */
  room: {
    id: string;
    gameType: GameType;
    status: "waiting" | "playing" | "finished";
    spectatable: boolean;
    players: number;
    maxPlayers: number;
  } | null;
}

/** A friend's invitation into their waiting room. */
export interface RoomInvite {
  inviteId: string;
  from: { userId: string; username: string };
  roomId: string;
  gameType: GameType;
  /** Server clock (ms): the invitation lapses after this. */
  expiresAt: number;
}

export type WordChainLanguage = "en" | "vi";

// ── Keystroke Comet duel ──────────────────────────────────────────

export type TypeCometLanguage = "en" | "ja" | "zh";

/** Word list a duel room plays (picked by the host when creating the room). */
export interface TypeCometWords {
  lang: TypeCometLanguage;
  level: string;
}

/** station: a station fell · time: the clock ran out · disconnect: left / dropped · forfeit: tab hidden too long */
export type TypeCometEndReason = "station" | "time" | "disconnect" | "forfeit";

/** One player's live standing in a duel (reported by their client, sanity-checked by the server). */
export interface TypeCometProgress {
  username: string;
  userId?: string;
  score: number;
  shields: number;
  wave: number;
  defeated: boolean;
}

export interface TypeCometMatchInfo {
  roomId: string;
  /** Increments on every rematch in the room (keeps match records distinct). */
  round: number;
  /** Shared RNG seed: both players get the same opening comets. */
  seed: number;
  words: TypeCometWords;
  /** Epoch ms (server clock): comets start falling / the match ends. */
  startAt: number;
  endsAt: number;
  /** Server clock when this was sent (clients derive their offset from it). */
  serverNow: number;
  players: TypeCometProgress[];
}

export interface TypeCometGameOver {
  roomId: string;
  round: number;
  /** Winner's username, or null on a draw. */
  winner: string | null;
  reason: TypeCometEndReason;
  players: TypeCometProgress[];
  /** Seconds from the start signal to the end. */
  duration: number;
  /** Server time of the result + HMAC over it (POST /api/matches verifies it before counting the duel). */
  issuedAt: number;
  signature: string;
}

/**
 * A finished online match as decided and signed by the socket server
 * (socket-server/core/matchSignature.ts). Clients post it unchanged to /api/matches,
 * which only counts a multiplayer match whose signature verifies.
 */
export interface SignedMatchResult {
  gameType: string;
  roomId: string;
  /** Match number in this room (increments on every rematch). */
  round: number;
  /** Winner's username, or null on a draw. */
  winner: string | null;
  reason: string;
  issuedAt: number;
  players: { username: string; userId?: string; score: number }[];
  /** Seconds from the match start to the result (not signed). */
  duration: number;
  signature: string;
}

/** Rematch ready-check: usernames that asked for another round. */
export interface TypeCometRematchStatus {
  votes: string[];
}

// ── Caro-specific ────────────────────────────────────────────────

export interface CaroMove {
  roomId: string;
  x: number;
  y: number;
  player: "X" | "O";
}

export interface CaroGameState {
  board: (string | null)[][];
  currentTurn: "X" | "O";
  winner: "X" | "O" | "draw" | null;
  moveHistory: CaroMove[];
}

// ── Word Chain types ─────────────────────────────────────────────

export interface WordChainEntry {
  word: string;
  playerId: string;
  username: string;
  /** The connecting segment (last letter for EN, last syllable for VI) */
  connector: string;
}

export interface WordChainGameState {
  language: WordChainLanguage;
  /** Ordered list of submitted words */
  chain: WordChainEntry[];
  /** Array of used words (lowercased) for duplicate checking */
  usedWords: string[];
  /** Player ID whose turn it is */
  currentTurnPlayerId: string;
  /** Unix timestamp when the current turn started */
  turnStartedAt: number;
  /** Turn duration in seconds */
  turnDuration: number;
  /** Winner player ID (null while playing) */
  winner: string | null;
  /** Reason the game ended */
  endReason: "timeout" | "invalid" | "disconnect" | "forfeit" | null;
}

// ── Battleship types ─────────────────────────────────────────────

export type BattleshipPhase = "placement" | "battle" | "finished";
export type ShipType = "carrier" | "battleship" | "cruiser" | "submarine" | "destroyer";

export interface ShipPlacement {
  type: ShipType;
  x: number;
  y: number;
  vertical: boolean;
  hits: number;
  length: number;
}

export interface BattleshipPlayerState {
  playerId: string;
  ready: boolean;
  ships: ShipPlacement[];
  shots: { x: number; y: number; result: "hit" | "miss" | "sunk" }[];
}

export interface BattleshipGameState {
  phase: BattleshipPhase;
  players: Record<string, BattleshipPlayerState>;
  currentTurnPlayerId: string | null;
  winner: string | null;
}

// ── Monopoly types ───────────────────────────────────────────────

export type MonopolySpaceType =
  | "go"
  | "property"
  | "beach"
  | "jail"
  | "chance"
  | "world_cup"
  | "world_tour"
  | "tax";

export type MonopolyColorGroup =
  | "brown"
  | "light_blue"
  | "pink"
  | "orange"
  | "red"
  | "yellow"
  | "green"
  | "dark_blue"
  | "beach"
  | null;

export interface MonopolyBoardSpace {
  index: number;
  name: string;
  type: MonopolySpaceType;
  colorGroup: MonopolyColorGroup;
  price: number | null;
  baseRent: number | null;
  /** Rent with houses: [1house, 2houses, 3houses, 4houses, hotel] */
  rentScale?: number[];
}

export type MonopolyTokenColor = "red" | "blue" | "green" | "yellow";

export interface MonopolyPlayerState {
  playerId: string;
  username: string;
  tokenColor: MonopolyTokenColor;
  position: number;          // 0-31
  balance: number;           // starts $2500
  ownedProperties: number[]; // space indices
  houseLevels: Record<number, number>; // spaceIndex → level (0-4)
  visitCounts: Record<number, number>; // spaceIndex → number of times landed on own property
  inJail: boolean;
  jailTurns: number;         // turns spent in jail
  isActive: boolean;         // false if disconnected/bankrupt
  doublesCount: number;      // consecutive doubles this turn
  celebratedMonopolies?: string[]; // color groups already celebrated
}

export interface MonopolyEventLog {
  message: string;
  timestamp: number;
}

export interface MonopolyPendingDebt {
  amount: number;
  creditorId: string | null;
  creditorName: string;
  spaceName: string;
  type: "rent" | "tax" | "fine" | "bail";
}

export interface MonopolyChanceTarget {
  type: "demolish" | "downgrade" | "blackout" | "shield";
  title: string;
  description: string;
}

export interface MonopolyChanceEvent {
  title: string;
  description: string;
  /** A Glyph name (src/components/notebook/Glyph.tsx), e.g. "bomb" or "coins". */
  icon: string;
  timestamp: number;
}

export interface MonopolyGameState {
  players: MonopolyPlayerState[];
  currentTurnPlayerId: string;
  turnPhase: "roll" | "action" | "debt" | "world_tour" | "world_cup" | "chance_target" | "end";
  lastDice: [number, number] | null;
  rollCount?: number;
  eventLog: MonopolyEventLog[];
  winner: string | null;
  pendingDebt?: MonopolyPendingDebt | null;
  worldCupSpaceIndex?: number | null;
  blackoutSpaces?: number[];
  blackoutRemainingLaps?: Record<number, number>;
  shieldedSpaces?: number[];
  pendingChanceTarget?: MonopolyChanceTarget | null;
  lastChanceEvent?: MonopolyChanceEvent | null;
  /** Epoch ms (server clock) when the current turn expires. */
  turnDeadline?: number;
}

// ── Chess types ──────────────────────────────────────────────────

export type ChessColor = "w" | "b";

export interface ChessMove {
  roomId: string;
  from: string;
  to: string;
  promotion?: string;
}

export interface ChessMoveRecord {
  from: string;
  to: string;
  san: string;
  color: ChessColor;
  captured?: string;
  promotion?: string;
  fen: string;
}

export interface ChessPlayerInfo {
  id: string;
  username: string;
  color: ChessColor;
}

export interface ChessGameState {
  fen: string;
  currentTurn: ChessColor;
  whitePlayer: ChessPlayerInfo;
  blackPlayer: ChessPlayerInfo;
  whiteTime: number; // in seconds (starts at 900 = 15m)
  blackTime: number; // in seconds (starts at 900 = 15m)
  lastMoveTimestamp: number; // unix timestamp ms
  moveHistory: ChessMoveRecord[];
  isCheck: boolean;
  isCheckmate: boolean;
  isDraw: boolean;
  isStalemate: boolean;
  isThreefoldRepetition: boolean;
  isInsufficientMaterial: boolean;
  winner: ChessColor | "draw" | null;
  endReason:
    | "checkmate"
    | "stalemate"
    | "draw"
    | "threefold"
    | "insufficient"
    | "resignation"
    | "timeout"
    | "disconnect"
    | null;
}

// ── Billiards-specific ──────────────────────────────────────────

export interface BilliardsAimData {
  roomId: string;
  cueAngle: number;
  aimDir: { x: number; y: number };
  power: number;
}

export interface BilliardsShotData {
  roomId: string;
  cueAngle: number;
  aimDir: { x: number; y: number };
  power: number;
  cueBallPos?: { x: number; y: number };
  initialBalls?: Array<{ id: number; x: number; y: number }>;
}

export interface BilliardsPhysicsSyncData {
  roomId: string;
  balls: Array<{
    id: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
  }>;
  sunkBall?: {
    id: number;
    pocketX: number;
    pocketY: number;
  };
}

export interface BilliardsSettledData {
  roomId: string;
  balls: Array<{
    id: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    isPotted: boolean;
  }>;
  currentPlayer: 1 | 2;
  assignedTypes: {
    1: "solid" | "stripe" | null;
    2: "solid" | "stripe" | null;
  };
  pottedHistory: {
    1: number[];
    2: number[];
  };
  winner: 1 | 2 | null;
  ballInHand: boolean;
  fouled: boolean;
  statusMessage: string;
}

export interface BilliardsBallInHandData {
  roomId: string;
  x: number;
  y: number;
}

export interface BilliardsConfirmBallInHandData {
  roomId: string;
  x: number;
  y: number;
}


// ── Socket Event Maps ────────────────────────────────────────────

/** Events the client can emit to the server */
export interface ClientToServerEvents {
  // Shared
  join_room: (data: {
    roomId: string;
    gameType: GameType;
    username: string;
    userId?: string;
    action?: "create" | "join";
    language?: WordChainLanguage;
    /** Keystroke Comet duel: word list for a new room (ignored when joining) */
    words?: TypeCometWords;
  }) => void;
  leave_room: (data: { roomId: string }) => void;
  restart_game: (data: { roomId: string }) => void;
  /** Watch a room without a seat (spectatable games only, socket-server/core/spectators.ts). */
  spectate_room: (data: { roomId: string; gameType: GameType }) => void;
  stop_spectating: (data: Record<string, never>) => void;
  /** Friends (socket-server/core/presence.ts): watch the signed friend list from GET /api/friends. */
  presence_watch: (data: { token: string }) => void;
  /** Invite a friend into the waiting room you sit in. */
  room_invite: (data: { toUserId: string; roomId: string }) => void;
  room_invite_decline: (data: { inviteId: string }) => void;
  /** Friends: a chat message to this friend was saved (POST /api/chat/<userId>); wakes their tabs. */
  chat_ping: (data: { toUserId: string }) => void;

  // Caro
  make_move: (data: CaroMove | ChessMove | any) => void;
  timeout_turn: (data: { roomId: string; losingPlayer: "X" | "O" }) => void;

  // Word Chain
  wc_submit_word: (data: { roomId: string; word: string }) => void;
  wc_timeout: (data: { roomId: string }) => void;

  // Battleship
  bs_ready: (data: { roomId: string; ships: ShipPlacement[] }) => void;
  bs_fire: (data: { roomId: string; x: number; y: number }) => void;
  bs_rematch: (data: { roomId: string }) => void;

  // Monopoly
  mp_roll_dice: (data: { roomId: string }) => void;
  mp_buy_property: (data: { roomId: string }) => void;
  mp_end_turn: (data: { roomId: string }) => void;
  mp_start_game: (data: { roomId: string }) => void;
  mp_upgrade_property: (data: { roomId: string; targetLevel: number }) => void;
  mp_sell_property: (data: { roomId: string; spaceIndex: number }) => void;
  mp_pay_debt: (data: { roomId: string }) => void;
  mp_declare_bankruptcy: (data: { roomId: string }) => void;
  mp_world_tour_travel: (data: { roomId: string; targetSpaceIndex: number }) => void;
  mp_host_world_cup: (data: { roomId: string; spaceIndex: number }) => void;
  mp_chance_select_target: (data: { roomId: string; targetSpaceIndex: number }) => void;

  // Chess
  chess_move: (data: ChessMove) => void;
  chess_resign: (data: { roomId: string }) => void;
  chess_timeout: (data: { roomId: string; losingColor: ChessColor }) => void;

  // Billiards
  billiards_aim: (data: BilliardsAimData) => void;
  billiards_shoot: (data: BilliardsShotData) => void;
  billiards_settled: (data: BilliardsSettledData) => void;
  billiards_ball_in_hand_move: (data: BilliardsBallInHandData) => void;
  billiards_ball_in_hand_confirm: (data: BilliardsConfirmBallInHandData) => void;
  /** The shooter's opponent reports the winner (or null) its own rules evaluation found for the final shot. */
  billiards_settled_ack: (data: { roomId: string; winner: 1 | 2 | null }) => void;
  billiards_restart: (data: { roomId: string }) => void;
  billiards_sync_physics: (data: BilliardsPhysicsSyncData) => void;
  match_saved: (data: { roomId: string; users: any[]; round?: number }) => void;

  // Keystroke Comet duel
  tc_progress: (data: { roomId: string; score: number; shields: number; wave: number }) => void;
  tc_attack: (data: { roomId: string }) => void;
  tc_defeated: (data: { roomId: string; reason?: "hidden" }) => void;
  tc_rematch: (data: { roomId: string }) => void;
}

/** Events the server can emit to clients */
export interface ServerToClientEvents {
  // Shared
  room_joined: (data: { room: Room; playerId: string }) => void;
  player_joined: (data: { player: Player; room: Room }) => void;
  player_left: (data: { playerId: string; room: Room }) => void;
  room_expired: (data: { roomId: string; message: string }) => void;
  /** A seated player dropped mid-match; their seat is held for graceMs. */
  player_disconnected: (data: { roomId: string; playerId: string; graceMs: number }) => void;
  /** The held seat was reclaimed within the grace window. */
  player_reconnected: (data: { roomId: string; playerId: string }) => void;
  /** Rematch votes so far (usernames); the match restarts when every seated player has voted. */
  /**
   * Sent to each seated player: `votes` = every voter's name, `youVoted` = this seat voted,
   * `others` = the names of the other seats that voted.
   */
  rematch_status: (data: { roomId: string; votes: string[]; youVoted: boolean; others: string[] }) => void;
  match_saved: (data: { users: any[]; round?: number }) => void;
  /** Spectators: the room being watched (no socket ids) and how many are watching. */
  spectate_joined: (data: { room: Omit<Room, "players"> & { players: Omit<Player, "socketId">[] }; spectators: number }) => void;
  spectate_error: (data: { message: string }) => void;
  spectators_count: (data: { roomId: string; count: number }) => void;
  /** The watched room closed (every player left). */
  spectate_ended: (data: { roomId: string; reason: "closed" }) => void;
  /** Friends: presence of every friend (and of the watcher, `self`) on presence_watch. */
  presence_snapshot: (data: { self: FriendPresence; friends: Record<string, FriendPresence> }) => void;
  /** One watched account changed (the watcher's own account included). */
  presence_update: (data: { userId: string; presence: FriendPresence }) => void;
  /** The friend list token was refused; `expired` asks the client to fetch a new one. */
  presence_error: (data: { message: string; expired?: boolean }) => void;
  room_invite_received: (data: RoomInvite) => void;
  room_invite_result: (data: { toUserId: string; ok: boolean; message?: string }) => void;
  room_invite_declined: (data: { username: string; roomId: string }) => void;
  /** Friends: new chat messages with `peerId` (from them, or sent from another tab of yours). */
  chat_pinged: (data: { peerId: string; fromSelf: boolean }) => void;
  error: (data: { message: string }) => void;
  online_players_count: (count: number) => void;

  // Caro
  game_started: (data: { room: Room; gameState: CaroGameState }) => void;
  move_made: (data: { move: CaroMove; gameState: CaroGameState }) => void;
  game_over: (data: { winner: string | null; gameState?: CaroGameState; reason?: string; result?: SignedMatchResult }) => void;

  // Word Chain
  wc_game_started: (data: { room: Room; gameState: WordChainGameState; turnRemainingMs?: number }) => void;
  wc_word_accepted: (data: { entry: WordChainEntry; gameState: WordChainGameState }) => void;
  wc_word_rejected: (data: { word: string; reason: string }) => void;
  wc_turn_changed: (data: { currentTurnPlayerId: string; turnStartedAt: number }) => void;
  wc_game_over: (data: {
    winnerId: string;
    winnerName: string;
    loserId: string;
    loserName: string;
    reason: "timeout" | "invalid" | "disconnect" | "forfeit";
    gameState: WordChainGameState;
    result?: SignedMatchResult;
  }) => void;

  // Battleship
  bs_game_state: (data: { 
    room: Room; 
    phase: BattleshipPhase;
    currentTurnPlayerId: string | null;
    myState: BattleshipPlayerState;
    enemyShots: { x: number; y: number; result: "hit" | "miss" | "sunk" }[];
    winner: string | null;
    /** Epoch ms (server clock) when the placement / shot deadline expires. */
    turnDeadline?: number;
  }) => void;
  bs_fire_result: (data: {
    x: number;
    y: number;
    result: "hit" | "miss" | "sunk";
    shipType?: ShipType;
    nextTurnPlayerId: string;
    firedBy: string;
    /** Epoch ms (server clock) when the next shot's deadline expires. */
    turnDeadline?: number;
  }) => void;
  bs_game_over: (data: { winnerId: string; winnerName: string; enemyShips?: ShipPlacement[]; reason?: string; result?: SignedMatchResult }) => void;

  // Monopoly
  mp_game_started: (data: { room: Room; gameState: MonopolyGameState }) => void;
  mp_game_update: (data: { gameState: MonopolyGameState }) => void;
  mp_dice_rolled: (data: { playerId: string; username: string; dice: [number, number]; diceTotal: number; isDoubles: boolean }) => void;
  mp_monopoly_completed: (data: { playerId: string; username: string; tokenColor: MonopolyTokenColor; colorGroup: string; propertyNames: string[] }) => void;
  mp_offer_buy: (data: { spaceIndex: number; spaceName: string; price: number }) => void;
  mp_offer_upgrade: (data: { spaceIndex: number; spaceName: string; currentLevel: number; upgradeCost: number; maxLevel: number; costs: number[] }) => void;
  mp_game_over: (data: { winnerId: string; winnerName: string; gameState: MonopolyGameState; reason?: string; result?: SignedMatchResult }) => void;

  // Chess
  chess_game_started: (data: { room: Room; gameState: ChessGameState; whitePlayerId: string; blackPlayerId: string }) => void;
  chess_game_update: (data: { gameState: ChessGameState; lastMove?: ChessMoveRecord }) => void;
  chess_game_over: (data: { winner: ChessColor | "draw" | null; reason: string; gameState: ChessGameState; result?: SignedMatchResult }) => void;

  // Billiards
  billiards_game_started: (data: { room: Room; player1Id: string; player2Id: string }) => void;
  billiards_remote_aim: (data: BilliardsAimData) => void;
  billiards_remote_shoot: (data: BilliardsShotData) => void;
  billiards_remote_settled: (data: BilliardsSettledData) => void;
  billiards_remote_ball_in_hand_move: (data: BilliardsBallInHandData) => void;
  billiards_remote_ball_in_hand_confirm: (data: BilliardsConfirmBallInHandData) => void;
  billiards_game_restarted: () => void;
  /** The two clients did not agree on the rack's winner (or one never answered): the room is finished with no signed result. */
  billiards_unconfirmed: (data: { roomId: string }) => void;
  billiards_game_over: (data: { winner: 1 | 2; reason: string; result?: SignedMatchResult }) => void;
  /** The server signed the winner reported by the final shot (billiards physics runs on the clients). */
  billiards_match_result: (data: { result: SignedMatchResult }) => void;
  billiards_remote_sync_physics: (data: BilliardsPhysicsSyncData) => void;

  // Keystroke Comet duel
  tc_game_started: (data: TypeCometMatchInfo) => void;
  tc_progress: (data: TypeCometProgress) => void;
  tc_incoming: (data: { from: string; count: number }) => void;
  tc_game_over: (data: TypeCometGameOver) => void;
  tc_rematch_status: (data: TypeCometRematchStatus) => void;
}

/** Internal server-to-server events (for scaling with Redis adapter later) */
export interface InterServerEvents {
  ping: () => void;
}

/** Per-socket custom data */
export interface SocketData {
  username: string;
  userId?: string;
  currentRoom: string | null;
  /** The signed-in account from the handshake token, or null for a guest (core/socketAuth.ts). */
  account?: { userId: string; username: string } | null;
  /** Who owns this socket's seat: `u:<userId>` or `g:<clientId>`. Never sent to clients. */
  identity?: string;
  /** The room this socket is watching as a spectator (not a seat). */
  spectating?: string | null;
  /** Opened as the tab's friends/presence connection (handshake `purpose: "presence"`). */
  presenceSocket?: boolean;
  /** Friend ids from the verified friend list token, once presence_watch succeeded. */
  presenceFriends?: string[] | null;
}

