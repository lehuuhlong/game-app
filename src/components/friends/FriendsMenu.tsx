"use client";

/**
 * Navbar friends button (signed-in players): a badge with the number of requests waiting, and
 * a popover with the compact friends list. While the player waits in their own room, a chip at
 * the bottom of the screen offers to invite online friends (it opens the same popover).
 */

import { useEffect, useId, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { usePathname } from "@/i18n/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useAuth } from "@/components/auth";
import { FriendsIcon } from "@/components/progress";
import { useFriends } from "./FriendsProvider";
import { FriendsPanel } from "./FriendsPanel";
import { useTranslations } from "next-intl";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Opens the popover from anywhere (the invite chip). */
const OPEN_EVENT = "gp:open-friends";

export function FriendsMenu() {
  const { user } = useAuth();
  const { lists, unread } = useFriends();
  const t = useTranslations("friends.menu");
  const pathname = usePathname() ?? "/";
  // Tracking the pathname where it was opened closes the popover on navigation.
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const reduce = useReducedMotion();
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onOpen = () => setOpenPath(pathname);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenPath(null);
        buttonRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpenPath(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  if (!user) return null;
  const waiting = lists?.incoming.length ?? 0;
  const messages = Object.values(unread).reduce((a, b) => a + b, 0);
  const badge = waiting + messages;
  const label = [waiting ? t("buttonWaiting", { count: waiting }) : t("title"), messages ? t("unread", { count: messages }) : ""]
    .filter(Boolean)
    .join(", ");

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpenPath(open ? null : pathname)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={label}
        title={t("title")}
        className={`relative flex h-11 w-11 items-center justify-center rounded-[10px] border border-border bg-surface text-accent shadow-surface-sm transition-colors hover:border-accent ${FOCUS}`}
      >
        <FriendsIcon size={18} />
        {badge > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-pen px-1 text-[10px] font-bold tabular-nums text-white"
          >
            {badge > 9 ? "9+" : badge}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            role="dialog"
            aria-label={t("title")}
            initial={reduce ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: reduce ? 0.01 : 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-3 top-[4.5rem] z-[60] rounded-[12px] border border-border bg-surface p-4 text-left shadow-surface-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+0.5rem)] sm:w-[23rem]"
          >
            <FriendsPanel compact />
            <div className="mt-3 border-t border-border pt-3">
              <Link
                href="/friends"
                onClick={() => setOpenPath(null)}
                className={`inline-flex items-center gap-1.5 rounded font-hand text-[14px] font-bold text-accent hover:text-accent-hover ${FOCUS}`}
              >
                {t("manage")}
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** "Invite friends" while the player waits alone in their room and a friend is online. */
export function InviteFriendsChip() {
  const { self, presence, live, lists } = useFriends();
  const t = useTranslations("friends.menu");
  const reduce = useReducedMotion();
  const room = self?.room;
  const online = lists ? lists.friends.filter((f) => presence[f.userId]?.online).length : 0;
  const show = live && room?.status === "waiting" && room.players < room.maxPlayers && online > 0;

  return (
    <AnimatePresence>
      {show && (
        <motion.button
          key="invite-chip"
          type="button"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
          transition={{ duration: reduce ? 0.01 : 0.2 }}
          onClick={() => {
            window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
            window.dispatchEvent(new Event(OPEN_EVENT));
          }}
          className={`fixed bottom-4 left-1/2 z-[80] inline-flex h-11 -translate-x-1/2 items-center gap-2 rounded-full border-2 border-accent bg-surface px-4 text-sm font-bold text-accent shadow-surface-lg transition-colors hover:bg-[var(--accent-light)] sm:left-4 sm:translate-x-0 ${FOCUS}`}
        >
          <FriendsIcon />
          {t("invite")}
          <span className="font-hand text-[14px] tabular-nums text-pen">{t("online", { count: online })}</span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
