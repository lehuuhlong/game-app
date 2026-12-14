// Word Chain — server-authoritative room logic.
// English words are checked against an online dictionary, Vietnamese against src/data/vietnamese-words.txt.

import { guardTimer } from "../core/guardHandlers";
import fs from "fs";
import path from "path";
import type {
  WordChainGameState,
  WordChainLanguage,
  WordChainEntry,
  Room,
} from "../types";
import type { GameIO, GameSocket } from "../core/types";
import { rooms } from "../core/rooms";
import type { GameModule } from "./types";
import { beginSignedMatch, issueMatchResult } from "../core/matchSignature";

const WC_TURN_DURATION = 20; // seconds

const wcStates = new Map<string, WordChainGameState>();

// Timers for Word Chain turns (server-authoritative)
const wcTimers = new Map<string, ReturnType<typeof setTimeout>>();
// Rooms with a submitted word still being checked against the dictionary
const wcPending = new Set<string>();
const DICTIONARY_TIMEOUT_MS = 5000;

// ── Word Chain helpers ────────────────────────────────────────────

/**
 * Get the "connector" from a word — the segment the next word must start with.
 *  - English: last letter   ("apple" → "e")
 *  - Vietnamese: last syllable/word ("bóng đá" → "đá")
 */
function getConnector(word: string, language: WordChainLanguage): string {
  const trimmed = word.trim().toLowerCase();
  if (language === "vi") {
    const parts = trimmed.split(/\s+/);
    return parts[parts.length - 1];
  }
  return trimmed[trimmed.length - 1];
}

/**
 * Check if `word` validly chains from the previous connector.
 *  - English: word must START with the connector letter
 *  - Vietnamese: word must START with the connector syllable
 */
function isValidChain(
  word: string,
  connector: string,
  language: WordChainLanguage
): boolean {
  const lower = word.trim().toLowerCase();
  if (language === "vi") {
    const firstSyllable = lower.split(/\s+/)[0];
    return firstSyllable === connector;
  }
  return lower[0] === connector;
}

/**
 * Validate an English word against the Free Dictionary API.
 * Returns true if the API responds with 200 (word exists).
 */
async function validateEnglishWord(word: string): Promise<boolean> {
  try {
    const res = await fetch(
      `https://freedictionaryapi.com/api/v1/entries/en/${encodeURIComponent(
        word.trim().toLowerCase()
      )}`,
      { signal: AbortSignal.timeout(DICTIONARY_TIMEOUT_MS) }
    );
    return res.status === 200;
  } catch {
    // If the API is unreachable or too slow (timeout), allow the word (graceful degradation)
    console.warn(`⚠ Dictionary API unreachable for "${word}", allowing.`);
    return true;
  }
}

/**
 * Normalize a Vietnamese word for dictionary lookups: NFC (the dictionary and user input
 * may mix precomposed and combining diacritics), lower case, underscores and runs of
 * whitespace collapsed to single spaces.
 */
function normalizeVietnameseWord(word: string): string {
  return word.normalize("NFC").trim().toLowerCase().replace(/[_\s]+/g, " ");
}

/**
 * Read one dictionary line. src/data/vietnamese-words.txt is JSON Lines
 * (`{"text": "bóng đá", "source": [...]}`); plain one-word-per-line files are accepted too.
 */
function parseDictionaryLine(line: string): string {
  const trimmed = line.trim();
  if (!trimmed.startsWith("{")) return trimmed;
  try {
    const entry = JSON.parse(trimmed) as { text?: unknown };
    return typeof entry.text === "string" ? entry.text : "";
  } catch {
    return "";
  }
}

/**
 * Load Vietnamese dictionary into a global Set for O(1) lookups.
 * It attempts to read from src/data/vietnamese-words.txt to avoid API rate limits.
 */
let vietnameseDictionary = new Set<string>();

try {
  const dictPath = path.join(process.cwd(), "src", "data", "vietnamese-words.txt");
  if (fs.existsSync(dictPath)) {
    const fileContent = fs.readFileSync(dictPath, "utf-8");
    fileContent.split(/\r?\n/).forEach((line) => {
      const normalized = normalizeVietnameseWord(parseDictionaryLine(line));
      if (normalized) {
        vietnameseDictionary.add(normalized);
      }
    });
    console.log(`✅ Loaded ${vietnameseDictionary.size} Vietnamese words from local dictionary.`);
  } else {
    console.warn(`⚠ Local dictionary not found at ${dictPath}. Using fallback mock dataset.`);
    vietnameseDictionary = new Set([
      "bóng đá", "đá cầu", "cầu lông", "lông vũ", "vũ trụ",
      "trụ sở", "sở thích", "thích hợp", "hợp tác", "tác phẩm",
      "phẩm chất", "chất lượng", "lượng tử", "tử tế", "tế bào",
      "bào chữa", "chữa bệnh", "bệnh viện", "viện trợ", "trợ giúp",
      "giúp đỡ", "đỡ đần", "công việc", "việc làm", "làm việc",
      "học sinh", "sinh viên", "viên chức", "chức năng", "năng lực",
      "lực lượng", "lượng giá", "giá trị", "trị liệu", "liệu pháp",
      "pháp luật", "luật sư", "sư phạm", "phạm vi", "vi phạm",
      "gia đình", "đình công", "công nghệ", "nghệ thuật", "thuật toán",
      "toán học", "học hỏi", "hỏi han", "han rỉ", "rỉ sét",
      "hạnh phúc", "phúc lợi", "lợi ích", "ích kỷ", "kỷ niệm",
      "niệm phật", "phật giáo", "giáo dục", "dục vọng", "vọng cổ",
      "cổ đại", "đại học", "học viện", "viện sĩ", "sĩ quan",
      "quan tâm", "tâm lý", "lý tưởng", "tưởng tượng", "tượng hình",
    ]);
  }
} catch (error) {
  console.error("Failed to load Vietnamese dictionary:", error);
}

async function validateVietnameseWord(word: string): Promise<boolean> {
  const lower = normalizeVietnameseWord(word);
  // Optional: check if it's at least 2 syllables (compound word) for your game rules
  if (lower.split(" ").length < 2) return false;
  return vietnameseDictionary.has(lower);
}

function createInitialWCState(
  language: WordChainLanguage,
  firstPlayerId: string
): WordChainGameState {
  return {
    language,
    chain: [],
    usedWords: [],
    currentTurnPlayerId: firstPlayerId,
    turnStartedAt: Date.now(),
    turnDuration: WC_TURN_DURATION,
    winner: null,
    endReason: null,
  };
}

// Time left on the current turn, measured on the server clock so clients need no clock sync
function wcTurnRemainingMs(state: WordChainGameState): number {
  return Math.max(0, state.turnDuration * 1000 - (Date.now() - state.turnStartedAt));
}

// ── Word Chain timer management ──────────────────────────────────

function clearWCTimer(roomId: string) {
  const timer = wcTimers.get(roomId);
  if (timer) {
    clearTimeout(timer);
    wcTimers.delete(roomId);
  }
}

function startWCTimer(roomId: string, io: GameIO) {
  clearWCTimer(roomId);

  const timer = setTimeout(guardTimer("wordchain turn clock", () => {
    handleWCTimeout(roomId, io);
  }, roomId), (WC_TURN_DURATION + 1) * 1000); // +1s grace period

  wcTimers.set(roomId, timer);
}

function handleWCTimeout(roomId: string, io: GameIO) {
  const room = rooms.get(roomId);
  const state = wcStates.get(roomId);
  if (!room || !state || room.status !== "playing" || state.winner !== null) return;

  // The player whose turn it was loses
  const loserId = state.currentTurnPlayerId;
  const loser = room.players.find((p) => p.id === loserId);
  const winner = room.players.find((p) => p.id !== loserId);

  if (!loser || !winner) return;

  room.status = "finished";
  state.winner = winner.id;
  state.endReason = "timeout";

  clearWCTimer(roomId);

  io.to(roomId).emit("wc_game_over", {
    winnerId: winner.id,
    winnerName: winner.username,
    loserId: loser.id,
    loserName: loser.username,
    reason: "timeout",
    gameState: { ...state },
    result: issueMatchResult(room, winner.username, "timeout"),
  });

  console.log(`⏱ Word Chain timeout in room ${roomId}: ${loser.username} loses`);
}

// ── Leave / disconnect: the remaining player wins ─────────────────

function handleWordChainLeave(room: Room, socket: GameSocket, io: GameIO) {
  const roomId = room.id;
  const state = wcStates.get(roomId);
  const leavingPlayer = room.players.find(
    (p) => p.socketId === socket.id
  );
  const stayingPlayer = room.players.find(
    (p) => p.socketId !== socket.id
  );

  if (state && state.winner === null && leavingPlayer && stayingPlayer) {
    room.status = "finished";
    state.winner = stayingPlayer.id;
    state.endReason = "disconnect";
    clearWCTimer(roomId);

    io.to(roomId).emit("wc_game_over", {
      winnerId: stayingPlayer.id,
      winnerName: stayingPlayer.username,
      loserId: leavingPlayer.id,
      loserName: leavingPlayer.username,
      reason: "disconnect",
      gameState: { ...state },
      result: issueMatchResult(room, stayingPlayer.username, "disconnect"),
    });
  }
}

// ── Socket events ─────────────────────────────────────────────────

function registerWordChainEvents(socket: GameSocket, io: GameIO) {
  socket.on("wc_submit_word", async ({ roomId, word }) => {
    // An async listener that throws is an unhandled rejection (fatal on Node 22): validate the
    // payload first and keep the whole body inside try/catch.
    if (typeof roomId !== "string") return;
    if (typeof word !== "string" || word.length > 64) {
      socket.emit("wc_word_rejected", {
        word: typeof word === "string" ? word.slice(0, 64) : "",
        reason: "Invalid word.",
      });
      return;
    }
    try {
      await handleWCSubmit(socket, io, roomId, word);
    } catch (err) {
      console.error(`Word Chain submit failed in room ${roomId}:`, err);
    }
  });

  // A client's early timeout notice: honoured only once the turn really ran out on the server clock
  // (the server timer settles it anyway; the clock runs from the game start)
  socket.on("wc_timeout", (data) => {
    const roomId = data?.roomId;
    const room = typeof roomId === "string" ? rooms.get(roomId) : undefined;
    const state = room ? wcStates.get(room.id) : undefined;
    if (!room || !state || !room.players.some((p) => p.socketId === socket.id)) return;
    if (Date.now() - state.turnStartedAt < (WC_TURN_DURATION - 1) * 1000) return;
    handleWCTimeout(room.id, io);
  });
}

async function handleWCSubmit(socket: GameSocket, io: GameIO, roomId: string, word: string) {
  {
    const room = rooms.get(roomId);
    if (!room || room.status !== "playing" || room.gameType !== "wordchain") return;

    const state = wcStates.get(roomId);
    if (!state) return;

    // Find the submitting player
    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player) return;

    // Must be their turn
    if (player.id !== state.currentTurnPlayerId) {
      socket.emit("wc_word_rejected", {
        word,
        reason: "It's not your turn!",
      });
      return;
    }

    const trimmed = word.trim();
    if (!trimmed) {
      socket.emit("wc_word_rejected", { word, reason: "Word cannot be empty." });
      return;
    }

    const lower = trimmed.toLowerCase();
    const chainLength = state.chain.length;

    // 1. Check chaining rule (skip for the first word)
    if (state.chain.length > 0) {
      const lastEntry = state.chain[state.chain.length - 1];
      if (!isValidChain(trimmed, lastEntry.connector, state.language)) {
        const hint =
          state.language === "vi"
            ? `Word must start with "${lastEntry.connector}"`
            : `Word must start with the letter "${lastEntry.connector.toUpperCase()}"`;
        socket.emit("wc_word_rejected", { word, reason: hint });
        return;
      }
    }

    // 2. Check for duplicates
    if (state.usedWords.includes(lower)) {
      socket.emit("wc_word_rejected", {
        word,
        reason: "This word has already been used!",
      });
      return;
    }

    // One dictionary check per room at a time: a second submit while one is pending is ignored
    if (wcPending.has(roomId)) return;

    // 3. Dictionary validation
    let isValid = false;
    wcPending.add(roomId);
    try {
      if (state.language === "en") {
        isValid = await validateEnglishWord(trimmed);
      } else {
        isValid = await validateVietnameseWord(trimmed);
      }
    } finally {
      wcPending.delete(roomId);
    }

    // The turn may have timed out, the game ended or the room was replaced while the dictionary was checked
    if (
      rooms.get(roomId) !== room ||
      wcStates.get(roomId) !== state ||
      room.status !== "playing" ||
      state.winner !== null ||
      state.currentTurnPlayerId !== player.id ||
      state.chain.length !== chainLength
    ) return;

    if (!isValid) {
      socket.emit("wc_word_rejected", {
        word,
        reason:
          state.language === "en"
            ? `"${trimmed}" is not a valid English word.`
            : `"${trimmed}" is not a valid Vietnamese compound word.`,
      });
      return;
    }

    // ── Word accepted! ──────────────────────────────────────────
    const connector = getConnector(trimmed, state.language);
    const entry: WordChainEntry = {
      word: trimmed,
      playerId: player.id,
      username: player.username,
      connector,
    };

    state.chain.push(entry);
    state.usedWords.push(lower);

    // Switch turn
    const otherPlayer = room.players.find((p) => p.id !== player.id);
    if (!otherPlayer) return;

    state.currentTurnPlayerId = otherPlayer.id;
    state.turnStartedAt = Date.now();

    // Broadcast acceptance
    io.to(roomId).emit("wc_word_accepted", {
      entry,
      gameState: { ...state },
    });

    io.to(roomId).emit("wc_turn_changed", {
      currentTurnPlayerId: otherPlayer.id,
      turnStartedAt: state.turnStartedAt,
    });

    // Reset server timer
    startWCTimer(roomId, io);

    console.log(`📝 Word Chain [${roomId}]: "${trimmed}" by ${player.username} → next: ${otherPlayer.username}`);
  }
}

export const wordChainModule: GameModule = {
  title: "Word Chain",
  maxPlayers: 2,
  autoStart: true,
  spectatable: true,
  start(room, io) {
    const lang = room.language || "en";
    const firstPlayer = room.players[0];
    const gameState = createInitialWCState(lang, firstPlayer.id);
    wcStates.set(room.id, gameState);
    beginSignedMatch(room);
    // The first player's turn clock runs from the start, so stalling before word one loses
    startWCTimer(room.id, io);
    io.to(room.id).emit("wc_game_started", { room, gameState, turnRemainingMs: wcTurnRemainingMs(gameState) });
  },
  resync(room, socket) {
    const gs = wcStates.get(room.id);
    if (gs) {
      socket.emit("wc_game_started", { room, gameState: gs, turnRemainingMs: wcTurnRemainingMs(gs) });
    }
  },
  onPlayerLeave: handleWordChainLeave,
  cleanup(roomId) {
    wcStates.delete(roomId);
    wcPending.delete(roomId);
    clearWCTimer(roomId);
  },
  registerEvents: registerWordChainEvents,
};
