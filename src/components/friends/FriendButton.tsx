"use client";

/**
 * Profile action for another player: Add friend → Request sent (cancel) / Accept request →
 * Friends (remove). Wall surface buttons (player pages sit on the Wall).
 */

import { useState } from "react";
import { BTN_SMALL } from "@/components/wall/ui";
import { FriendsIcon } from "@/components/progress";
import { useFriends } from "./FriendsProvider";

export function FriendButton({ userId, username }: { userId: string; username: string }) {
  const { lists, relationOf, request, accept, remove } = useFriends();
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
        Add friend
      </button>
    );
  } else if (relation === "incoming") {
    button = (
      <button type="button" className={BTN_SMALL} disabled={busy} onClick={() => run(() => accept(userId))}>
        <FriendsIcon size={14} />
        Accept friend request
      </button>
    );
  } else if (relation === "outgoing") {
    button = (
      <button type="button" className={BTN_SMALL} disabled={busy} onClick={() => run(() => remove(userId))} title="Cancel the request">
        <FriendsIcon size={14} />
        Request sent · Cancel
      </button>
    );
  } else if (confirmRemove) {
    button = (
      <>
        <button
          type="button"
          className={`${BTN_SMALL} hover:!border-genre-arcade/60 hover:!text-genre-arcade`}
          disabled={busy}
          onClick={() => run(() => remove(userId))}
        >
          Remove {username} from friends?
        </button>
        <button type="button" className={BTN_SMALL} onClick={() => setConfirmRemove(false)}>
          Keep
        </button>
      </>
    );
  } else {
    button = (
      <button type="button" className={BTN_SMALL} onClick={() => setConfirmRemove(true)} aria-label={`Friends with ${username}. Remove?`}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
        Friends
      </button>
    );
  }

  return (
    <>
      {button}
      {error && (
        <span role="alert" className="self-center text-[13px] text-genre-arcade">
          {error}
        </span>
      )}
    </>
  );
}
