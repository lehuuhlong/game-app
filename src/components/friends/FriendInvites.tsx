"use client";

/**
 * Room invitations from friends: a card per invitation with Join (opens the game with the room
 * code, src/components/shared/MatchLobby.tsx reads `?room=`) and Decline (tells the friend).
 * Top of the screen on phones (reward toasts use the bottom), bottom-left on larger screens.
 */

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { getGameById, getGameDisplayTitle } from "@/config/games";
import type { RoomInvite } from "@/types/socket";
import { FriendsIcon } from "@/components/progress";

export type ShownInvite = RoomInvite & { shownUntil: number };

export function inviteHref(gameType: string, roomId: string) {
  return `${getGameById(gameType)?.route ?? `/games/${gameType}`}?room=${encodeURIComponent(roomId)}`;
}

function InviteCard({
  invite,
  onAnswer,
  onExpire,
}: {
  invite: ShownInvite;
  onAnswer: (inv: ShownInvite, join: boolean) => void;
  onExpire: (id: string) => void;
}) {
  useEffect(() => {
    const t = setTimeout(() => onExpire(invite.inviteId), Math.max(0, invite.shownUntil - Date.now()));
    return () => clearTimeout(t);
  }, [invite.inviteId, invite.shownUntil, onExpire]);

  const title = getGameDisplayTitle(invite.gameType);
  return (
    <div
      role="alertdialog"
      aria-label={`Invitation from ${invite.from.username}`}
      className="pointer-events-auto flex w-full items-start gap-3 rounded-2xl border border-border bg-surface/95 p-3.5 shadow-surface-lg backdrop-blur webkit:backdrop-blur-none"
    >
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-accent">
        <FriendsIcon />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground-muted">Invitation</p>
        <p className="text-sm font-semibold text-foreground">
          <span className="break-all">{invite.from.username}</span> invites you to {title}
        </p>
        <p className="mt-0.5 text-xs text-foreground-secondary">
          Room <span className="font-mono tracking-wider">{invite.roomId}</span>
        </p>
        <div className="mt-2.5 flex gap-2">
          <Link
            href={inviteHref(invite.gameType, invite.roomId)}
            onClick={() => onAnswer(invite, true)}
            className="inline-flex h-9 items-center rounded-lg bg-cta px-3.5 text-[13px] font-semibold text-cta-foreground transition-colors hover:bg-cta-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            Join
          </Link>
          <button
            type="button"
            onClick={() => onAnswer(invite, false)}
            className="inline-flex h-9 items-center rounded-lg border border-border px-3.5 text-[13px] font-semibold text-foreground-secondary transition-colors hover:border-foreground-muted hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            Decline
          </button>
        </div>
      </div>
    </div>
  );
}

export function FriendInvites({
  invites,
  onAnswer,
  onExpire,
}: {
  invites: ShownInvite[];
  onAnswer: (inv: ShownInvite, join: boolean) => void;
  onExpire: (id: string) => void;
}) {
  const reduce = useReducedMotion();
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 top-20 z-[91] flex flex-col gap-2 sm:inset-x-auto sm:bottom-4 sm:left-4 sm:top-auto sm:w-[22rem]"
    >
      <AnimatePresence initial={false}>
        {invites.map((inv) => (
          <motion.div
            key={inv.inviteId}
            layout={!reduce}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
            transition={{ duration: reduce ? 0.01 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <InviteCard invite={inv} onAnswer={onAnswer} onExpire={onExpire} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
