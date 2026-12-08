"use client";

import { Link } from "@/i18n/navigation";
import { usePathname } from "@/i18n/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useAuth, LoginModal } from "@/components/auth";
import { playerHref } from "@/components/profile/records";
import { getNewGames } from "@/config/games";
import { BrandMark } from "./BrandMark";
import { useProgress, CoinIcon, FlameIcon, FramedAvatar, eventNeedsAttention, weeklyPrizeWaiting } from "@/components/progress";
import { useSeasonal, EventStrip } from "@/components/seasonal";
import { FriendsMenu } from "@/components/friends";
import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "./LanguageSwitcher";

const navLinks = [
  { href: "/", key: "home" },
  { href: "/games", key: "games" },
  { href: "/daily", key: "daily" },
  { href: "/weekly", key: "weekly" },
  { href: "/leaderboard", key: "leaderboard" },
  { href: "/rewards", key: "rewards" },
] as const;

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Red-pen "+3" written next to Games while new games are fresh. */
function NewMarker({ count, inline = false }: { count: number; inline?: boolean }) {
  const t = useTranslations("nav");
  if (count === 0) return null;
  return inline ? (
    <span className="ml-auto mr-1 font-hand text-sm font-bold text-pen">{t("newInline", { count })}</span>
  ) : (
    <span className="ml-1 -translate-y-1.5 font-hand text-xs font-bold text-pen" aria-hidden="true">
      +{count}
    </span>
  );
}

function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function isArenaRoute(pathname: string) {
  return /^\/games\/.+/.test(pathname);
}

export function Navbar() {
  const pathname = usePathname() ?? "/";
  const isArena = isArenaRoute(pathname);
  const t = useTranslations("nav");

  // Tracking the pathname where the drawer was opened closes it automatically on navigation
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const mobileOpen = drawerPath === pathname;

  const reduce = useReducedMotion();

  const headerRef = useRef<HTMLElement>(null);
  const { theme } = useSeasonal();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileMenuId = useId();

  // Compute new games dynamically so it never freezes across UTC day boundaries
  const newCount = useMemo(() => getNewGames().length, []);

  // Escape and outside-click close for mobile drawer
  useEffect(() => {
    if (!mobileOpen) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerPath(null);
        menuButtonRef.current?.focus();
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setDrawerPath(null);
      }
    };

    document.addEventListener("keydown", handleKey);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [mobileOpen]);

  return (
    <header ref={headerRef} className="sticky top-0 z-50 border-b border-border bg-paper">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3 sm:gap-6">
          <BrandMark />

          {/* Desktop nav: the active page sits on a highlighter swipe that slides between items */}
          <nav aria-label={t("mainLabel")} className="hidden items-center gap-0.5 lg:flex">
            {navLinks.map((link) => {
              const active = isActivePath(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative isolate inline-flex min-h-11 items-center rounded-md px-3.5 font-hand text-[17px] font-semibold transition-colors duration-200 ${FOCUS} ${
                    active ? "text-accent" : "text-foreground-secondary hover:text-accent"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-indicator"
                      aria-hidden="true"
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-x-2 bottom-[13px] -z-10 h-[10px] -skew-x-12 rounded-[3px] bg-highlighter"
                    />
                  )}
                  <span>{t(link.key)}</span>
                  {link.href === "/rewards" && <RewardsDot />}
                  {link.href === "/games" && newCount > 0 && (
                    <>
                      <span className="sr-only"> {t("newSr", { count: newCount })}</span>
                      <NewMarker count={newCount} />
                    </>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <RewardsChip />

            <LanguageSwitcher className="hidden lg:block" />

            <FriendsMenu />

            <UserMenu />

            <button
              ref={menuButtonRef}
              type="button"
              className={`flex h-11 w-11 items-center justify-center rounded-[10px] border border-border bg-surface text-accent shadow-surface-sm transition-colors hover:border-accent lg:hidden ${FOCUS}`}
              onClick={() => setDrawerPath(mobileOpen ? null : pathname)}
              aria-label={mobileOpen ? t("closeMenu") : t("openMenu")}
              aria-expanded={mobileOpen}
              aria-controls={mobileMenuId}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                {mobileOpen ? (
                  <>
                    <path d="M6.5 6.2c3.6 3.7 7.4 7.6 11.2 11.4" />
                    <path d="M17.6 6.4c-3.9 3.6-7.6 7.4-11.3 11.2" />
                  </>
                ) : (
                  <>
                    <path d="M4 7.5c5.4-.6 10.8-.4 16 .2" />
                    <path d="M4 12.2c5.2.4 10.6-.3 16-.1" />
                    <path d="M4 16.8c5.4-.4 10.8.3 16-.2" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu: a sheet torn off the pad under the bar, animated with opacity + transform
          only, so opening it never re-lays out or repaints the page beneath. */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id={mobileMenuId}
            initial={reduce ? false : { opacity: 0, y: -10, rotate: -0.6 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: reduce ? 0.01 : 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-x-2 top-[calc(100%+6px)] rounded-[12px] border border-border bg-surface shadow-surface-xl lg:hidden"
          >
            <nav aria-label={t("mobileLabel")} className="flex flex-col px-4 py-2">
              {navLinks.map((link) => {
                const active = isActivePath(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setDrawerPath(null)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-12 items-center border-b border-dashed border-border py-2 font-hand text-xl font-semibold last:border-b-0 ${FOCUS} ${
                      active ? "text-accent" : "text-foreground-secondary"
                    }`}
                  >
                    <span className={active ? "hl" : undefined}>{t(link.key)}</span>
                    {link.href === "/games" && <NewMarker count={newCount} inline />}
                    {link.href === "/rewards" && <RewardsDot />}
                  </Link>
                );
              })}
            </nav>
            <LanguageSwitcher variant="list" className="border-t border-dashed border-border px-2 py-1" />
            <MobileRewardsRow onNavigate={() => setDrawerPath(null)} />
          </motion.div>
        )}
      </AnimatePresence>

      {theme && !isArena && <EventStrip theme={theme} />}
    </header>
  );
}

// ── Avatar Component ──────────────────────────────────────────────
function UserAvatar({
  avatarUrl,
  initial,
  username,
}: {
  avatarUrl: string | null;
  initial: string;
  username: string;
}) {
  const t = useTranslations("nav");
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={t("avatarAlt", { name: username })}
        className="h-9 w-9 rounded-full border-2 border-accent object-cover"
      />
    );
  }
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-accent bg-surface font-hand text-base font-bold text-accent">
      {initial}
    </div>
  );
}

// ── Rewards chip & claimable dot ─────────────────────────────────
function useClaimable() {
  const { progress } = useProgress();
  if (!progress) return false;
  return (
    progress.checkIn.canCheckIn ||
    progress.daily.items.some((q) => !q.claimed && q.progress >= q.target) ||
    progress.weekly.items.some((q) => !q.claimed && q.progress >= q.target) ||
    eventNeedsAttention(progress) ||
    weeklyPrizeWaiting(progress) ||
    progress.season.tier > progress.season.tiers.filter((t) => t.claimed).length
  );
}

function RewardsDot() {
  const claimable = useClaimable();
  const t = useTranslations("nav");
  if (!claimable) return null;
  return (
    <>
      <span className="sr-only"> {t("rewardsReadySr")}</span>
      <span className="relative ml-1.5 inline-flex h-2 w-2 -translate-y-1.5" aria-hidden="true">
        <span className="absolute inset-0 rounded-full bg-pen/60 motion-safe:animate-ping" />
        <span className="relative h-2 w-2 rounded-full bg-pen" />
      </span>
    </>
  );
}

function RewardsChip() {
  const { progress } = useProgress();
  const claimable = useClaimable();
  const t = useTranslations("nav");
  if (!progress) return null;
  const stats = { coins: progress.coins, streak: progress.checkIn.streak, level: progress.level };
  return (
    <Link
      href="/rewards"
      title={t("rewardsTitle", stats)}
      aria-label={claimable ? t("rewardsLabelReady", stats) : t("rewardsLabel", stats)}
      className={`relative hidden min-h-11 items-center gap-3 rounded-[10px] border border-border bg-surface px-3 text-sm font-semibold tabular-nums text-foreground shadow-surface-sm transition-colors hover:border-accent sm:inline-flex ${FOCUS}`}
    >
      <span className="inline-flex items-center gap-1">
        <CoinIcon size={15} className="text-[#c48a0c]" />
        {progress.coins.toLocaleString("en-US")}
      </span>
      <span className="inline-flex items-center gap-1">
        <FlameIcon size={15} className={progress.checkIn.checkedInToday ? "text-pen" : "text-foreground-muted"} />
        {progress.checkIn.streak}
      </span>
      <span className="hidden font-hand text-accent xl:inline">{t("level", { level: progress.level })}</span>
      {claimable && (
        <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-paper bg-pen" aria-hidden="true" />
      )}
    </Link>
  );
}

/** Coins, streak and level inside the mobile menu (the chip is hidden on small screens). */
function MobileRewardsRow({ onNavigate }: { onNavigate: () => void }) {
  const { progress } = useProgress();
  const t = useTranslations("nav");
  if (!progress) return null;
  return (
    <Link
      href="/rewards"
      onClick={onNavigate}
      className={`flex min-h-12 items-center gap-4 rounded-b-[12px] border-t border-border bg-background-secondary px-4 text-sm font-semibold tabular-nums text-foreground sm:hidden ${FOCUS}`}
    >
      <span className="inline-flex items-center gap-1.5">
        <CoinIcon size={16} className="text-[#c48a0c]" />
        {t("coins", { count: progress.coins })}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <FlameIcon size={16} className={progress.checkIn.checkedInToday ? "text-pen" : "text-foreground-muted"} />
        {t("streak", { count: progress.checkIn.streak })}
      </span>
      <span className="ml-auto font-hand text-accent">{t("level", { level: progress.level })}</span>
    </Link>
  );
}

// ── UserMenu ──────────────────────────────────────────────────────
function UserMenu() {
  const { user } = useAuth();
  const { progress } = useProgress();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const t = useTranslations("nav");

  if (!user) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowLoginModal(true)}
          aria-haspopup="dialog"
          className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-[10px] border-2 border-accent bg-surface px-2.5 font-hand text-base font-bold text-accent transition-colors hover:bg-accent-light sm:px-4 ${FOCUS}`}
          title={t("signInTitle")}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
            className="sm:hidden"
          >
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          <span className="sr-only sm:not-sr-only">{t("signIn")}</span>
        </button>

        {showLoginModal && (
          <LoginModal
            onClose={() => setShowLoginModal(false)}
            onSuccess={() => setShowLoginModal(false)}
          />
        )}
      </>
    );
  }

  const initial = Array.from(user.username)[0]?.toUpperCase() || "?";

  return (
    <Link
      href={playerHref(user.username)}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2.5 rounded-full px-1 text-foreground-secondary transition-colors duration-200 hover:text-accent ${FOCUS}`}
      title={t("profileTitle", { name: user.username })}
      aria-label={t("profileLabel", { name: user.username })}
    >
      <span className="hidden max-w-[9rem] truncate font-hand text-base font-semibold md:inline">
        {user.username}
      </span>
      {progress?.cosmetics.frame ? (
        <FramedAvatar frameId={progress.cosmetics.frame} avatarUrl={user.avatarUrl} username={user.username} size={40} />
      ) : (
        <UserAvatar avatarUrl={user.avatarUrl} initial={initial} username={user.username} />
      )}
    </Link>
  );
}
