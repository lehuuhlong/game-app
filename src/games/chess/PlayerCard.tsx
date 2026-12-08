"use client";

import React from "react";
import { CapturedTray } from "./CapturedTray";
import type { ChessColor } from "@/types/socket";
import { useTranslations } from "next-intl";

interface PlayerCardProps {
  username: string;
  avatarUrl?: string | null;
  color: ChessColor; // "w" | "b"
  isCurrentTurn: boolean;
  isMe: boolean;
  capturedPieces: string[];
  timeLeft: number;
  timerActive: boolean;
  /** Hide the clock (practice games against the bot are untimed). */
  showClock?: boolean;
}

function formatChessClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export function PlayerCard({
  username,
  avatarUrl,
  color,
  isCurrentTurn,
  isMe,
  capturedPieces,
  timeLeft,
  timerActive,
  showClock = true,
}: PlayerCardProps) {
  const t = useTranslations("play.chess");
  const isWhite = color === "w";
  const initial = username ? username[0].toUpperCase() : "P";

  // The running clock: ink while there is time, highlighter when it runs low, red pen at the end
  const activeTimerStyle =
    timeLeft <= 30
      ? "text-pen border-pen/50 bg-pen-light motion-safe:animate-pulse font-bold"
      : timeLeft <= 120
      ? "text-foreground border-tape-gold/70 bg-[rgb(255_219_51/0.3)] font-bold"
      : "text-accent border-accent/40 bg-accent-light font-bold";

  return (
    <div
      className={`sheet relative flex items-center justify-between gap-3 rounded-[6px] p-3 transition-colors duration-300 ${
        isCurrentTurn ? "!border-[1.5px] !border-pen" : ""
      }`}
    >
      {/* Left: Avatar & Name & Badges */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative shrink-0">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={username}
              className={`h-11 w-11 rounded-full object-cover ring-2 ${
                isCurrentTurn ? "ring-pen" : "ring-border"
              }`}
            />
          ) : (
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-full font-hand text-[19px] font-bold ${
                isWhite
                  ? "border-2 border-foreground/70 bg-surface text-foreground"
                  : "bg-foreground text-surface"
              }`}
            >
              {initial}
            </div>
          )}

          {/* Piece Color Indicator Badge on Avatar */}
          <div
            className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 ${
              isWhite ? "border-foreground/70 bg-surface" : "border-surface bg-foreground"
            }`}
            title={isWhite ? t("card.whitePieces") : t("card.blackPieces")}
          />

          {/* Active Turn Pulsing Indicator */}
          {isCurrentTurn && (
            <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 pointer-events-none">
              <span className="absolute inline-flex h-full w-full rounded-full bg-pen opacity-60 motion-safe:animate-ping" />
              <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-surface bg-pen" />
            </span>
          )}
        </div>

        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-bold text-foreground text-sm truncate max-w-[130px] sm:max-w-[200px]">
              {username}
            </span>
            {isMe && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-accent/15 text-accent border border-accent/30 uppercase tracking-wider">
                {t("card.you")}
              </span>
            )}
            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-surface-hover text-foreground-secondary border border-border">
              {isWhite ? t("white") : t("black")}
            </span>
          </div>

          {/* Captured pieces */}
          <CapturedTray pieces={capturedPieces} color={isWhite ? "white" : "black"} />
        </div>
      </div>

      {/* Right: Chess Clock (MM:SS) */}
      {showClock && (
      <div className="flex items-center gap-2 shrink-0">
        <div
          className={`flex items-center gap-1.5 rounded-[8px] border-[1.5px] px-3 py-1.5 font-mono text-sm tabular-nums transition-colors ${
            isCurrentTurn
              ? activeTimerStyle
              : "border-border bg-surface text-foreground-secondary font-medium"
          }`}
          title={isCurrentTurn ? t("card.activeClock") : t("card.remainingClock")}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 2M10 2.5h4" />
          </svg>
          <span>{formatChessClock(timeLeft)}</span>
        </div>
      </div>
      )}
    </div>
  );
}
