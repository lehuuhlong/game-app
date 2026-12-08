"use client";

/**
 * The signed-in player's name and avatar in the navbar. Hovering it (mouse), clicking or tapping
 * it, or pressing Enter / Space / ArrowDown on it opens a small menu with three separate entries:
 * Profile, Settings and Sign out. Arrow keys move through the entries, Escape closes the menu and
 * returns focus to the button, and leaving with the mouse closes it after a short grace period.
 */

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useAuth } from "@/components/auth";
import { CoinIcon, FlameIcon, FramedAvatar, useProgress } from "@/components/progress";
import { playerHref } from "@/components/profile/records";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
/** How long the menu stays open after the mouse leaves (lets the pointer cross the gap). */
const CLOSE_DELAY_MS = 220;

const ITEM = `flex min-h-11 w-full items-center gap-3 rounded-[8px] px-3 text-left text-[14px] font-semibold transition-colors duration-150 ${FOCUS}`;

function Stroke({ children }: { children: ReactNode }) {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export function AccountMenu() {
  const { user, logout } = useAuth();
  const { progress } = useProgress();
  const t = useTranslations("nav.account");
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const reduce = useReducedMotion();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Tracking the pathname where it was opened closes the menu on navigation.
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;

  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const show = () => {
    cancelClose();
    setOpenPath(pathname);
  };
  const hide = (refocus = false) => {
    cancelClose();
    setOpenPath(null);
    if (refocus) buttonRef.current?.focus();
  };
  const items = () => Array.from(rootRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpenPath(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  useEffect(() => cancelClose, []);

  if (!user) return null;

  const onButtonKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      show();
      requestAnimationFrame(() => items()[0]?.focus());
    }
  };

  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const list = items();
    const at = list.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") {
      e.preventDefault();
      hide(true);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      list[(at + step + list.length) % list.length]?.focus();
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      (e.key === "Home" ? list[0] : list[list.length - 1])?.focus();
    } else if (e.key === "Tab") {
      hide();
    }
  };

  const signOut = () => {
    hide();
    logout();
    router.push("/");
  };

  const level = progress?.level;

  return (
    <div
      ref={rootRef}
      className="relative"
      onPointerEnter={(e) => e.pointerType === "mouse" && show()}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        cancelClose();
        closeTimer.current = setTimeout(() => setOpenPath(null), CLOSE_DELAY_MS);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={t("button", { name: user.username })}
        onClick={() => (open ? hide() : show())}
        onKeyDown={onButtonKey}
        title={user.username}
        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform duration-200 hover:-rotate-3 ${FOCUS}`}
      >
        {/* The avatar alone keeps the bar light; the name, level and coins head the menu. */}
        <FramedAvatar frameId={progress?.cosmetics.frame} avatarUrl={user.avatarUrl} username={user.username} size={40} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            role="menu"
            aria-label={t("label")}
            onKeyDown={onMenuKey}
            initial={reduce ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: reduce ? 0.01 : 0.16, ease: [0.16, 1, 0.3, 1] }}
            // The padding-top bridges the gap under the button so the hover never drops.
            className="absolute right-0 top-full z-[60] w-[15.5rem] pt-2"
          >
            <div className="sheet rounded-[10px] border border-border p-1.5 shadow-surface-xl">
              <div className="border-b border-dashed border-border-hover px-3 pb-2.5 pt-2">
                <p className="truncate font-hand text-[17px] font-bold text-accent">{user.username}</p>
                {progress && typeof level === "number" && (
                  <p className="mt-0.5 flex items-center gap-3 text-[13px] font-semibold tabular-nums text-foreground-secondary">
                    <span className="font-hand font-bold text-pen">{t("level", { level })}</span>
                    <span className="inline-flex items-center gap-1 font-mono">
                      <CoinIcon size={13} className="text-[#c48a0c]" />
                      {progress.coins.toLocaleString("en-US")}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono">
                      <FlameIcon size={13} className={progress.checkIn.checkedInToday ? "text-pen" : "text-foreground-muted"} />
                      {progress.checkIn.streak}
                    </span>
                  </p>
                )}
              </div>
              <div className="py-1.5">
                <Link
                  role="menuitem"
                  href={playerHref(user.username)}
                  onClick={() => hide()}
                  className={`${ITEM} text-foreground hover:bg-[rgb(255_219_51/0.34)] focus-visible:bg-[rgb(255_219_51/0.34)]`}
                >
                  <span className="text-accent">
                    <Stroke>
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
                    </Stroke>
                  </span>
                  {t("profile")}
                </Link>
                <Link
                  role="menuitem"
                  href="/settings"
                  onClick={() => hide()}
                  className={`${ITEM} text-foreground hover:bg-[rgb(255_219_51/0.34)] focus-visible:bg-[rgb(255_219_51/0.34)]`}
                >
                  <span className="text-accent">
                    <Stroke>
                      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
                      <circle cx="16" cy="7" r="2" />
                      <circle cx="10" cy="17" r="2" />
                    </Stroke>
                  </span>
                  {t("settings")}
                </Link>
              </div>
              <div className="border-t border-dashed border-border-hover pt-1.5">
                <button
                  role="menuitem"
                  type="button"
                  onClick={signOut}
                  className={`${ITEM} text-pen hover:bg-pen-light focus-visible:bg-pen-light`}
                >
                  <Stroke>
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <path d="m16 17 5-5-5-5M21 12H9" />
                  </Stroke>
                  {t("signOut")}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
