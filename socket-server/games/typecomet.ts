// Keystroke Comet duel — 1v1 survival typing race.
//
// Both players get the same seed (same opening comets) and defend their own station. Combos send
// heavy "attack" comets to the opponent. The server owns the clock and decides the result:
//   - a station destroyed (tc_defeated, or a progress report with 0 shields) loses at once;
//   - when the 3-minute clock runs out, the higher score wins (equal scores = draw);
//   - leaving or disconnecting mid-match forfeits.
// Clients simulate their own field and report progress; the server sanity-checks every report
// (monotonic, rate-capped) and rate-limits attacks, so a tampered client can't inflate either.

import { guardTimer } from "../core/guardHandlers";
import type {
  Room,
  TypeCometEndReason,
  TypeCometLanguage,
  TypeCometMatchInfo,
  TypeCometProgress,
  TypeCometWords,
} from "../types";
import type { GameIO, GameSocket } from "../core/types";
import { rooms, clearRoomStartTimer } from "../core/rooms";
import { signDuelResult } from "../core/matchSignature";
import { clearRematchVotes } from "../core/rematch";
import type { GameEventContext, GameModule } from "./types";

const COUNTDOWN_MS = 3_500;
const MATCH_MS = 3 * 60 * 1000;
/** Late progress reports still count this long after the clock (network jitter). */
const END_GRACE_MS = 1_500;
const MAX_SHIELDS = 3;
const MAX_WAVE = 99;
/**
 * Score ceiling by match time (s → points), interpolated. Duels play at most x1.5 (top word level,
 * Learn assist). Sampled 150–300 WPM top-level solo runs at x1.95 reach ~2.9k by 8 s, ~28k by 60 s
 * and ~67k by 120 s (src/lib/gameSecurity.ts); scaled to x1.5 that is ~2.2k / 21.5k / 51.5k. The
 * caps sit ~1.6x above that, plus the attack comets a duel adds.
 */
const SCORE_CAP: Array<[number, number]> = [
  [0, 1_500],
  [8, 4_000],
  [14, 8_000],
  [60, 35_000],
  [120, 80_000],
  [190, 140_000],
];

function scoreCap(elapsedSeconds: number): number {
  for (let i = 1; i < SCORE_CAP.length; i++) {
    const [t0, c0] = SCORE_CAP[i - 1];
    const [t1, c1] = SCORE_CAP[i];
    if (elapsedSeconds <= t1) return c0 + ((c1 - c0) * Math.max(0, elapsedSeconds - t0)) / (t1 - t0);
  }
  return SCORE_CAP[SCORE_CAP.length - 1][1];
}
const ATTACK_MIN_GAP_MS = 1_500;
const MAX_ATTACKS_PER_MATCH = 60;

/** Word levels per language (mirrors src/games/typecomet/words/index.ts). */
const LEVELS: Record<TypeCometLanguage, string[]> = {
  en: ["a1", "a2", "b1", "b2", "c1", "c2"],
  ja: ["n5", "n4", "n3", "n2", "n1"],
  zh: ["hsk1", "hsk2", "hsk3", "hsk4", "hsk5", "hsk6"],
};
const DEFAULT_WORDS: TypeCometWords = { lang: "en", level: "a1" };

interface PlayerRecord extends TypeCometProgress {
  attacks: number;
  lastAttackAt: number;
}

interface DuelState {
  round: number;
  seed: number;
  words: TypeCometWords;
  startAt: number;
  endsAt: number;
  status: "playing" | "finished";
  players: Map<string, PlayerRecord>; // by username
}

const tcStates = new Map<string, DuelState>();
const tcTimers = new Map<string, ReturnType<typeof setTimeout>>();
const tcRounds = new Map<string, number>();
/** Rematch ready-check: usernames that asked for another round, per room. */
const tcRematchVotes = new Map<string, Set<string>>();
let broadcastLobbies: (() => void) | null = null;

// ── Helpers ───────────────────────────────────────────────────────

export function sanitizeWords(words: unknown): TypeCometWords {
  const w = words as Partial<TypeCometWords> | null | undefined;
  const lang = w?.lang;
  if (lang !== "en" && lang !== "ja" && lang !== "zh") return DEFAULT_WORDS;
  const level = typeof w?.level === "string" && LEVELS[lang].includes(w.level) ? w.level : LEVELS[lang][0];
  return { lang, level };
}

const publicProgress = (p: PlayerRecord): TypeCometProgress => ({
  username: p.username,
  userId: p.userId,
  score: p.score,
  shields: p.shields,
  wave: p.wave,
  defeated: p.defeated,
});

function matchInfo(roomId: string, state: DuelState): TypeCometMatchInfo {
  return {
    roomId,
    round: state.round,
    seed: state.seed,
    words: state.words,
    startAt: state.startAt,
    endsAt: state.endsAt,
    serverNow: Date.now(),
    players: [...state.players.values()].map(publicProgress),
  };
}

function clearTcTimer(roomId: string) {
  const t = tcTimers.get(roomId);
  if (t) clearTimeout(t);
  tcTimers.delete(roomId);
}

/** The player behind this socket in a running duel (identity comes from the socket, never the payload). */
function actor(socket: GameSocket, roomId: unknown) {
  if (typeof roomId !== "string") return null;
  const room = rooms.get(roomId);
  const state = tcStates.get(roomId);
  if (!room || room.gameType !== "typecomet" || !state || state.status !== "playing") return null;
  const player = room.players.find((p) => p.socketId === socket.id);
  const record = player ? state.players.get(player.username) : undefined;
  if (!player || !record) return null;
  return { room, state, record };
}

function finish(room: Room, io: GameIO, winner: string | null, reason: TypeCometEndReason) {
  const state = tcStates.get(room.id);
  if (!state || state.status === "finished") return;
  state.status = "finished";
  clearTcTimer(room.id);
  room.status = "finished";
  const end = Math.min(Date.now(), state.endsAt);
  const players = [...state.players.values()].map(publicProgress);
  const issuedAt = Date.now();
  const signature = signDuelResult({ roomId: room.id, round: state.round, winner, reason, issuedAt, players });
  tcRematchVotes.delete(room.id);
  io.to(room.id).emit("tc_game_over", {
    roomId: room.id,
    round: state.round,
    winner,
    reason,
    players,
    duration: Math.max(0, Math.round((end - state.startAt) / 1000)),
    issuedAt,
    signature,
  });
  broadcastLobbies?.();
  console.log(`☄️ Keystroke Comet duel [${room.id}] over: ${winner ?? "draw"} (${reason})`);
}

function finishByTime(roomId: string, io: GameIO) {
  const room = rooms.get(roomId);
  const state = tcStates.get(roomId);
  if (!room || !state || state.status !== "playing") return;
  const [a, b] = [...state.players.values()];
  const winner = !a || !b || a.score === b.score ? null : a.score > b.score ? a.username : b.username;
  finish(room, io, winner, "time");
}

function opponentOf(room: Room, state: DuelState, username: string): PlayerRecord | undefined {
  const other = room.players.find((p) => p.username !== username);
  return other ? state.players.get(other.username) : undefined;
}

// ── Events ────────────────────────────────────────────────────────

function registerTypeCometEvents(socket: GameSocket, io: GameIO, ctx: GameEventContext) {
  broadcastLobbies = ctx.broadcastLobbies;

  // Payloads are untrusted: a missing or non-object payload must never throw (it would crash the process)
  socket.on("tc_progress", (data) => {
    if (!data || typeof data !== "object") return;
    const { roomId, score, shields, wave } = data;
    const a = actor(socket, roomId);
    if (!a) return;
    const { room, state, record } = a;
    const now = Date.now();
    if (now < state.startAt || now > state.endsAt + END_GRACE_MS) return;
    const ints = [score, shields, wave].every((v) => Number.isInteger(v));
    const elapsed = (now - state.startAt) / 1000;
    const valid =
      ints &&
      score >= record.score &&
      score <= scoreCap(elapsed) &&
      shields >= 0 &&
      shields <= record.shields &&
      wave >= record.wave &&
      wave <= MAX_WAVE;
    if (!valid) {
      console.log(`⚠️ Keystroke Comet [${room.id}]: rejected progress from ${record.username}`);
      return;
    }
    record.score = score;
    record.shields = shields;
    record.wave = wave;
    const other = room.players.find((p) => p.username !== record.username);
    if (other) io.to(other.socketId).emit("tc_progress", publicProgress(record));
    if (shields === 0) {
      record.defeated = true;
      finish(room, io, opponentOf(room, state, record.username)?.username ?? null, "station");
    }
  });

  socket.on("tc_attack", (data) => {
    if (!data || typeof data !== "object") return;
    const a = actor(socket, data.roomId);
    if (!a) return;
    const { room, state, record } = a;
    const now = Date.now();
    if (now < state.startAt || now > state.endsAt) return;
    if (now - record.lastAttackAt < ATTACK_MIN_GAP_MS || record.attacks >= MAX_ATTACKS_PER_MATCH) return;
    record.lastAttackAt = now;
    record.attacks += 1;
    const other = room.players.find((p) => p.username !== record.username);
    if (other) io.to(other.socketId).emit("tc_incoming", { from: record.username, count: 1 });
  });

  // Rematch needs both players: each vote is shown to the room, the second one starts the round
  socket.on("tc_rematch", (data) => {
    if (!data || typeof data !== "object" || typeof data.roomId !== "string") return;
    const room = rooms.get(data.roomId);
    const state = tcStates.get(data.roomId);
    if (!room || room.gameType !== "typecomet" || (state && state.status === "playing")) return;
    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player || room.players.length < 2) return;
    const votes = tcRematchVotes.get(room.id) ?? new Set<string>();
    votes.add(player.username);
    tcRematchVotes.set(room.id, votes);
    const everyone = room.players.every((p) => votes.has(p.username));
    if (!everyone) {
      io.to(room.id).emit("tc_rematch_status", { votes: [...votes] });
      return;
    }
    tcRematchVotes.delete(room.id);
    room.status = "playing";
    clearRematchVotes(room.id);
    clearRoomStartTimer(room.id);
    typeCometModule.start(room, io);
    broadcastLobbies?.();
  });

  socket.on("tc_defeated", (data) => {
    if (!data || typeof data !== "object") return;
    const a = actor(socket, data.roomId);
    if (!a) return;
    const { room, state, record } = a;
    if (Date.now() < state.startAt) return;
    record.defeated = true;
    record.shields = 0;
    const reason: TypeCometEndReason = data.reason === "hidden" ? "forfeit" : "station";
    finish(room, io, opponentOf(room, state, record.username)?.username ?? null, reason);
  });
}

// ── Module ────────────────────────────────────────────────────────

export const typeCometModule: GameModule = {
  title: "Keystroke Comet Duel",
  maxPlayers: 2,
  autoStart: true,
  configureRoom(room, { words }) {
    room.words = sanitizeWords(words);
  },
  restart(room) {
    // Duels rematch through the tc_rematch ready-check only. The core already flagged the room as
    // playing: put the real status back so a stray restart_game changes nothing.
    room.status = tcStates.get(room.id)?.status === "playing" ? "playing" : "finished";
  },
  start(room, io) {
    clearTcTimer(room.id);
    const round = (tcRounds.get(room.id) ?? 0) + 1;
    tcRounds.set(room.id, round);
    const startAt = Date.now() + COUNTDOWN_MS;
    const state: DuelState = {
      round,
      seed: Math.floor(Math.random() * 2 ** 31),
      words: room.words ?? DEFAULT_WORDS,
      startAt,
      endsAt: startAt + MATCH_MS,
      status: "playing",
      players: new Map(
        room.players.map((p) => [
          p.username,
          {
            username: p.username,
            userId: p.userId,
            score: 0,
            shields: MAX_SHIELDS,
            wave: 1,
            defeated: false,
            attacks: 0,
            lastAttackAt: 0,
          },
        ]),
      ),
    };
    tcStates.set(room.id, state);
    tcTimers.set(
      room.id,
      setTimeout(guardTimer("typecomet round clock", () => finishByTime(room.id, io), room.id), state.endsAt - Date.now() + END_GRACE_MS),
    );
    io.to(room.id).emit("tc_game_started", matchInfo(room.id, state));
    console.log(`☄️ Keystroke Comet duel [${room.id}] round ${round} (${state.words.lang}/${state.words.level})`);
  },
  resync(room, socket) {
    const state = tcStates.get(room.id);
    if (state && state.status === "playing") socket.emit("tc_game_started", matchInfo(room.id, state));
  },
  onPlayerLeave(room, socket, io) {
    tcRematchVotes.delete(room.id);
    const state = tcStates.get(room.id);
    if (!state || state.status !== "playing") return;
    const leaver = room.players.find((p) => p.socketId === socket.id);
    const stayer = room.players.find((p) => p.socketId !== socket.id);
    if (!leaver || !stayer) return;
    const record = state.players.get(leaver.username);
    if (record) record.defeated = true;
    finish(room, io, stayer.username, "disconnect");
  },
  cleanup(roomId) {
    tcStates.delete(roomId);
    tcRounds.delete(roomId);
    tcRematchVotes.delete(roomId);
    clearTcTimer(roomId);
  },
  registerEvents: registerTypeCometEvents,
};
