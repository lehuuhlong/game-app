"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useAuth, LoginModal } from "@/components/auth";
import { PlayerProfileModal } from "@/components/leaderboard/PlayerProfileModal";
import { BrandMark } from "./BrandMark";
import { getNewGames } from "@/config/games";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/games", label: "Games" },
  { href: "/leaderboard", label: "Leaderboard" },
];

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400";

// Games still wearing the "New" badge; the Games link carries a marker while any exist.
const NEW_COUNT = getNewGames().length;

function NewMarker({ inline = false }: { inline?: boolean }) {
  if (NEW_COUNT === 0) return null;
  return inline ? (
    <span className="ml-auto mr-3 rounded-full bg-cta px-2.5 py-0.5 font-mono text-[10px] tabular-nums tracking-[0.12em] text-cta-foreground">
      {NEW_COUNT} new
    </span>
  ) : (
    <span className="absolute right-2 top-1.5 flex h-1.5 w-1.5" aria-hidden="true">
      <span className="absolute inset-0 rounded-full bg-blue-300/70 motion-safe:animate-ping" />
      <span className="relative h-1.5 w-1.5 rounded-full bg-blue-300" />
    </span>
  );
}

function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const reduce = useReducedMotion();

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#03050b]/80 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-6">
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
                  className={`relative px-5 py-2 font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.32em] [font-stretch:112%] transition-colors duration-200 ${FOCUS} ${
                    active ? "text-amber-200" : "text-slate-400 hover:text-slate-100"
                  }`}
                >
                  {link.label}
                  {link.href === "/games" && NEW_COUNT > 0 && (
                    <>
                      <span className="sr-only"> ({NEW_COUNT} new)</span>
                      <NewMarker />
                    </>
                  )}
                  {active && (
                    <motion.span
                      layoutId="nav-indicator"
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-x-5 -bottom-[17px] h-px bg-gradient-to-r from-transparent via-amber-300 to-transparent"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <UserMenu />

            <button
              type="button"
              className={`flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-slate-300 transition-colors hover:border-white/35 hover:text-white md:hidden ${FOCUS}`}
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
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

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-white/[0.08] md:hidden"
          >
            <nav aria-label="Main" className="flex flex-col px-4 py-2">
              {navLinks.map((link) => {
                const active = isActivePath(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center justify-between border-b border-white/[0.06] py-4 font-[family-name:var(--font-display)] text-xs uppercase tracking-[0.3em] last:border-b-0 ${FOCUS} ${
                      active ? "text-amber-200" : "text-slate-400"
                    }`}
                  >
                    {link.label}
                    {link.href === "/games" && <NewMarker inline />}
                    {active && <span className="h-1.5 w-1.5 rounded-full bg-amber-300" aria-hidden="true" />}
                  </Link>
                );
              })}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

// ── Avatar Component ──────────────────────────────────────────────
function UserAvatar({
  avatarUrl,
  initial,
  size = "md",
}: {
  avatarUrl: string | null;
  initial: string;
  size?: "sm" | "md";
}) {
  const dim = size === "sm" ? "h-7 w-7 text-xs" : "h-10 w-10 text-sm";
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt="Avatar"
        className={`${dim} rounded-full border border-white/25 object-cover`}
      />
    );
  }
  return (
    <div
      className={`${dim} flex items-center justify-center rounded-full border border-white/25 font-[family-name:var(--font-display)] font-light text-slate-100`}
    >
      {initial}
    </div>
  );
}

// ── UserMenu ──────────────────────────────────────────────────────
function UserMenu() {
  const { user } = useAuth();
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Not logged in
  if (!user) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowLoginModal(true)}
          className={`inline-flex h-10 items-center gap-3 rounded-full border border-transparent px-1.5 sm:border-white/20 sm:pl-5 sm:pr-2 text-slate-200 transition-colors duration-200 hover:text-white sm:hover:border-white/45 ${FOCUS}`}
          title="Log in or choose a username"
        >
          <span className="hidden font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.3em] [font-stretch:112%] sm:inline">
            Sign in
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 sm:h-7 sm:w-7" aria-hidden="true">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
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

  const initial = user.username[0]?.toUpperCase() || "?";

  return (
    <>
      <button
        type="button"
        onClick={() => setShowProfileModal(true)}
        className={`flex items-center gap-3 rounded-full transition-colors duration-200 hover:text-white ${FOCUS}`}
        title={`${user.username} - View profile, stats & history`}
        aria-label="User profile and stats"
      >
        <span className="hidden max-w-[10rem] truncate font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.24em] text-slate-300 sm:inline">
          {user.username}
        </span>
        <UserAvatar avatarUrl={user.avatarUrl} initial={initial} />
      </button>

      <AnimatePresence>
        {showProfileModal && (
          <PlayerProfileModal
            username={user.username}
            onClose={() => setShowProfileModal(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
