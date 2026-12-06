"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { useAuth, LoginModal } from "@/components/auth";
import { useProgress, FramedAvatar, LockIcon } from "@/components/progress";
import { useSeasonal } from "@/components/seasonal";
import { TodayTab } from "@/components/rewards/TodayTab";
import { AchievementsTab, EventTab, SeasonTab, ShopTab } from "@/components/rewards/OtherTabs";
import { BTN, BTN_GHOST, Bar, CARD, Coins, LABEL } from "@/components/rewards/ui";

const TABS = [
  { id: "today", label: "Today" },
  { id: "achievements", label: "Achievements" },
  { id: "season", label: "Season" },
  { id: "event", label: "Event" },
  { id: "shop", label: "Shop" },
] as const;
type TabId = (typeof TABS)[number]["id"];

function RewardsInner() {
  const { user, isLoading } = useAuth();
  const { progress, error, refresh } = useProgress();
  const { theme, effects, setEffects } = useSeasonal();
  const params = useSearchParams();
  const router = useRouter();
  const [showLogin, setShowLogin] = useState(false);
  const reduceMotion = useReducedMotion();
  const tabParam = params.get("tab");
  const tab: TabId = TABS.some((t) => t.id === tabParam) ? (tabParam as TabId) : "today";

  if (!isLoading && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-light tracking-[0.06em] text-white">Rewards</h1>
        <p className="mt-4 text-sm leading-relaxed text-slate-300">
          Sign in to check in every day, finish quests, unlock achievements, climb the season pass and join seasonal events.
        </p>
        <button type="button" className={`${BTN} mt-8`} onClick={() => setShowLogin(true)}>
          Sign in
        </button>
        {showLogin && <LoginModal allowClose onClose={() => setShowLogin(false)} onSuccess={() => setShowLogin(false)} />}
      </div>
    );
  }

  if (!progress) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        {error ? (
          <div className={`${CARD} p-6 text-center`}>
            <p className="text-sm text-slate-300">{error}</p>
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
    );
  }

  const setTab = (id: TabId) => router.replace(id === "today" ? "/rewards" : `/rewards?tab=${id}`, { scroll: false });

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6 lg:px-8">
      <header className={`${CARD} flex flex-col gap-6 p-5 sm:p-6 md:flex-row md:items-center`}>
        <div className="flex items-center gap-4">
          <FramedAvatar frameId={progress.cosmetics.frame} avatarUrl={user?.avatarUrl} username={user?.username ?? "?"} size={64} />
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-light tracking-[0.06em] text-white">{user?.username}</h1>
            <p className="mt-0.5 text-xs uppercase tracking-[0.18em] text-slate-400">
              {progress.cosmetics.title ? progress.cosmetics.owned.find((c) => c?.id === progress.cosmetics.title)?.name : "No title equipped"}
            </p>
          </div>
        </div>
        <div className="flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <p className={LABEL}>Level</p>
            <p className="font-mono text-xs tabular-nums text-slate-400">
              {progress.xpNeed ? `${progress.xpInto}/${progress.xpNeed} XP` : "Max level"}
            </p>
          </div>
          <p className="font-mono text-3xl tabular-nums text-white">{progress.level}</p>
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
        <p className="mt-3 rounded-xl border border-amber-300/25 bg-amber-300/[0.06] px-4 py-3 text-sm text-amber-100/90">
          Your account has no PIN yet, so anyone who types your username can spend your coins. Set a 4-digit PIN to keep your rewards safe.
        </p>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Rewards sections" className="flex gap-1 overflow-x-auto rounded-full border border-white/[0.08] p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`relative min-h-10 shrink-0 rounded-full px-4 text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
                tab === t.id ? "text-cta-foreground" : "text-slate-400 hover:text-white"
              }`}
            >
              {/* The active pill slides between tabs (shared layoutId; see DESIGN.md "Sliding indicators") */}
              {tab === t.id && (
                <motion.span
                  layoutId="rewards-tab-pill"
                  aria-hidden="true"
                  transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 40, mass: 0.9 }}
                  className="absolute inset-0 rounded-full bg-cta"
                />
              )}
              <span className="relative">
                {t.label}
                {t.id === "event" && progress.event && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ backgroundColor: "var(--event-accent, #8fb3d9)" }} aria-hidden="true" />}
              </span>
            </button>
          ))}
        </div>
        {theme && (
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-400">
            <input type="checkbox" checked={effects} onChange={(e) => setEffects(e.target.checked)} className="h-4 w-4 accent-[var(--cta)]" />
            Holiday effects
          </label>
        )}
      </div>

      <div role="tabpanel" className="mt-8">
        {tab === "today" && <TodayTab p={progress} />}
        {tab === "achievements" && <AchievementsTab p={progress} />}
        {tab === "season" && <SeasonTab p={progress} />}
        {tab === "event" && <EventTab p={progress} />}
        {tab === "shop" && <ShopTab p={progress} />}
      </div>
    </div>
  );
}

export default function RewardsPage() {
  return (
    <Suspense fallback={null}>
      <RewardsInner />
    </Suspense>
  );
}
