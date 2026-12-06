"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useAuth, LoginModal } from "@/components/auth";
import { playerHref } from "@/components/profile/records";
import { getNewGames } from "@/config/games";
import { BrandMark } from "./BrandMark";
import { QuickJumpModal } from "./QuickJumpModal";
import { useProgress, CoinIcon, FlameIcon, FramedAvatar } from "@/components/progress";
import { useSeasonal, EventStrip } from "@/components/seasonal";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/games", label: "Games" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/rewards", label: "Rewards" },
];

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400";

function NewMarker({ count, inline = false }: { count: number; inline?: boolean }) {
  if (count === 0) return null;
  return inline ? (
    <span className="ml-auto mr-3 rounded-full bg-cta px-2.5 py-0.5 font-mono text-[11px] tabular-nums tracking-[0.12em] text-cta-foreground">
      {count} new
    </span>
  ) : (
    <span className="relative ml-2 inline-flex h-1.5 w-1.5 align-middle" aria-hidden="true">
      <span className="absolute inset-0 rounded-full bg-blue-300/70 motion-safe:animate-ping" />
      <span className="relative h-1.5 w-1.5 rounded-full bg-blue-300" />
    </span>
  );
}

function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function isArenaRoute(pathname: string) {
  return /^\/games\/.+/.test(pathname);
}

// The catalog, the leaderboard and player profiles sit on the "wall" surface.
function isWallRoute(pathname: string) {
  return pathname === "/games" || pathname === "/leaderboard" || pathname.startsWith("/players/");
}

export function Navbar() {
  const pathname = usePathname() ?? "/";
  const isArena = isArenaRoute(pathname);
  const isWall = isWallRoute(pathname);
  const surface = isArena ? "arena" : isWall ? "wall" : "observatory";

  // Tracking the pathname where the drawer was opened closes it automatically on navigation
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const mobileOpen = drawerPath === pathname;

  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const reduce = useReducedMotion();

  const headerRef = useRef<HTMLElement>(null);
  const { theme } = useSeasonal();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileMenuId = useId();

  // Compute new games dynamically so it never freezes across UTC day boundaries
  const newCount = useMemo(() => getNewGames().length, []);

  // Keep body data-surface synced so portal overlays & overscroll inherit the active surface tokens
  useEffect(() => {
    document.body.setAttribute("data-surface", surface);
  }, [surface]);

  // Global Cmd+K / Ctrl+K shortcut for QuickJumpModal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setDrawerPath(null);
        setQuickJumpOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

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
    <header
      ref={headerRef}
      data-surface={surface}
      className={`sticky top-0 z-50 border-b backdrop-blur-lg webkit:backdrop-blur-none transition-colors duration-200 ${
        isArena
          ? "border-border bg-[#050a18]/85"
          : isWall
            ? "border-wall-line bg-[#080a0f]/90"
            : "border-white/[0.08] bg-[#03050b]/85"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4 sm:gap-6">
          <BrandMark />

          {/* Desktop nav */}
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {navLinks.map((link) => {
              const active = isActivePath(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative inline-flex h-16 min-h-11 items-center px-5 font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.32em] [font-stretch:112%] transition-colors duration-200 ${FOCUS} ${
                    active ? "text-amber-200" : "text-slate-400 hover:text-slate-100"
                  }`}
                >
                  <span>{link.label}</span>
                  {link.href === "/rewards" && <RewardsDot />}
                  {link.href === "/games" && newCount > 0 && (
                    <>
                      <span className="sr-only"> ({newCount} new)</span>
                      <NewMarker count={newCount} />
                    </>
                  )}
                  {active && (
                    <motion.span
                      layoutId="nav-indicator"
                      transition={
                        reduce
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 380, damping: 32 }
                      }
                      className="absolute inset-x-5 bottom-0 h-px bg-gradient-to-r from-transparent via-amber-300 to-transparent"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Quick-Jump trigger (Cmd+K / Ctrl+K) */}
            <button
              type="button"
              onClick={() => {
                setDrawerPath(null);
                setQuickJumpOpen(true);
              }}
              aria-haspopup="dialog"
              aria-label="Quick jump to any game (Command+K)"
              title="Quick jump to any game (⌘K)"
              className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2.5 rounded-full border border-white/[0.14] bg-white/[0.02] px-2.5 text-slate-300 transition-colors duration-200 hover:border-white/35 hover:text-white sm:px-4 ${FOCUS}`}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="text-blue-300"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <span className="hidden font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.24em] [font-stretch:112%] sm:inline">
                Jump
              </span>
              <kbd className="hidden rounded border border-white/15 px-1.5 py-0.5 font-mono text-[11px] leading-none text-slate-400 lg:inline-block">
                ⌘K
              </kbd>
            </button>

            <RewardsChip />

            <UserMenu />

            <button
              ref={menuButtonRef}
              type="button"
              className={`flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-slate-300 transition-colors hover:border-white/35 hover:text-white md:hidden ${FOCUS}`}
              onClick={() => setDrawerPath(mobileOpen ? null : pathname)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls={mobileMenuId}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                aria-hidden="true"
              >
                {mobileOpen ? (
                  <>
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </>
                ) : (
                  <>
                    <line x1="4" y1="8" x2="20" y2="8" />
                    <line x1="4" y1="16" x2="20" y2="16" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu: an overlay under the bar, animated with opacity + transform only, so
          opening it never re-lays out or repaints the page beneath (animating the sticky
          header's height did, every frame, which stuttered on iOS Safari). */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id={mobileMenuId}
            initial={reduce ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: reduce ? 0.01 : 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute inset-x-0 top-full border-b shadow-[0_16px_32px_rgb(0_0_0/0.45)] md:hidden ${
              isArena
                ? "border-border bg-[#050a18]"
                : isWall
                  ? "border-wall-line bg-[#080a0f]"
                  : "border-white/[0.08] bg-[#03050b]"
            }`}
          >
            <nav aria-label="Mobile navigation" className="flex flex-col px-4 py-2">
              {navLinks.map((link) => {
                const active = isActivePath(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setDrawerPath(null)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center justify-between border-b border-white/[0.06] py-3 font-[family-name:var(--font-display)] text-xs uppercase tracking-[0.3em] [font-stretch:112%] last:border-b-0 ${FOCUS} ${
                      active ? "text-amber-200" : "text-slate-400 hover:text-slate-100"
                    }`}
                  >
                    <span>{link.label}</span>
                    {link.href === "/games" && <NewMarker count={newCount} inline />}
                    {link.href === "/rewards" && <RewardsDot />}
                    {active && (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-amber-300"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                );
              })}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      <QuickJumpModal
        open={quickJumpOpen}
        onClose={() => setQuickJumpOpen(false)}
      />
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
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={`${username} avatar`}
        className="h-9 w-9 rounded-full border border-white/25 object-cover"
      />
    );
  }
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 font-[family-name:var(--font-display)] text-sm font-light text-slate-100">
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
    (progress.event !== null && !progress.event.giftsOpened.includes(progress.event.day)) ||
    progress.season.tier > progress.season.tiers.filter((t) => t.claimed).length
  );
}

function RewardsDot() {
  const claimable = useClaimable();
  if (!claimable) return null;
  return (
    <>
      <span className="sr-only"> (rewards ready)</span>
      <span className="relative ml-2 inline-flex h-1.5 w-1.5 align-middle" aria-hidden="true">
        <span className="absolute inset-0 rounded-full bg-amber-300/70 motion-safe:animate-ping" />
        <span className="relative h-1.5 w-1.5 rounded-full bg-amber-300" />
      </span>
    </>
  );
}

function RewardsChip() {
  const { progress } = useProgress();
  const claimable = useClaimable();
  if (!progress) return null;
  return (
    <Link
      href="/rewards"
      title={`${progress.coins} coins · ${progress.checkIn.streak}-day streak · level ${progress.level}`}
      aria-label={`Rewards: ${progress.coins} coins, ${progress.checkIn.streak}-day streak, level ${progress.level}${claimable ? ", rewards ready" : ""}`}
      className={`relative hidden min-h-11 items-center gap-3 rounded-full border border-white/[0.14] px-3.5 font-mono text-xs tabular-nums text-slate-200 transition-colors hover:border-white/35 sm:inline-flex ${FOCUS}`}
    >
      <span className="inline-flex items-center gap-1 text-amber-200/90">
        <CoinIcon size={13} />
        {progress.coins.toLocaleString("en-US")}
      </span>
      <span className="inline-flex items-center gap-1 text-slate-300">
        <FlameIcon size={13} className={progress.checkIn.checkedInToday ? "text-orange-300/90" : "text-slate-500"} />
        {progress.checkIn.streak}
      </span>
      <span className="hidden text-slate-400 lg:inline">Lv {progress.level}</span>
      {claimable && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#03050b] bg-amber-300" aria-hidden="true" />}
    </Link>
  );
}

// ── UserMenu ──────────────────────────────────────────────────────
function UserMenu() {
  const { user } = useAuth();
  const { progress } = useProgress();
  const [showLoginModal, setShowLoginModal] = useState(false);

  if (!user) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowLoginModal(true)}
          aria-haspopup="dialog"
          className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2.5 rounded-full border border-transparent px-1 text-slate-200 transition-colors duration-200 hover:text-white sm:border-white/20 sm:pl-4 sm:pr-2 sm:hover:border-white/45 ${FOCUS}`}
          title="Log in or choose a username"
        >
          <span className="hidden font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.28em] [font-stretch:112%] sm:inline">
            Sign in
          </span>
          <span
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 sm:h-7 sm:w-7"
            aria-hidden="true"
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </span>
          <span className="sr-only sm:hidden">Sign in</span>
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
      className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-3 rounded-full px-1 transition-colors duration-200 hover:text-white ${FOCUS}`}
      title={`${user.username} - View profile, stats & history`}
      aria-label={`${user.username} — View profile and stats`}
    >
      <span className="hidden max-w-[10rem] truncate font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.24em] [font-stretch:112%] text-slate-300 sm:inline">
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
