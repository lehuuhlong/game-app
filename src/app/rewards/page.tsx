"use client";

import { Suspense, useMemo, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth, LoginModal } from "@/components/auth";
import { useProgress, FramedAvatar, LockIcon, eventNeedsAttention } from "@/components/progress";
import { useSeasonal } from "@/components/seasonal";
import { TodayTab } from "@/components/rewards/TodayTab";
import { AchievementsTab, EventTab, SeasonTab, ShopTab } from "@/components/rewards/OtherTabs";
import { BTN, BTN_GHOST, Bar, CARD, Coins, LABEL } from "@/components/rewards/ui";
import { WallBackdrop } from "@/components/wall/Backdrop";
import { SegmentPill } from "@/components/wall/Segment";
import { HEADING, SEGMENTS, segment } from "@/components/wall/ui";

const TABS = [
  { id: "today", label: "Today" },
  { id: "achievements", label: "Achievements" },
  { id: "season", label: "Season" },
  { id: "event", label: "Event" },
  { id: "shop", label: "Shop" },
] as const;
type TabId = (typeof TABS)[number]["id"];

/** Art behind the page head when the player has no quest games to show. */
const DEFAULT_BACKDROP = ["pikachu", "minesweeper", "typecomet"];

/** The Wall surface shell shared with /games, /leaderboard and profiles: blue-black ground, blurred game art, glass cards. */
function WallShell({ backdrop, children }: { backdrop: string[]; children: ReactNode }) {
  return (
    <div data-surface="wall" className="relative isolate min-h-screen">
      <WallBackdrop ids={backdrop} />
      {children}
    </div>
  );
}

function RewardsInner() {
  const { user, isLoading } = useAuth();
  const { progress, error, refresh } = useProgress();
  const { theme, effects, setEffects } = useSeasonal();
  const params = useSearchParams();
  const router = useRouter();
  const [showLogin, setShowLogin] = useState(false);
  const tabParam = params.get("tab");
  const tab: TabId = TABS.some((t) => t.id === tabParam) ? (tabParam as TabId) : "today";

  // The backdrop is tinted by the art of today's quest games.
  const questGames = progress?.daily.items;
  const backdrop = useMemo(() => {
    const ids = Array.from(new Set((questGames ?? []).map((q) => q.game).filter((g): g is string => Boolean(g))));
    return ids.length > 0 ? ids : DEFAULT_BACKDROP;
  }, [questGames]);

  if (!isLoading && !user) {
    return (
      <WallShell backdrop={DEFAULT_BACKDROP}>
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className={`${HEADING} text-[clamp(2.25rem,5vw,3.25rem)] leading-none text-chalk`}>Rewards</h1>
        <p className="mt-4 text-sm leading-relaxed text-chalk-2">
          Sign in to check in every day, finish quests, unlock achievements, climb the season pass and join seasonal events.
        </p>
        <button type="button" className={`${BTN} mt-8`} onClick={() => setShowLogin(true)}>
          Sign in
        </button>
        {showLogin && <LoginModal allowClose onClose={() => setShowLogin(false)} onSuccess={() => setShowLogin(false)} />}
      </div>
      </WallShell>
    );
  }

  if (!progress) {
    return (
      <WallShell backdrop={DEFAULT_BACKDROP}>
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        {error ? (
          <div className={`${CARD} p-6 text-center`}>
            <p className="text-sm text-chalk-2">{error}</p>
            <button type="button" className={`${BTN_GHOST} mt-4`} onClick={() => void refresh()}>
              Try again
            </button>
          </div>
        ) : (
          <div className="space-y-4" aria-busy="true" aria-label="Loading rewards">
            <div className={`${CARD} h-32 animate-pulse motion-reduce:animate-none`} />
            <div className={`${CARD} h-72 animate-pulse motion-reduce:animate-none`} />
          </div>
        )}
      </div>
      </WallShell>
    );
  }

  const setTab = (id: TabId) => router.replace(id === "today" ? "/rewards" : `/rewards?tab=${id}`, { scroll: false });

  return (
    <WallShell backdrop={backdrop}>
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className={`${HEADING} text-[clamp(2.25rem,5vw,3.25rem)] leading-none text-chalk`}>Rewards</h1>
        <div role="tablist" aria-label="Rewards sections" className={`${SEGMENTS} max-w-full overflow-x-auto`}>
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`${segment(tab === t.id)} shrink-0`}
            >
              {/* The ink pill slides between tabs (DESIGN.md "Sliding indicators") */}
              {tab === t.id && <SegmentPill id="rewards-tab" />}
              <span className="relative">
                {t.label}
                {t.id === "event" && eventNeedsAttention(progress) && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ backgroundColor: "var(--event-accent, #8fb3d9)" }} aria-hidden="true" />}
              </span>
            </button>
          ))}
        </div>
      </div>

      <header className={`${CARD} mt-6 flex flex-col gap-6 p-5 sm:p-6 md:flex-row md:items-center`}>
        <div className="flex items-center gap-4">
          <FramedAvatar frameId={progress.cosmetics.frame} avatarUrl={user?.avatarUrl} username={user?.username ?? "?"} size={64} />
          <div>
            <p className="text-[22px] font-extrabold tracking-[-0.01em] text-chalk">{user?.username}</p>
            <p className={`mt-1 ${LABEL}`}>
              {progress.cosmetics.title ? progress.cosmetics.owned.find((c) => c?.id === progress.cosmetics.title)?.name : "No title equipped"}
            </p>
          </div>
        </div>
        <div className="flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <p className={LABEL}>Level</p>
            <p className="font-mono text-xs tabular-nums text-chalk-3">
              {progress.xpNeed ? `${progress.xpInto}/${progress.xpNeed} XP` : "Max level"}
            </p>
          </div>
          <p className="font-mono text-3xl tabular-nums text-chalk">{progress.level}</p>
          <Bar value={progress.xpInto} max={progress.xpNeed || 1} className="mt-2" />
        </div>
        <div className="flex flex-wrap items-center gap-3 md:flex-col md:items-end">
          <Coins n={progress.coins} className="text-lg" />
          {progress.hasPin ? (
            <button type="button" className={BTN_GHOST} onClick={() => window.dispatchEvent(new CustomEvent("openPinDialog"))}>
              <LockIcon size={14} /> Change PIN
            </button>
          ) : (
            <button type="button" className={BTN} onClick={() => window.dispatchEvent(new CustomEvent("openPinDialog"))}>
              <LockIcon size={14} /> Set a PIN
            </button>
          )}
        </div>
      </header>

      {!progress.hasPin && (
        <p className="wall-glass mt-3 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm text-chalk-2">
          <LockIcon size={14} className="mt-0.5 shrink-0 text-tape-gold" />
          Your account has no PIN yet, so anyone who types your username can spend your coins. Set a 4-digit PIN to keep your rewards safe.
        </p>
      )}

      {theme && (
        <div className="mt-4 flex justify-end">
          <label className="flex min-h-10 cursor-pointer items-center gap-2 text-xs text-chalk-3">
            <input type="checkbox" checked={effects} onChange={(e) => setEffects(e.target.checked)} className="h-4 w-4 accent-[var(--cta)]" />
            Holiday effects
          </label>
        </div>
      )}

      <div role="tabpanel" className="mt-8">
        {tab === "today" && <TodayTab p={progress} />}
        {tab === "achievements" && <AchievementsTab p={progress} />}
        {tab === "season" && <SeasonTab p={progress} />}
        {tab === "event" && <EventTab p={progress} />}
        {tab === "shop" && <ShopTab p={progress} />}
      </div>
    </div>
    </WallShell>
  );
}

export default function RewardsPage() {
  return (
    <Suspense fallback={<div data-surface="wall" className="min-h-screen" />}>
      <RewardsInner />
    </Suspense>
  );
}
