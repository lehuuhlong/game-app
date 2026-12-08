"use client";

/**
 * Profile action for another player: Add friend → Request sent (cancel) / Accept request →
 * Friends (remove). Wall surface buttons (player pages sit on the Wall).
 */

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useErrorText } from "@/i18n/errorText";
import { BTN_SMALL } from "@/components/wall/ui";
import { FriendsIcon } from "@/components/progress";
import { useFriends } from "./FriendsProvider";

export function FriendButton({ userId, username }: { userId: string; username: string }) {
  const { lists, relationOf, request, accept, remove, openChat, unread } = useFriends();
  const t = useTranslations("friends.button");
  const errorText = useErrorText();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const relation = relationOf(userId);

  if (!lists || relation === "self") return null;

  const run = async (fn: () => Promise<{ error?: string }>) => {
    setBusy(true);
    setError(null);
    const r = await fn();
    setBusy(false);
    setConfirmRemove(false);
    if (r.error) setError(r.error);
  };

  let button;
  if (relation === "none") {
    button = (
      <button type="button" className={BTN_SMALL} disabled={busy} onClick={() => run(() => request(username))}>
        <FriendsIcon size={14} />
        {t("add")}
      </button>
    );
  } else if (relation === "incoming") {
    button = (
      <button type="button" className={BTN_SMALL} disabled={busy} onClick={() => run(() => accept(userId))}>
        <FriendsIcon size={14} />
        {t("accept")}
      </button>
    );
  } else if (relation === "outgoing") {
    button = (
      <button type="button" className={BTN_SMALL} disabled={busy} onClick={() => run(() => remove(userId))} title={t("cancelTitle")}>
        <FriendsIcon size={14} />
        {t("sent")}
      </button>
    );
  } else if (confirmRemove) {
    button = (
      <>
        <button
          type="button"
          className={`${BTN_SMALL} !border-pen !text-pen hover:!bg-pen-light`}
          disabled={busy}
          onClick={() => run(() => remove(userId))}
        >
          {t("confirmRemove", { name: username })}
        </button>
        <button type="button" className={BTN_SMALL} onClick={() => setConfirmRemove(false)}>
          {t("keep")}
        </button>
      </>
    );
  } else {
    const waiting = unread[userId] ?? 0;
    button = (
      <>
        <button type="button" className={BTN_SMALL} onClick={() => openChat(userId)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 5.5h16v10H10l-4.5 3.5v-3.5H4z" />
          </svg>
          {t("message")}
          {waiting > 0 && <span className="font-mono text-[12px] font-bold tabular-nums text-pen">{waiting > 9 ? "9+" : waiting}</span>}
        </button>
        <button type="button" className={BTN_SMALL} onClick={() => setConfirmRemove(true)} aria-label={t("friendsLabel", { name: username })}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
          {t("friends")}
        </button>
      </>
    );
  }

  return (
    <>
      {button}
      {error && (
        <span role="alert" className="self-center font-hand text-[14px] font-bold text-pen">
          {errorText(error)}
        </span>
      )}
    </>
  );
}
