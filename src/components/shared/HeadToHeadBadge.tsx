"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

interface H2HData {
  player1: {
    username: string;
    avatarUrl: string | null;
    wins: number;
    winRate: number;
  };
  player2: {
    username: string;
    avatarUrl: string | null;
    wins: number;
    winRate: number;
  };
  totalMatches: number;
  draws: number;
}

export interface HeadToHeadBadgeProps {
  player1: string; // My username
  player2: string; // Opponent username
  gameType?: string;
  compact?: boolean;
}

function CrossedOrbitIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <ellipse
        cx="8"
        cy="8"
        rx="6.2"
        ry="2.8"
        transform="rotate(-35 8 8)"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <ellipse
        cx="8"
        cy="8"
        rx="6.2"
        ry="2.8"
        transform="rotate(35 8 8)"
        stroke="currentColor"
        strokeWidth="1.25"
        opacity="0.7"
      />
      <circle cx="8" cy="8" r="1.4" fill="currentColor" />
    </svg>
  );
}

export function HeadToHeadBadge({
  player1,
  player2,
  gameType,
  compact = false,
}: HeadToHeadBadgeProps) {
  const t = useTranslations("h2h");
  const requestKey =
    player1 && player2 && player1 !== player2
      ? `${player1}\0${player2}\0${gameType ?? ""}`
      : "";
  const [result, setResult] = useState<{
    key: string;
    data: H2HData | null;
    failed: boolean;
  } | null>(null);

  useEffect(() => {
    if (!requestKey) return;

    const controller = new AbortController();

    async function fetchH2H() {
      try {
        let url = `/api/matches/h2h?player1=${encodeURIComponent(player1)}&player2=${encodeURIComponent(player2)}`;
        if (gameType) url += `&gameType=${encodeURIComponent(gameType)}`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!controller.signal.aborted) {
          setResult({ key: requestKey, data: json, failed: false });
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        console.error("Error fetching H2H stats:", err);
        if (!controller.signal.aborted) {
          setResult({ key: requestKey, data: null, failed: true });
        }
      }
    }

    void fetchH2H();
    return () => {
      controller.abort();
    };
  }, [requestKey, player1, player2, gameType]);

  if (!requestKey) {
    return null;
  }

  const loading = result?.key !== requestKey;
  const data = loading ? null : result?.data ?? null;
  const failed = loading ? false : result?.failed ?? false;

  const sizeClass = compact
    ? "px-2.5 py-1 text-[11px]"
    : "px-3 py-1.5 text-xs";

  if (loading) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-full border border-border bg-surface font-mono tabular-nums text-foreground-muted ${sizeClass}`}
      >
        <span
          className="h-1.5 w-1.5 rounded-full bg-accent/70 motion-safe:animate-pulse"
          aria-hidden="true"
        />
        <span>{t("loading")}</span>
      </div>
    );
  }

  if (failed || !data) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-full border border-border bg-surface font-mono tabular-nums text-foreground-muted ${sizeClass}`}
      >
        <CrossedOrbitIcon className="text-foreground-muted" />
        <span>{t("unavailable", { name: player2 })}</span>
      </div>
    );
  }

  if (data.totalMatches === 0) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-full border border-border bg-surface text-foreground-secondary ${sizeClass}`}
      >
        <CrossedOrbitIcon className="text-accent" />
        <span>
          {t.rich("first", { name: player2, b: (c) => <strong className="font-semibold text-foreground">{c}</strong> })}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full border border-border bg-surface font-mono tabular-nums text-foreground ${sizeClass}`}
    >
      <CrossedOrbitIcon className="text-accent" />
      <span className="text-foreground-secondary">{t("label")}</span>
      <span className="font-bold text-accent">{t("wins", { count: data.player1.wins })}</span>
      <span className="text-foreground-muted">–</span>
      <span className="font-bold text-pen">{t("losses", { count: data.player2.wins })}</span>
      {data.draws > 0 && (
        <>
          <span className="text-foreground-muted">–</span>
          <span className="text-foreground-muted">{t("draws", { count: data.draws })}</span>
        </>
      )}
      <span className="text-foreground-muted">({data.player1.winRate}%)</span>
    </div>
  );
}
