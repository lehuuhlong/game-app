"use client";

/**
 * The friends list: add by name, answer requests, see who is online and what they play, invite
 * online friends into your waiting room, join a friend's open room or watch their match.
 * `compact` is the navbar popover (no add-by-name form: that lives on the /friends page, the full version).
 */

import { useId, useMemo, useState, type FormEvent } from "react";
import { Link } from "@/i18n/navigation";
import { getGameDisplayTitle } from "@/config/games";
import { playerHref } from "@/components/profile/records";
import type { FriendPresence } from "@/types/socket";
import { useFriends, type FriendEntry } from "./FriendsProvider";
import { FOCUS, INPUT, LABEL } from "@/components/wall/ui";
import { inviteHref } from "./FriendInvites";
import { useTranslations } from "next-intl";
import { useErrorText } from "@/i18n/errorText";
import { FramedAvatar, PlayerBadges, PlayerTitle } from "@/components/progress";

const BTN_CTA = `btn-ink h-8 min-h-8 shrink-0 rounded-[8px] px-3 text-[12px] ${FOCUS}`;
const BTN_GHOST = `btn-pencil h-8 min-h-8 shrink-0 rounded-[8px] border-[1.5px] px-3 text-[12px] ${FOCUS}`;
const SECTION_LABEL = `${LABEL} text-pen`;

/** The friend's avatar in their equipped frame; a dot in the corner says online (ink) or away (graphite). */
function Avatar({ entry, presence }: { entry: FriendEntry; presence?: FriendPresence }) {
  return (
    <span className="relative shrink-0">
      <FramedAvatar frameId={entry.look?.frame} avatarUrl={entry.avatarUrl} username={entry.username} size={entry.look?.frame ? 42 : 36} />
      {presence && (
        <span
          aria-hidden="true"
          className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-surface ${
            presence.online ? "bg-accent" : "bg-border-hover"
          }`}
        />
      )}
    </span>
  );
}

/** Name, pinned badges and title: the look every player sees. */
function NameLine({ entry }: { entry: FriendEntry }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <Link
        href={playerHref(entry.username)}
        className={`min-w-0 truncate rounded text-[14px] font-semibold text-foreground underline-offset-4 hover:text-accent hover:underline ${FOCUS}`}
      >
        {entry.username}
      </Link>
      <PlayerBadges ids={entry.look?.badges} size={14} />
      <PlayerTitle id={entry.look?.title} className="hidden !text-[11px] sm:inline" />
    </span>
  );
}

type PanelT = ReturnType<typeof useTranslations<"friends.panel">>;

function statusLine(t: PanelT, p: FriendPresence | undefined, live: boolean): string {
  if (!live || !p) return "";
  if (!p.online) return t("offline");
  if (!p.room) return t("online");
  const game = getGameDisplayTitle(p.room.gameType);
  if (p.room.status === "playing") return t("playing", { game });
  if (p.room.status === "waiting") return t("waiting", { game });
  return t("inRoom", { game });
}

/** Playing first, then waiting in a room, then online, then offline; names A–Z within. */
function presenceRank(p: FriendPresence | undefined): number {
  if (!p?.online) return 3;
  if (p.room?.status === "playing") return 0;
  if (p.room) return 1;
  return 2;
}

function FriendRow({ entry, compact }: { entry: FriendEntry; compact: boolean }) {
  const { presence, self, live, invite, remove, unread, openChat } = useFriends();
  const t = useTranslations("friends.panel");
  const errorText = useErrorText();
  const p = presence[entry.userId];
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const myRoom = self?.room;
  const canInvite = live && myRoom?.status === "waiting" && p?.online && p.room?.id !== myRoom.id;
  const canJoin =
    live && p?.room?.status === "waiting" && p.room.players < p.room.maxPlayers && p.room.id !== myRoom?.id;
  const canWatch = live && p?.room?.status === "playing" && p.room.spectatable && p.room.id !== myRoom?.id;
  const status = note ? errorText(note) : statusLine(t, p, live);

  const doInvite = async () => {
    setBusy(true);
    const r = await invite(entry.userId);
    setBusy(false);
    setNote(r.error ?? t("inviteSent"));
  };

  return (
    <li className="flex items-center gap-3 py-2.5">
      <Avatar entry={entry} presence={live ? p : undefined} />
      <div className="min-w-0 flex-1">
        <NameLine entry={entry} />
        {status && (
          <p
            className={`truncate font-hand text-[13.5px] leading-snug ${p?.room?.status === "playing" && !note ? "font-bold text-accent" : "text-foreground-muted"}`}
            aria-live={note ? "polite" : undefined}
          >
            {status}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => openChat(entry.userId)}
          aria-label={unread[entry.userId] ? t("chatUnread", { name: entry.username, count: unread[entry.userId] }) : t("chat", { name: entry.username })}
          title={t("chatTitle")}
          className={`${BTN_GHOST} relative !w-8 !px-0`}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 5.5h16v10H10l-4.5 3.5v-3.5H4z" />
          </svg>
          {unread[entry.userId] ? (
            <span
              aria-hidden="true"
              className="absolute -right-1.5 -top-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-pen px-1 font-mono text-[10px] font-bold tabular-nums text-white"
            >
              {unread[entry.userId] > 9 ? "9+" : unread[entry.userId]}
            </span>
          ) : null}
        </button>
        {canInvite && (
          <button type="button" className={BTN_CTA} disabled={busy} onClick={doInvite}>
            {t.rich("invite", { name: entry.username, sr: (c) => <span className="sr-only">{c}</span> })}
          </button>
        )}
        {!canInvite && canJoin && p?.room && (
          <Link href={inviteHref(p.room.gameType, p.room.id)} className={BTN_CTA}>
            {t.rich("join", { name: entry.username, sr: (c) => <span className="sr-only">{c}</span> })}
          </Link>
        )}
        {!canInvite && canWatch && p?.room && (
          <Link href={`/watch/${p.room.gameType}/${encodeURIComponent(p.room.id)}`} className={BTN_GHOST}>
            {t.rich("watch", { name: entry.username, sr: (c) => <span className="sr-only">{c}</span> })}
          </Link>
        )}
        {!compact &&
          (confirming ? (
            <>
              <button
                type="button"
                className={`${BTN_GHOST} !border-pen !text-pen hover:!bg-pen-light`}
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  const r = await remove(entry.userId);
                  setBusy(false);
                  if (r.error) setNote(r.error);
                }}
              >
                {t("confirmRemove", { name: entry.username })}
              </button>
              <button type="button" className={BTN_GHOST} onClick={() => setConfirming(false)}>
                {t("keep")}
              </button>
            </>
          ) : (
            <button
              type="button"
              className={`${BTN_GHOST} !w-8 !border-border-hover !px-0 !text-foreground-muted hover:!border-pen hover:!bg-pen-light hover:!text-pen`}
              aria-label={t("removeLabel", { name: entry.username })}
              title={t("removeTitle")}
              onClick={() => setConfirming(true)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          ))}
      </div>
    </li>
  );
}

function RequestRow({ entry, kind }: { entry: FriendEntry; kind: "incoming" | "outgoing" }) {
  const { accept, remove } = useFriends();
  const t = useTranslations("friends.panel");
  const errorText = useErrorText();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<{ error?: string }>) => {
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (r.error) setError(r.error);
  };
  return (
    <li className="flex items-center gap-3 py-2.5">
      <Avatar entry={entry} />
      <div className="min-w-0 flex-1">
        <NameLine entry={entry} />
        <p className={`truncate font-hand text-[13.5px] leading-snug ${error ? "font-bold text-pen" : "text-foreground-muted"}`} aria-live="polite">
          {error ? errorText(error) : kind === "incoming" ? t("wantsFriends") : t("requestSent")}
        </p>
      </div>
      <div className="flex shrink-0 gap-1.5">
        {kind === "incoming" ? (
          <>
            <button type="button" className={BTN_CTA} disabled={busy} onClick={() => run(() => accept(entry.userId))}>
              {t.rich("accept", { name: entry.username, sr: (c) => <span className="sr-only">{c}</span> })}
            </button>
            <button type="button" className={BTN_GHOST} disabled={busy} onClick={() => run(() => remove(entry.userId))}>
              {t.rich("decline", { name: entry.username, sr: (c) => <span className="sr-only">{c}</span> })}
            </button>
          </>
        ) : (
          <button type="button" className={BTN_GHOST} disabled={busy} onClick={() => run(() => remove(entry.userId))}>
            {t.rich("cancel", { name: entry.username, sr: (c) => <span className="sr-only">{c}</span> })}
          </button>
        )}
      </div>
    </li>
  );
}

function AddFriend() {
  const { request } = useFriends();
  const t = useTranslations("friends.panel");
  const errorText = useErrorText();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const inputId = useId();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setBusy(true);
    const r = await request(trimmed);
    setBusy(false);
    if (r.error) setMsg({ ok: false, text: errorText(r.error) });
    else {
      setMsg({ ok: true, text: r.state === "friends" ? t("nowFriends", { name: trimmed }) : t("sentTo", { name: trimmed }) });
      setName("");
    }
  };
  return (
    <form onSubmit={submit} className="space-y-1.5">
      <label htmlFor={inputId} className={SECTION_LABEL}>
        {t("addHeading")}
      </label>
      <div className="flex gap-2">
        <input
          id={inputId}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={30}
          autoComplete="off"
          spellCheck={false}
          placeholder={t("placeholder")}
          className={`${INPUT} !h-10 min-w-0 flex-1 !text-[14px]`}
        />
        <button type="submit" className={`${BTN_CTA} !h-10 !min-h-10 !px-4 !text-[13px]`} disabled={busy || !name.trim()}>
          {t("add")}
        </button>
      </div>
      <p role="status" className={`min-h-5 font-hand text-[14px] ${msg?.ok ? "text-foreground-secondary" : "font-bold text-pen"}`}>
        {msg?.text ?? ""}
      </p>
    </form>
  );
}

export function FriendsPanel({ compact = false }: { compact?: boolean }) {
  const { lists, loadError, presence, self, live, refresh } = useFriends();
  const t = useTranslations("friends.panel");
  const errorText = useErrorText();

  const friends = useMemo(() => {
    if (!lists) return [];
    return [...lists.friends].sort(
      (a, b) => presenceRank(presence[a.userId]) - presenceRank(presence[b.userId]) || a.username.localeCompare(b.username),
    );
  }, [lists, presence]);
  const uid = useId();
  const onlineCount = live ? friends.filter((f) => presence[f.userId]?.online).length : null;

  if (!lists) {
    return loadError ? (
      <div className="space-y-2 py-2">
        <p className="font-hand text-[16px] font-bold text-pen">{errorText(loadError)}</p>
        <button type="button" className={BTN_GHOST} onClick={() => void refresh()}>
          {t("tryAgain")}
        </button>
      </div>
    ) : (
      <p className="py-4 font-hand text-[16px] text-foreground-muted motion-safe:animate-pulse" aria-busy="true">
        {t("loading")}
      </p>
    );
  }

  const myRoom = self?.room;
  return (
    <div className="space-y-4">
      {!compact && <AddFriend />}

      {live && myRoom?.status === "waiting" && (
        <p className="rounded-[4px] bg-[rgb(255_219_51/0.34)] px-3 py-2 font-hand text-[14px] leading-snug text-foreground">
          {t.rich("roomOpen", {
            game: getGameDisplayTitle(myRoom.gameType),
            code: myRoom.id,
            c: (c) => <span className="font-mono font-bold tracking-wider text-accent">{c}</span>,
          })}
        </p>
      )}

      {lists.incoming.length > 0 && (
        <section aria-labelledby={`${uid}-requests`}>
          <h3 id={`${uid}-requests`} className={SECTION_LABEL}>
            {t.rich("requests", { count: lists.incoming.length, n: (c) => <span className="tabular-nums">{c}</span> })}
          </h3>
          <ul className="divide-y divide-[color:var(--rule-major)]">
            {lists.incoming.map((r) => (
              <RequestRow key={r.userId} entry={r} kind="incoming" />
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby={`${uid}-list`}>
        <h3 id={`${uid}-list`} className={`${SECTION_LABEL} flex items-baseline justify-between gap-3`}>
          <span>
            {t.rich("friends", { count: lists.friends.length, n: (c) => <span className="tabular-nums">{c}</span> })}
            {!compact && <span className="tabular-nums text-pen/70"> / {lists.maxFriends}</span>}
          </span>
          {onlineCount !== null && lists.friends.length > 0 && (
            <span className="text-[14px] font-normal normal-case tracking-normal text-foreground-muted">
              {t.rich("onlineCount", { count: onlineCount, n: (c) => <span className="font-bold tabular-nums text-accent">{c}</span> })}
            </span>
          )}
        </h3>
        {friends.length === 0 ? (
          <p className="py-3 font-hand text-[16px] text-foreground-muted">
            {t(compact ? "emptyCompact" : "empty")}
          </p>
        ) : (
          <ul className={`divide-y divide-[color:var(--rule-major)] ${compact ? "max-h-[min(22rem,50vh)] overflow-y-auto pr-1" : ""}`}>
            {friends.map((f) => (
              <FriendRow key={f.userId} entry={f} compact={compact} />
            ))}
          </ul>
        )}
        {!live && lists.friends.length > 0 && (
          <p className="mt-1 font-hand text-[13.5px] text-foreground-muted">{t("liveHint")}</p>
        )}
      </section>

      {!compact && lists.outgoing.length > 0 && (
        <section aria-labelledby={`${uid}-sent`}>
          <h3 id={`${uid}-sent`} className={SECTION_LABEL}>
            {t.rich("sent", { count: lists.outgoing.length, n: (c) => <span className="tabular-nums">{c}</span> })}
          </h3>
          <ul className="divide-y divide-[color:var(--rule-major)]">
            {lists.outgoing.map((r) => (
              <RequestRow key={r.userId} entry={r} kind="outgoing" />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
