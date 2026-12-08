"use client";

import React, { useEffect, useRef } from "react";
import type { ChessMoveRecord } from "@/types/socket";
import { useTranslations } from "next-intl";

interface MoveHistoryProps {
  moves: ChessMoveRecord[];
}

export function MoveHistory({ moves }: MoveHistoryProps) {
  const t = useTranslations("play.chess.history");
  const containerRef = useRef<HTMLDivElement>(null);

  // Group moves into pairs (White move, Black move)
  const pairedMoves = React.useMemo(() => {
    const pairs: { moveNumber: number; white?: string; black?: string }[] = [];
    for (let i = 0; i < moves.length; i += 2) {
      pairs.push({
        moveNumber: Math.floor(i / 2) + 1,
        white: moves[i]?.san,
        black: moves[i + 1]?.san,
      });
    }
    return pairs;
  }, [moves]);

  // Scroll to bottom on new move
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [moves.length]);

  return (
    <div className="sheet relative flex h-full flex-col overflow-hidden rounded-[6px]">
      <div className="flex items-center justify-between border-b-2 border-[color:var(--rule-major)] px-4 py-3">
        <h3 className="font-hand text-[13px] font-bold uppercase tracking-[0.12em] text-pen">
          {t("title")}
        </h3>
        <span className="font-hand text-[14px] font-bold text-foreground-muted">
          {t("count", { count: moves.length })}
        </span>
      </div>

      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto p-2 text-xs font-mono min-h-[120px] max-h-[220px] lg:max-h-none"
      >
        {pairedMoves.length === 0 ? (
          <div className="flex h-full items-center justify-center py-6 font-hand text-[15px] text-foreground-muted">
            {t("empty")}
          </div>
        ) : (
          <div>
            {pairedMoves.map((pair) => (
              <div
                key={pair.moveNumber}
                className="flex items-center border-b border-[color:var(--rule-major)] px-2.5 py-1 text-foreground transition-colors last:border-b-0 hover:bg-[rgb(255_219_51/0.18)]"
              >
                <span className="w-10 font-hand text-[14px] font-bold text-pen">
                  {pair.moveNumber}.
                </span>
                <span className="flex-1 font-semibold text-foreground">
                  {pair.white || ""}
                </span>
                <span className="flex-1 font-semibold text-foreground-secondary">
                  {pair.black || ""}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
