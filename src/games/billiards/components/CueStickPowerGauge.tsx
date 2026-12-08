"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";

interface CueStickPowerGaugeProps {
  power: number; // 0..1
  isAiming: boolean;
  height?: number;
  disabled?: boolean;
  onPowerChange?: (power: number, dragging: boolean) => void;
  onRelease?: (power: number) => void;
}

export function CueStickPowerGauge({
  power,
  isAiming,
  height = 500,
  disabled = false,
  onPowerChange,
  onRelease,
}: CueStickPowerGaugeProps) {
  const t = useTranslations("play.billiards.gauge");
  const percentage = Math.round(power * 100);
  const isCharged = isAiming && power > 0.05;
  const isNearMax = power > 0.85;

  // Cue stick physical pullback distance in pixels (max 95px down)
  const stickPullbackPx = Math.round(power * 95);

  const trackRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    isDraggingRef.current = true;
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}

    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    const relY = e.clientY - rect.top;
    const clampedRatio = Math.max(0, Math.min(1, relY / rect.height));
    onPowerChange?.(clampedRatio, true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || e.pointerId !== activePointerIdRef.current) return;
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    const relY = e.clientY - rect.top;
    const clampedRatio = Math.max(0, Math.min(1, relY / rect.height));
    onPowerChange?.(clampedRatio, true);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || e.pointerId !== activePointerIdRef.current) return;
    isDraggingRef.current = false;
    activePointerIdRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}

    if (power > 0.02) {
      onRelease?.(power);
    } else {
      onPowerChange?.(0, false);
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== activePointerIdRef.current) return;
    isDraggingRef.current = false;
    activePointerIdRef.current = null;
    onPowerChange?.(0, false);
  };

  return (
    <aside
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      className={`sheet flex w-16 shrink-0 touch-none select-none flex-col items-center justify-between rounded-[6px] p-2.5 transition-colors sm:w-20 sm:p-3 ${
        disabled
          ? "cursor-not-allowed opacity-60"
          : isAiming
          ? "cursor-grabbing border-accent"
          : "cursor-grab hover:border-border-hover"
      }`}
      style={{ height }}
      aria-label={t("label")}
      title={disabled ? t("waiting") : t("help")}
    >
      {/* ── Top: Header & Digital Readout ────────────────────────── */}
      <div className="flex flex-col items-center text-center pointer-events-none">
        <div className="flex items-center gap-1">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isCharged
                ? isNearMax
                  ? "bg-pen motion-safe:animate-ping"
                  : "bg-tape-gold motion-safe:animate-pulse"
                : "bg-foreground-muted/40"
            }`}
          />
          <span className="font-hand text-[12px] font-bold uppercase tracking-[0.1em] text-pen">
            {t("power")}
          </span>
        </div>

        <div
          className={`font-mono text-sm sm:text-base font-black tracking-tight mt-0.5 transition-all ${
            percentage >= 98
              ? "scale-105 text-pen"
              : isNearMax
              ? "text-pen"
              : isCharged
              ? "text-accent"
              : "text-foreground-secondary"
          }`}
        >
          {percentage}%
        </div>
      </div>

      {/* ── Center: Dual Track (Power Bar + Animated Cue Stick) ──── */}
      <div
        ref={trackRef}
        className="relative flex-1 w-full my-2 flex items-center justify-center gap-1 sm:gap-2"
      >
        {/* 1. Precision Vertical Power Meter Fill */}
        <div className="relative w-2.5 sm:w-3 h-full rounded-full bg-background border border-border/70 overflow-hidden flex flex-col justify-end p-0.5 shadow-inner pointer-events-none">
          {/* Fill track (bottom to top) */}
          <div
            className="w-full rounded-full transition-all duration-75 ease-out"
            style={{
              height: `${Math.max(power > 0 ? 4 : 0, percentage)}%`,
              background: power > 0.75 ? "var(--pen)" : power > 0.4 ? "var(--tape-gold)" : "var(--accent)",
            }}
          />
        </div>

        {/* 2. Calibration Tick Marks */}
        <div className="flex flex-col justify-between h-full py-1 text-[8px] font-mono text-foreground-muted/60 font-semibold select-none pointer-events-none">
          <span>100</span>
          <span>75</span>
          <span>50</span>
          <span>25</span>
          <span>0</span>
        </div>

        {/* 3. Authentic Vertical Cue Stick Graphic (Pulls down dynamically) */}
        <div className="relative w-4 sm:w-5 h-full flex flex-col items-center overflow-hidden pointer-events-none">
          {/* Static striking contact point (cue ball at top) */}
          <div className="w-3.5 h-3.5 rounded-full bg-white border border-slate-300 shadow-xs flex-shrink-0 flex items-center justify-center mb-1 z-10">
            <div className="w-1 h-1 rounded-full bg-red-500" />
          </div>

          {/* Cue Stick Assembly with dynamic pullback translate */}
          <div
            className="relative flex-1 w-full flex flex-col items-center transition-transform duration-75 ease-out"
            style={{
              transform: `translateY(${stickPullbackPx}px)`,
            }}
          >
            {/* Blue Chalk Tip */}
            <div
              className={`w-2 h-1.5 rounded-t-xs transition-colors ${
                isCharged ? "bg-sky-400 shadow-[0_0_6px_#38bdf8]" : "bg-sky-600"
              }`}
            />
            {/* White Ivory Ferrule */}
            <div className="w-2.5 h-2 bg-slate-100 border-x border-slate-300" />
            {/* Brass Joint Ring */}
            <div className="w-2.5 h-1 bg-amber-400" />
            {/* Maple Shaft (Tapered wood gradient) */}
            <div
              className="w-2.5 flex-1 min-h-[90px] border-x border-amber-950/20"
              style={{
                background: "linear-gradient(90deg, #d4a373 0%, #faedcd 45%, #d4a373 100%)",
              }}
            />
            {/* Irish Linen Wrap (Grip section) */}
            <div
              className="w-3 h-20 border-x border-slate-900/40 rounded-xs"
              style={{
                background:
                  "repeating-linear-gradient(45deg, #1e293b, #1e293b 2px, #334155 2px, #334155 4px)",
              }}
            />
            {/* Dark Mahogany Butt & Rubber Bumper */}
            <div
              className="w-3.5 h-16 border-x border-amber-950/40"
              style={{
                background: "linear-gradient(90deg, #451a03 0%, #78350f 50%, #451a03 100%)",
              }}
            />
            <div className="w-3 h-2 rounded-b-sm bg-slate-950 border border-slate-800" />
          </div>
        </div>
      </div>

      {/* ── Bottom: Guidance Prompt ──────────────────────────────── */}
      <div className="text-center pt-1 border-t border-border/60 w-full pointer-events-none">
        <span
          className={`text-[9px] font-bold uppercase tracking-wider block transition-colors ${
            isCharged ? "text-emerald-400 animate-pulse" : "text-foreground-muted"
          }`}
        >
          {disabled ? t("wait") : isCharged ? t("release") : t("pull")}
        </span>
      </div>
    </aside>
  );
}
