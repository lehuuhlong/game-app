"use client";

/**
 * Room invitations from friends: a card per invitation with Join (opens the game with `?room=CODE`,
 * which the game's lobby joins through useRoomDeepLink in src/lib/roomDeepLink.ts) and Decline
 * (tells the friend).
 * Top of the screen on phones (reward toasts use the bottom), bottom-left on larger screens.
 */

import { useEffect } from "react";
import { Link } from "@/i18n/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { getGameById, getGameDisplayTitle } from "@/config/games";
import type { RoomInvite } from "@/types/socket";
import { FriendsIcon } from "@/components/progress";
import { useTranslations } from "next-intl";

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

  const t = useTranslations("friends.invite");
  const title = getGameDisplayTitle(invite.gameType);
  return (
    <div
      role="alertdialog"
      aria-label={t("label", { name: invite.from.username })}
      className="sticky-note taped drop-in pointer-events-auto relative flex w-full items-start gap-3 px-4 pb-4 pt-5 [--note-rot:-1deg] [--tape-w:56px]"
    >
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[1.5px] border-accent bg-paper text-accent">
        <FriendsIcon />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-hand text-[13px] font-bold uppercase tracking-[0.12em] text-pen">{t("heading")}</p>
        <p className="font-hand text-[17px] font-bold leading-snug">
          {t.rich("text", { name: invite.from.username, game: title, b: (c) => <span className="break-all">{c}</span> })}
        </p>
        <p className="mt-0.5 font-hand text-[14px] opacity-80">
          {t.rich("room", { code: invite.roomId, c: (c) => <span className="font-mono font-bold tracking-wider">{c}</span> })}
        </p>
        <div className="mt-3 flex gap-2">
          <Link
            href={inviteHref(invite.gameType, invite.roomId)}
            onClick={() => onAnswer(invite, true)}
            className="btn-ink h-9 min-h-9 rounded-[8px] px-3.5 text-[13px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {t("join")}
          </Link>
          <button
            type="button"
            onClick={() => onAnswer(invite, false)}
            className="btn-pencil h-9 min-h-9 rounded-[8px] border-[1.5px] px-3.5 text-[13px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {t("decline")}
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
