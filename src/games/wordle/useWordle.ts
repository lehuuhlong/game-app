"use client";

/**
 * useWordle — custom hook encapsulating all Wordle game mechanics.
 *
 * Features:
 * - 6 attempts to guess a 5-letter word
 * - Color feedback: correct (green), present (yellow), absent (gray)
 * - Handles duplicate-letter edge cases correctly
 * - On-screen keyboard status tracking
 * - Physical keyboard input support (keydown events)
 * - Toast notifications for invalid words / win / loss
 * - New game restart
 *
 * Saved games keep the answer on the server: each guess is checked by
 * POST /api/games/wordle/guess, which returns the colours and a signature of the guesses so
 * far (`getProof()`, sent with the result). Without a run token (offline) the game picks a
 * local answer; such games cannot be saved.
 */

import { useState, useCallback, useEffect, useRef } from "react";
import type {
  WordleState,
  GuessRow,
  LetterTile,
  LetterStatus,
  KeyboardStatus,
  GameStatus,
} from "./types";
import { MAX_GUESSES, WORD_LENGTH } from "./types";
import { VALID_GUESSES, getRandomSolution } from "./dictionary";
import { evaluateStatuses } from "./evaluate";

// ── Helpers ───────────────────────────────────────────────────────

/** Create an empty 6×5 grid */
function createEmptyGuesses(): GuessRow[] {
  return Array.from({ length: MAX_GUESSES }, () =>
    Array.from({ length: WORD_LENGTH }, (): LetterTile => ({
      letter: "",
      status: "empty",
    }))
  );
}

function toTiles(guess: string, statuses: LetterStatus[]): LetterTile[] {
  return guess.split("").map((letter, i) => ({ letter, status: statuses[i] }));
}

interface GuessResponse {
  statuses: LetterStatus[];
  won: boolean;
  lost: boolean;
  proof: string;
  solution?: string;
}

/**
 * Update the keyboard status map after a guess.
 * Priority: correct > present > absent
 * (Once a key is green, it stays green even if a later guess marks it yellow)
 */
function updateKeyboardStatus(
  current: KeyboardStatus,
  evaluatedRow: LetterTile[]
): KeyboardStatus {
  const updated = { ...current };
  const priority: Record<LetterStatus, number> = {
    correct: 3,
    present: 2,
    absent: 1,
    empty: 0,
  };

  for (const tile of evaluatedRow) {
    const existing = updated[tile.letter];
    const existingPriority = existing ? priority[existing] : 0;
    const newPriority = priority[tile.status];
    if (newPriority > existingPriority) {
      updated[tile.letter] = tile.status;
    }
  }

  return updated;
}

// ── Hook ──────────────────────────────────────────────────────────

export function useWordle({ getToken }: { getToken: () => Promise<string | null> }) {
  const [state, setState] = useState<WordleState>(() => ({
    guesses: createEmptyGuesses(),
    currentRow: 0,
    currentGuess: "",
    gameStatus: "playing",
    solution: null,
    keyboardStatus: {},
    toast: null,
  }));
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  /** Guesses the server has checked this game, and its signature of them. */
  const checkedRef = useRef<string[]>([]);
  const proofRef = useRef("");
  /** Decided at the first guess: server-checked, or a local answer (offline, unsaved). */
  const modeRef = useRef<"server" | "local" | null>(null);
  const localSolutionRef = useRef<string | null>(null);
  const getTokenRef = useRef(getToken);
  useEffect(() => {
    getTokenRef.current = getToken;
  }, [getToken]);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Show Toast ──────────────────────────────────────────────────

  const showToast = useCallback((message: string, duration = 2000) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setState((prev) => ({ ...prev, toast: message }));
    toastTimerRef.current = setTimeout(() => {
      setState((prev) => ({ ...prev, toast: null }));
    }, duration);
  }, []);

  // Cleanup toast timer
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // ── Type a letter ───────────────────────────────────────────────

  const addLetter = useCallback((letter: string) => {
    if (pendingRef.current) return;
    setState((prev) => {
      if (prev.gameStatus !== "playing") return prev;
      if (prev.currentGuess.length >= WORD_LENGTH) return prev;

      const newGuess = prev.currentGuess + letter.toUpperCase();
      const newGuesses = prev.guesses.map((row) => [...row]);

      // Update the current row's display
      for (let i = 0; i < WORD_LENGTH; i++) {
        newGuesses[prev.currentRow][i] = {
          letter: newGuess[i] || "",
          status: "empty",
        };
      }

      return {
        ...prev,
        guesses: newGuesses,
        currentGuess: newGuess,
      };
    });
  }, []);

  // ── Delete last letter ──────────────────────────────────────────

  const deleteLetter = useCallback(() => {
    if (pendingRef.current) return;
    setState((prev) => {
      if (prev.gameStatus !== "playing") return prev;
      if (prev.currentGuess.length === 0) return prev;

      const newGuess = prev.currentGuess.slice(0, -1);
      const newGuesses = prev.guesses.map((row) => [...row]);

      // Update the current row's display
      for (let i = 0; i < WORD_LENGTH; i++) {
        newGuesses[prev.currentRow][i] = {
          letter: newGuess[i] || "",
          status: "empty",
        };
      }

      return {
        ...prev,
        guesses: newGuesses,
        currentGuess: newGuess,
      };
    });
  }, []);

  // ── Submit guess ────────────────────────────────────────────────

  /** Apply a checked guess to the board. */
  const applyResult = useCallback((guess: string, result: GuessResponse) => {
    setState((prev) => {
      if (prev.gameStatus !== "playing") return prev;
      const evaluated = toTiles(guess, result.statuses);
      const newGuesses = prev.guesses.map((row) => [...row]);
      newGuesses[prev.currentRow] = evaluated;
      const nextRow = prev.currentRow + 1;
      let newStatus: GameStatus = "playing";
      if (result.won) newStatus = "won";
      else if (result.lost || nextRow >= MAX_GUESSES) newStatus = "lost";
      return {
        ...prev,
        guesses: newGuesses,
        currentRow: nextRow,
        currentGuess: "",
        gameStatus: newStatus,
        keyboardStatus: updateKeyboardStatus(prev.keyboardStatus, evaluated),
        solution: result.solution ?? prev.solution,
      };
    });
  }, []);

  /** Check a guess with the server (saved games) or locally (offline). */
  const check = useCallback(async (guess: string): Promise<GuessResponse | null> => {
    if (modeRef.current === null) {
      const token = await getTokenRef.current();
      modeRef.current = token ? "server" : "local";
    }
    if (modeRef.current === "local") {
      const solution = (localSolutionRef.current ??= getRandomSolution());
      const statuses = evaluateStatuses(guess, solution);
      const won = guess === solution;
      const lost = !won && checkedRef.current.length + 1 >= MAX_GUESSES;
      checkedRef.current = [...checkedRef.current, guess];
      return { statuses, won, lost, proof: "", solution: won || lost ? solution : undefined };
    }
    const sessionToken = await getTokenRef.current();
    if (!sessionToken) return null;
    const res = await fetch("/api/games/wordle/guess", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionToken, guesses: checkedRef.current, proof: proofRef.current, guess }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as GuessResponse;
    checkedRef.current = [...checkedRef.current, guess];
    proofRef.current = data.proof;
    return data;
  }, []);

  const handleSubmit = useCallback(() => {
    const { currentGuess, gameStatus } = state;
    if (gameStatus !== "playing" || pendingRef.current) return;

    if (currentGuess.length < WORD_LENGTH) {
      showToast("Not enough letters");
      return;
    }
    if (!VALID_GUESSES.has(currentGuess)) {
      showToast("Word not in list");
      return;
    }

    pendingRef.current = true;
    setPending(true);
    void check(currentGuess)
      .catch(() => null)
      .then((result) => {
        pendingRef.current = false;
        setPending(false);
        if (result) applyResult(currentGuess, result);
        else showToast("Could not check the word. Try again.");
      });
  }, [state, check, applyResult, showToast]);

  // ── Keyboard handler ────────────────────────────────────────────

  const handleKeyPress = useCallback(
    (key: string) => {
      if (state.gameStatus !== "playing") return;

      if (key === "ENTER" || key === "Enter") {
        handleSubmit();
      } else if (key === "BACKSPACE" || key === "Backspace" || key === "DELETE" || key === "Delete") {
        deleteLetter();
      } else if (/^[A-Za-z]$/.test(key)) {
        addLetter(key);
      }
    },
    [state.gameStatus, handleSubmit, deleteLetter, addLetter]
  );

  // Physical keyboard events
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input field
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      handleKeyPress(e.key);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handleKeyPress]);

  // ── Restart ─────────────────────────────────────────────────────

  const restart = useCallback(() => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    checkedRef.current = [];
    proofRef.current = "";
    modeRef.current = null;
    localSolutionRef.current = null;
    pendingRef.current = false;
    setPending(false);
    setState({
      guesses: createEmptyGuesses(),
      currentRow: 0,
      currentGuess: "",
      gameStatus: "playing",
      solution: null,
      keyboardStatus: {},
      toast: null,
    });
  }, []);

  /** The server-checked guesses of this game and their signature (sent with the result). */
  const getProof = useCallback(() => ({ guesses: checkedRef.current, proof: proofRef.current }), []);

  return {
    ...state,
    pending,
    getProof,
    addLetter,
    deleteLetter,
    handleSubmit,
    handleKeyPress,
    restart,
  };
}
