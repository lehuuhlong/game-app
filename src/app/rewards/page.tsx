"use client";

import { Suspense, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth, LoginModal } from "@/components/auth";
import { useProgress, FramedAvatar, LockIcon, eventNeedsAttention, weeklyPrizeWaiting } from "@/components/progress";
import { useSeasonal } from "@/components/seasonal";
import { TodayTab } from "@/components/rewards/TodayTab";
import { AchievementsTab, EventTab, SeasonTab, ShopTab } from "@/components/rewards/OtherTabs";
import { BTN, BTN_GHOST, Bar, CARD, Coins, LABEL } from "@/components/rewards/ui";
import { SegmentPill } from "@/components/wall/Segment";
import { HEADING, SEGMENTS, segment } from "@/components/wall/ui";
import { Squiggle } from "@/components/notebook/doodles";

const TABS = [
  { id: "today", label: "Today" },
  { id: "achievements", label: "Achievements" },
  { id: "season", label: "Season" },
  { id: "event", label: "Event" },
  { id: "shop", label: "Shop" },
] as const;
type TabId = (typeof TABS)[number]["id"];

/** The page on the notebook, with room for taped notes to hang over the edges. */
function Shell({ children }: { children: ReactNode }) {
  return <div className="relative min-h-screen overflow-x-clip">{children}</div>;
}

/** Kicker + hand-lettered title with a highlighter squiggle under it. */
function Title() {
  return (
    <div>
      <p className="font-hand text-base font-bold uppercase tracking-[0.14em] text-pen">Sticker book</p>
      <h1 className={`${HEADING} relative inline-block text-[clamp(2.4rem,5vw,3.4rem)] leading-none`}>
        Rewards
        <Squiggle className="absolute -bottom-3 left-0 h-3 w-full text-highlighter" draw={false} />
      </h1>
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

  if (!isLoading && !user) {
    return (
      <Shell>
        <div className="mx-auto max-w-xl px-4 py-20 text-center sm:py-24">
          <div className="flex justify-center text-left">
            <Title />
          </div>
          <div className="sticky-note taped mx-auto mt-12 max-w-md px-6 pb-6 pt-7 [--note-rot:-1.2deg]">
            <p className="font-hand text-[19px] font-bold leading-snug text-[#2b2614]">
              Sign in to check in every day, finish quests, unlock achievements, climb the season pass and join seasonal events.
            </p>
            <button type="button" className={`${BTN} mt-6 h-11 px-6 text-[14px]`} onClick={() => setShowLogin(true)}>
              Sign in
            </button>
          </div>
          {showLogin && <LoginModal allowClose onClose={() => setShowLogin(false)} onSuccess={() => setShowLogin(false)} />}
        </div>
      </Shell>
    );
  }

  if (!progress) {
    return (
      <Shell>
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        {error ? (
          <div className={`${CARD} p-6 text-center`}>
            <p className="font-hand text-[17px] font-bold text-pen">{error}</p>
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
      </Shell>
    );
  }

  const setTab = (id: TabId) => router.replace(id === "today" ? "/rewards" : `/rewards?tab=${id}`, { scroll: false });

  return (
    <Shell>
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-6">
        <Title />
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
              {/* The highlighter swipe slides between tabs (DESIGN.md "Sliding indicators") */}
              {tab === t.id && <SegmentPill id="rewards-tab" />}
              <span className="relative">
                {t.label}
                {((t.id === "event" && eventNeedsAttention(progress)) || (t.id === "today" && weeklyPrizeWaiting(progress))) && <span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-pen align-middle" aria-hidden="true" />}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* The player's name card: frame, title, level stamp and XP toward the next level. */}
      <header className={`${CARD} taped-corners mt-9 flex flex-col gap-6 p-5 sm:p-6 md:flex-row md:items-center`}>
        <div className="flex items-center gap-4">
          <FramedAvatar frameId={progress.cosmetics.frame} avatarUrl={user?.avatarUrl} username={user?.username ?? "?"} size={68} />
          <div>
            <p className="font-hand text-[26px] font-bold leading-tight text-accent">{user?.username}</p>
            <p className={`mt-0.5 ${LABEL}`}>
              {progress.cosmetics.title ? progress.cosmetics.owned.find((c) => c?.id === progress.cosmetics.title)?.name : "No title equipped"}
            </p>
          </div>
        </div>
        <div className="flex flex-1 items-center gap-5">
          <span className="stamp h-[4.5rem] w-[4.5rem] shrink-0 text-[13px] [--stamp-rot:-8deg]" aria-label={`Level ${progress.level}`}>
            <span aria-hidden="true">
              Lv
              <span className="block text-[26px] leading-none">{progress.level}</span>
            </span>
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3">
              <p className={LABEL}>Next level</p>
              <p className="font-mono text-[12px] font-semibold tabular-nums text-foreground-muted">
                {progress.xpNeed ? `${progress.xpInto}/${progress.xpNeed} XP` : "Max level"}
              </p>
            </div>
            <Bar value={progress.xpInto} max={progress.xpNeed || 1} className="mt-2" />
          </div>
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
        <p className="sticky-note mt-5 flex items-start gap-2.5 px-4 py-3 text-[14px] font-semibold [--note-color:var(--sticky-pink)] [--note-rot:-0.4deg]">
          <LockIcon size={15} className="mt-0.5 shrink-0 text-pen" />
          Your account has no PIN yet, so anyone who types your username can spend your coins. Set a 4-digit PIN to keep your rewards safe.
        </p>
      )}

      {theme && (
        <div className="mt-4 flex justify-end">
          <label className="flex min-h-10 cursor-pointer items-center gap-2 font-hand text-[15px] text-foreground-secondary">
            <input type="checkbox" checked={effects} onChange={(e) => setEffects(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
            Holiday effects
          </label>
        </div>
      )}

      <div role="tabpanel" className="mt-10">
        {tab === "today" && <TodayTab p={progress} />}
        {tab === "achievements" && <AchievementsTab p={progress} />}
        {tab === "season" && <SeasonTab p={progress} />}
        {tab === "event" && <EventTab p={progress} />}
        {tab === "shop" && <ShopTab p={progress} />}
      </div>
    </div>
    </Shell>
  );
}

export default function RewardsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <RewardsInner />
    </Suspense>
  );
}
