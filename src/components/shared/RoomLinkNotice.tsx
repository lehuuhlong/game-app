"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { RoomLink } from "@/hooks/useRoomLink";
import { ROOM_GONE_MESSAGE } from "@/hooks/useRoomLink";
import { useErrorText } from "@/i18n/errorText";

const BOX = "rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-3 py-2 text-center font-hand text-[15px] font-bold text-pen";

/** "Connection lost" for this player, or the opponent's reconnect countdown. */
export function RoomLinkNotice({ link, className = "" }: { link: Pick<RoomLink, "lost" | "away" | "gone">; className?: string }) {
  const tr = useTranslations("play.room");
  const errorText = useErrorText();
  const [now, setNow] = useState(() => Date.now());
  const away = link.away;
  useEffect(() => {
    if (!away) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [away]);

  if (link.gone) {
    return <p role="status" className={`${BOX} ${className}`}>{errorText(ROOM_GONE_MESSAGE)}</p>;
  }
  if (link.lost) {
    return <p role="status" className={`${BOX} ${className}`}>{tr("connectionLost")}</p>;
  }
  if (away) {
    const s = Math.max(0, Math.ceil((away.at + away.graceMs - now) / 1000));
    return <p role="status" className={`${BOX} ${className}`}>{tr("opponentAway", { s })}</p>;
  }
  return null;
}

/** "<name> wants a rematch" when the opponent asked first. */
export function RematchFromNote({ from }: { from: string | null }) {
  const tr = useTranslations("play.room");
  if (!from) return null;
  return <p role="status" className="text-center font-hand text-[15px] font-bold text-pen">{tr("rematchFrom", { name: from })}</p>;
}
