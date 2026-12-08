"use client";

import { BallSphere } from "./BallSphere";
import type { PlayerState } from "../useBilliardsRules";
import { useTranslations } from "next-intl";

interface PottedBallsTrayProps {
  player1: PlayerState;
  player2: PlayerState;
  currentPlayer: 1 | 2;
  gameOver: boolean;
  winner: 1 | 2 | null;
  width?: number;
  player1Name?: string;
  player2Name?: string;
  myPlayerNum?: 1 | 2 | null;
}

const SOLID_NUMBERS = [1, 2, 3, 4, 5, 6, 7];
const STRIPE_NUMBERS = [9, 10, 11, 12, 13, 14, 15];

export function PottedBallsTray({
  player1,
  player2,
  currentPlayer,
  gameOver,
  winner,
  width,
  player1Name,
  player2Name,
  myPlayerNum,
}: PottedBallsTrayProps) {
  const t = useTranslations("play.billiards.tray");
  const tp = useTranslations("play.billiards");
  const totalPotted = player1.pottedBalls.length + player2.pottedBalls.length;

  const p1GroupText =
    player1.group === "solid" ? t("solids") : player1.group === "stripe" ? t("stripes") : t("open");
  const p2GroupText =
    player2.group === "solid" ? t("solids") : player2.group === "stripe" ? t("stripes") : t("open");

  const p1Count = player1.pottedBalls.filter((n) => n !== 8).length;
  const p2Count = player2.pottedBalls.filter((n) => n !== 8).length;

  // Has either player cleared their group and is now on the 8-ball?
  const p1OnEight = player1.group !== null && p1Count >= 7;
  const p2OnEight = player2.group !== null && p2Count >= 7;
  const isEightPotted = player1.pottedBalls.includes(8) || player2.pottedBalls.includes(8);

  const getTargetBalls = (group: "solid" | "stripe" | null): number[] => {
    if (group === "solid") return SOLID_NUMBERS;
    if (group === "stripe") return STRIPE_NUMBERS;
    return [1, 2, 3, 4, 5, 6, 7]; // default placeholder rack
  };

  const p1Targets = getTargetBalls(player1.group);
  const p2Targets = getTargetBalls(player2.group);

  return (
    <header
      className="sheet flex w-full select-none items-center justify-between gap-2 rounded-[6px] px-3 py-2.5 sm:gap-4 sm:px-5"
      style={{ maxWidth: width ? Math.max(width, 700) : "100%" }}
      aria-label={t("label")}
    >
      {/* ── PLAYER 1 (Left Side) ─────────────────────────────────── */}
      <div
        className={`flex items-center gap-2.5 sm:gap-3.5 px-2.5 sm:px-3.5 py-1.5 rounded-xl border transition-all ${
          currentPlayer === 1 && !gameOver
            ? "border-accent/50 bg-accent-light"
            : winner === 1
            ? "border-tape-gold/70 bg-[rgb(255_219_51/0.3)]"
            : "border-transparent"
        }`}
      >
        {/* Avatar badge */}
        <div className="relative">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs transition-transform ${
              currentPlayer === 1 && !gameOver
                ? "bg-accent text-white scale-105"
                : "border-2 border-border-hover bg-surface text-foreground-muted"
            }`}
          >
            {t("p1")}
          </div>
          {currentPlayer === 1 && !gameOver && (
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-accent opacity-60 motion-safe:animate-ping" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent" />
            </span>
          )}
        </div>

        {/* Player info & ball rack */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black tracking-tight text-foreground flex items-center gap-1">
              <span>{player1Name || tp("player1")}</span>
              {myPlayerNum === 1 && (
                <span className="rounded border border-accent/30 bg-accent-light px-1 text-[9px] font-bold text-accent">
                  {t("you")}
                </span>
              )}
            </span>
            <span
              className={`px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider rounded border ${
                player1.group === "solid"
                  ? "border-tape-gold/60 bg-[rgb(255_219_51/0.25)] text-foreground"
                  : player1.group === "stripe"
                  ? "border-accent/30 bg-accent-light text-accent"
                  : "border-border bg-surface text-foreground-muted"
              }`}
            >
              {p1GroupText}
            </span>
            {currentPlayer === 1 && !gameOver && (
              <span className="rounded border border-accent/30 bg-accent-light px-1.5 font-hand text-[12px] font-bold text-accent motion-safe:animate-pulse">
                {t("turn")}
              </span>
            )}
            <span className="font-mono text-[11px] font-extrabold text-foreground-secondary ml-auto">
              {p1Count}/7
            </span>
          </div>

          {/* 7 Target ball sockets */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            {p1Targets.map((num) => {
              const isPotted = player1.pottedBalls.includes(num);
              return isPotted ? (
                <BallSphere key={num} number={num} size={22} />
              ) : (
                <div
                  key={num}
                  className="flex h-[22px] w-[22px] items-center justify-center rounded-full border border-dashed border-border-hover bg-surface opacity-70 transition-opacity hover:opacity-100"
                  title={t("socket", { num, group: player1.group ? (player1.group === "solid" ? t("solids") : t("stripes")) : t("targetGroup") })}
                >
                  <span className="select-none text-[8px] font-black text-foreground-muted">
                    {player1.group ? num : "•"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── CENTER: 8-Ball Target & Match Status ─────────────────── */}
      <div className="flex flex-col items-center justify-center px-2 py-1 shrink-0">
        <div className="relative">
          <BallSphere
            number={8}
            size={28}
            glow={p1OnEight || p2OnEight || isEightPotted}
          />
          {(p1OnEight || p2OnEight) && !isEightPotted && !gameOver && (
            <span className="absolute -right-2 -top-1.5 rounded bg-highlighter px-1 text-[8px] font-black uppercase text-foreground motion-safe:animate-bounce">
              {t("target")}
            </span>
          )}
        </div>
        <span className="text-[9px] font-black uppercase tracking-wider text-foreground mt-0.5">
          {t("eightBall")}
        </span>
        <span className="text-[8px] font-mono text-foreground-muted">
          {t("sunk", { count: totalPotted })}
        </span>
      </div>

      {/* ── PLAYER 2 (Right Side) ────────────────────────────────── */}
      <div
        className={`flex items-center gap-2.5 sm:gap-3.5 px-2.5 sm:px-3.5 py-1.5 rounded-xl border transition-all text-right ${
          currentPlayer === 2 && !gameOver
            ? "border-pen/50 bg-pen-light"
            : winner === 2
            ? "border-tape-gold/70 bg-[rgb(255_219_51/0.3)]"
            : "border-transparent"
        }`}
      >
        {/* Player info & ball rack */}
        <div className="flex flex-col gap-1 items-end">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-extrabold text-foreground-secondary mr-auto">
              {p2Count}/7
            </span>
            {currentPlayer === 2 && !gameOver && (
              <span className="rounded border border-pen/30 bg-pen-light px-1.5 font-hand text-[12px] font-bold text-pen motion-safe:animate-pulse">
                {t("turn")}
              </span>
            )}
            <span
              className={`px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider rounded border ${
                player2.group === "solid"
                  ? "border-tape-gold/60 bg-[rgb(255_219_51/0.25)] text-foreground"
                  : player2.group === "stripe"
                  ? "border-accent/30 bg-accent-light text-accent"
                  : "border-border bg-surface text-foreground-muted"
              }`}
            >
              {p2GroupText}
            </span>
            <span className="text-xs font-black tracking-tight text-foreground flex items-center gap-1">
              {myPlayerNum === 2 && (
                <span className="rounded border border-pen/30 bg-pen-light px-1 text-[9px] font-bold text-pen">
                  {t("you")}
                </span>
              )}
              <span>{player2Name || tp("player2")}</span>
            </span>
          </div>

          {/* 7 Target ball sockets */}
          <div className="flex items-center gap-1 sm:gap-1.5 flex-row-reverse">
            {p2Targets.map((num) => {
              const isPotted = player2.pottedBalls.includes(num);
              return isPotted ? (
                <BallSphere key={num} number={num} size={22} />
              ) : (
                <div
                  key={num}
                  className="flex h-[22px] w-[22px] items-center justify-center rounded-full border border-dashed border-border-hover bg-surface opacity-70 transition-opacity hover:opacity-100"
                  title={t("socket", { num, group: player2.group ? (player2.group === "solid" ? t("solids") : t("stripes")) : t("targetGroup") })}
                >
                  <span className="select-none text-[8px] font-black text-foreground-muted">
                    {player2.group ? num : "•"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Avatar badge */}
        <div className="relative">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs transition-transform ${
              currentPlayer === 2 && !gameOver
                ? "bg-pen text-white scale-105"
                : "border-2 border-border-hover bg-surface text-foreground-muted"
            }`}
          >
            {t("p2")}
          </div>
          {currentPlayer === 2 && !gameOver && (
            <span className="absolute -top-1 -left-1 flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-pen opacity-60 motion-safe:animate-ping" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-pen" />
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
