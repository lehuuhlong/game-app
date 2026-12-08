"use client";

import React from "react";
import { defaultPieces } from "react-chessboard";
import { useTranslations } from "next-intl";

interface CapturedTrayProps {
  pieces: string[]; // e.g. ["p", "p", "n", "q"]
  color: "white" | "black";
}

/** FEN letter -> react-chessboard piece key (lowercase = black), so the tray matches the board's pieces. */
function pieceKey(p: string): string {
  return `${p === p.toLowerCase() ? "b" : "w"}${p.toUpperCase()}`;
}

const PIECE_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  P: 1,
  N: 3,
  B: 3,
  R: 5,
  Q: 9,
};

export function CapturedTray({ pieces }: CapturedTrayProps) {
  const t = useTranslations("play.chess.captured");
  if (!pieces || pieces.length === 0) {
    return (
      <div className="h-5 flex items-center text-[11px] text-foreground-muted italic">
        {t("none")}
      </div>
    );
  }

  // Count piece values
  const totalValue = pieces.reduce((sum, p) => sum + (PIECE_VALUES[p] || 0), 0);

  return (
    <div className="flex items-center gap-1 flex-wrap min-h-[20px] mt-0.5">
      <div className="flex items-center -space-x-0.5">
        {pieces.map((p, idx) => (
          <span
            key={`${p}-${idx}`}
            className="block h-[18px] w-[18px] select-none transition-transform hover:scale-125"
            title={t("piece", { piece: p.toUpperCase() })}
          >
            {defaultPieces[pieceKey(p)]?.({ svgStyle: { width: "100%", height: "100%" } }) ?? p}
          </span>
        ))}
      </div>
      {totalValue > 0 && (
        <span className="text-[10px] font-bold px-1 py-0.2 rounded bg-accent/10 text-accent border border-accent/20 ml-1">
          +{totalValue}
        </span>
      )}
    </div>
  );
}
