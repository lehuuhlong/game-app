"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

/** The Daily Challenge games, loaded on demand (only the day's game is downloaded). */
export const DAILY_GAME_COMPONENTS: Record<string, ComponentType> = {
  "2048": dynamic(() => import("@/games/2048").then((m) => m.Game2048), { ssr: false }),
  line98: dynamic(() => import("@/games/line98").then((m) => m.GameLine98), { ssr: false }),
  sudoku: dynamic(() => import("@/games/sudoku").then((m) => m.GameSudoku), { ssr: false }),
  nonogram: dynamic(() => import("@/games/nonogram").then((m) => m.GameNonogram), { ssr: false }),
  minesweeper: dynamic(() => import("@/games/minesweeper").then((m) => m.GameMinesweeper), { ssr: false }),
  wordle: dynamic(() => import("@/games/wordle").then((m) => m.GameWordle), { ssr: false }),
  latticeburst: dynamic(() => import("@/games/latticeburst").then((m) => m.GameLatticeBurst), { ssr: false }),
  blockdrop: dynamic(() => import("@/games/blockdrop").then((m) => m.GameBlockDrop), { ssr: false }),
};
