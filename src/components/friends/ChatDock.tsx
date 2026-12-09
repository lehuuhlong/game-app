"use client";

/**
 * A private chat with one friend, docked at the bottom right (a bottom sheet on phones). Lines
 * come from /api/chat/<friendId>; after a send the presence socket pings the friend's tabs
 * (`chat_ping`), and `chatSignal` tells this dock to fetch when the friend writes back.
 * Enter sends, Shift+Enter starts a new line, Escape closes.
 */

import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useAuth } from "@/components/auth";
import { FramedAvatar, PlayerBadges } from "@/components/progress";
import { playerHref } from "@/components/profile/records";
import { useErrorText } from "@/i18n/errorText";
import { FOCUS } from "@/components/wall/ui";
import { useFriends } from "./FriendsProvider";

const MAX = 500;

interface Line {
  id: string;
  from: string;
  text: string;
  at: number;
  read: boolean;
}

function merge(a: Line[], b: Line[]): Line[] {
  const byId = new Map<string, Line>();
  for (const l of [...a, ...b]) byId.set(l.id, l);
  return [...byId.values()].sort((x, y) => x.at - y.at);
}

export function ChatDock({ peerId }: { peerId: string }) {
  const { user } = useAuth();
  const { lists, presence, openChat, chatSignal, pingChat, markRead, chatClosed } = useFriends();
  const t = useTranslations("friends.chat");
  const errorText = useErrorText();
  const locale = useLocale();
  const reduce = useReducedMotion();
  const titleId = useId();
  const inputId = useId();
  const friend = lists?.friends.find((f) => f.userId === peerId) ?? null;

  const [lines, setLines] = useState<Line[]>([]);
  const [more, setMore] = useState(false);
  const [theyClosed, setTheyClosed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const stick = useRef(true);
  const firstLoaded = useRef(false);

  const fetchPage = useCallback(
    async (before?: number) => {
      const url = `/api/chat/${peerId}${before ? `?before=${before}` : ""}`;
      try {
        const res = await fetch(url, { cache: "no-store" });
        const data = await res.json().catch(() => null);
        if (!res.ok) return { error: (data?.error as string) ?? "Something went wrong" };
        return { data: data as { messages: Line[]; more: boolean; closed: { me: boolean; them: boolean } } };
      } catch {
        return { error: "Network error. Please try again." };
      }
    },
    [peerId],
  );

  const loadLatest = useCallback(async () => {
    const r = await fetchPage();
    setLoading(false);
    if (r.error || !r.data) {
      setLoadError(r.error ?? null);
      return;
    }
    const page = r.data;
    setLoadError(null);
    setTheyClosed(page.closed.them);
    // "Earlier" paging is decided by the first page; later refreshes only add new lines.
    if (!firstLoaded.current) {
      firstLoaded.current = true;
      setMore(page.more);
    }
    setLines((old) => merge(old, page.messages));
    markRead(peerId);
  }, [fetchPage, markRead, peerId]);

  // First load, and again whenever the friend may have written.
  const signal = chatSignal?.peerId === peerId ? chatSignal.n : 0;
  useEffect(() => {
    // Fetching the conversation is this effect's job.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadLatest();
  }, [loadLatest, signal]);

  const loadEarlier = async () => {
    const first = lines[0];
    if (!first) return;
    stick.current = false;
    const r = await fetchPage(first.at);
    if (r.error || !r.data) {
      setLoadError(r.error ?? null);
      return;
    }
    setMore(r.data.more);
    setLines((old) => merge(r.data!.messages, old));
  };

  // Keep the newest line in view unless the player scrolled up to read.
  useEffect(() => {
    const el = listRef.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [lines]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const close = () => openChat(null);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setSendError(null);
    try {
      const res = await fetch(`/api/chat/${peerId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: body }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setSendError((data?.error as string) ?? "Something went wrong");
      } else {
        stick.current = true;
        setLines((old) => merge(old, [data.message as Line]));
        setText("");
        pingChat(peerId);
      }
    } catch {
      setSendError("Network error. Please try again.");
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send();
    }
  };

  const time = (at: number) =>
    new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(new Date(at));
  const day = (at: number) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(new Date(at));

  const online = presence[peerId]?.online;
  const length = Array.from(text).length;
  const blocked = chatClosed ? t("youClosed") : theyClosed ? t("theyClosed") : !friend && lists ? t("notFriends") : null;

  return (
    <motion.section
      role="dialog"
      aria-labelledby={titleId}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          close();
        }
      }}
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0.01 : 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="sheet fixed inset-x-0 bottom-0 z-[85] flex h-[min(32rem,78dvh)] flex-col rounded-t-[12px] border border-border shadow-surface-xl sm:inset-x-auto sm:bottom-4 sm:right-4 sm:w-[23rem] sm:rounded-[12px]"
    >
      <header className="flex items-center gap-3 border-b border-dashed border-border-hover px-4 py-3">
        <span className="relative shrink-0">
          <FramedAvatar frameId={friend?.look?.frame} avatarUrl={friend?.avatarUrl ?? null} username={friend?.username ?? "?"} size={36} />
          {online !== undefined && (
            <span
              aria-hidden="true"
              className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-surface ${online ? "bg-accent" : "bg-border-hover"}`}
            />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="flex min-w-0 items-center gap-1.5">
            {friend ? (
              <Link
                href={playerHref(friend.username)}
                className={`truncate rounded font-hand text-[18px] font-bold text-accent hover:underline ${FOCUS}`}
              >
                {friend.username}
              </Link>
            ) : (
              <span className="truncate font-hand text-[18px] font-bold text-accent">{t("title")}</span>
            )}
            <PlayerBadges ids={friend?.look?.badges} size={14} />
          </h2>
          {online !== undefined && (
            <p className="font-hand text-[13px] text-foreground-muted">{online ? t("online") : t("offline")}</p>
          )}
        </div>
        <button
          type="button"
          onClick={close}
          aria-label={t("close")}
          className={`flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[8px] text-foreground-muted transition-colors hover:bg-pen-light hover:text-pen ${FOCUS}`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </header>

      <ol
        ref={listRef}
        aria-live="polite"
        aria-label={t("log")}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        }}
        className="flex flex-1 flex-col gap-1.5 overflow-y-auto px-3 py-3"
      >
        {more && (
          <li className="flex justify-center pb-1">
            <button type="button" onClick={loadEarlier} className={`rounded font-hand text-[14px] font-bold text-accent hover:underline ${FOCUS}`}>
              {t("earlier")}
            </button>
          </li>
        )}
        {loading && <li className="py-6 text-center font-hand text-[15px] text-foreground-muted motion-safe:animate-pulse">{t("loading")}</li>}
        {!loading && !lines.length && !loadError && (
          <li className="px-4 py-8 text-center font-hand text-[16px] text-foreground-muted">
            {t("empty", { name: friend?.username ?? "" })}
          </li>
        )}
        {lines.map((l, i) => {
          const mine = l.from === user?.id;
          const prev = lines[i - 1];
          const newDay = !prev || day(prev.at) !== day(l.at);
          return (
            <li key={l.id} className="flex flex-col">
              {newDay && (
                <span className="my-2 self-center font-hand text-[12.5px] font-bold uppercase tracking-[0.12em] text-pen">{day(l.at)}</span>
              )}
              <span className={`flex max-w-[85%] flex-col ${mine ? "items-end self-end" : "items-start self-start"}`}>
                <span className="sr-only">{mine ? t("you") : (friend?.username ?? "")}: </span>
                <span
                  className={`whitespace-pre-wrap break-words rounded-[10px] px-3 py-1.5 text-[14px] leading-snug text-foreground ${
                    mine ? "rounded-br-[3px] bg-[rgb(255_219_51/0.4)]" : "rounded-bl-[3px] border border-border bg-surface"
                  }`}
                >
                  {l.text}
                </span>
                <span className="mt-0.5 px-1 font-mono text-[10.5px] tabular-nums text-foreground-muted">
                  {time(l.at)}
                  {mine && l.read ? ` · ${t("seen")}` : ""}
                </span>
              </span>
            </li>
          );
        })}
      </ol>

      {loadError && (
        <p role="alert" className="mx-3 mb-2 rounded-[6px] bg-pen-light px-3 py-1.5 text-[13px] font-semibold text-pen">
          {errorText(loadError)}
        </p>
      )}

      {blocked ? (
        <p className="border-t border-dashed border-border-hover px-4 py-3 font-hand text-[15px] text-foreground-secondary">
          {blocked}
          {chatClosed && (
            <>
              {" "}
              <Link href="/settings" className={`rounded font-bold text-accent underline underline-offset-4 ${FOCUS}`}>
                {t("openSettings")}
              </Link>
            </>
          )}
        </p>
      ) : (
        <form onSubmit={send} className="border-t border-dashed border-border-hover px-3 pb-3 pt-2.5">
          <label htmlFor={inputId} className="sr-only">
            {t("label", { name: friend?.username ?? "" })}
          </label>
          <div className="flex items-end gap-2">
            <textarea
              id={inputId}
              ref={inputRef}
              rows={1}
              value={text}
              maxLength={MAX * 2}
              onChange={(e) => {
                setText(e.target.value);
                if (sendError) setSendError(null);
              }}
              onKeyDown={onKey}
              placeholder={t("placeholder")}
              className={`max-h-28 min-h-11 flex-1 resize-none rounded-[8px] border-[1.5px] border-border bg-paper px-3 py-2.5 text-[14px] leading-snug text-foreground placeholder:text-foreground-muted focus:border-accent ${FOCUS}`}
            />
            <button
              type="submit"
              disabled={sending || !text.trim() || length > MAX}
              className={`btn-ink h-11 min-h-11 shrink-0 px-4 text-[13px] ${FOCUS}`}
            >
              {sending ? t("sending") : t("send")}
            </button>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <p role="status" className="min-h-4 text-[12.5px] font-semibold text-pen">
              {sendError ? errorText(sendError) : ""}
            </p>
            {length > MAX - 80 && (
              <span className={`font-mono text-[11px] tabular-nums ${length > MAX ? "font-bold text-pen" : "text-foreground-muted"}`}>
                {length}/{MAX}
              </span>
            )}
          </div>
        </form>
      )}
    </motion.section>
  );
}
