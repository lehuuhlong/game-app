"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { BilliardsStatus, MultiplayerScreen } from "../useBilliardsMultiplayer";
import type { Room } from "@/types/socket";
import { BTN_PRIMARY, FOCUS, HEADING, INPUT, LABEL } from "@/components/wall/ui";
import { useTranslations } from "next-intl";
import { useErrorText } from "@/i18n/errorText";

interface BilliardsLobbyProps {
  screen: MultiplayerScreen;
  roomId: string;
  room: Room | null;
  statusMsg: BilliardsStatus | null;
  error: string | null;
  joinError: string | null;
  /** A create/join request is waiting for the server: the buttons stay locked. */
  roomPending: boolean;
  /** The join input (kept by GameBilliards, which fills it from an invite link). */
  joinInput: string;
  onJoinInputChange: (code: string) => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onLeaveRoom: () => void;
}

export function BilliardsLobby({
  screen,
  roomId,
  room,
  statusMsg,
  error,
  joinError,
  roomPending,
  joinInput,
  onJoinInputChange: setJoinInput,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
}: BilliardsLobbyProps) {
  const t = useTranslations("play.billiards.lobby");
  const tr = useTranslations("play.room");
  const errorText = useErrorText();
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    if (!roomId) return;
    try {
      await navigator.clipboard.writeText(roomId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinInput.trim()) {
      onJoinRoom(joinInput.trim());
    }
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-4">

      {/* ── ERROR NOTICE ── */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          role="alert"
          className="sticky-note relative px-4 py-3 text-center font-hand text-[16px] font-bold [--note-color:var(--sticky-pink)] [--note-rot:-0.8deg]"
        >
          {errorText(error)}
        </motion.div>
      )}

      {/* ── LOBBY SCREEN ── */}
      {screen === "lobby" && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="sheet taped relative divide-y divide-dashed divide-border-hover [--tape-rot:2deg] [--tape-x:30%]"
        >
          {/* Create a room */}
          <div className="relative space-y-4 p-5 sm:p-6">
            <div>
              <h2 className={`${HEADING} text-[1.6rem] leading-none`}>{tr("createTitle")}</h2>
              <p className="mt-2 text-sm text-foreground-secondary">
                {t("createBody")}
              </p>
            </div>
            <button
              type="button"
              onClick={onCreateRoom}
              disabled={roomPending}
              aria-busy={roomPending}
              className={`${BTN_PRIMARY} w-full`}
            >
              {tr("create")}
            </button>
          </div>

          {/* Join a room */}
          <div className="relative space-y-3 p-5 sm:p-6">
            <h2 className={`${HEADING} text-[1.6rem] leading-none`}>{tr("joinTitle")}</h2>
            <form onSubmit={handleJoinSubmit} className="flex gap-2">
              <input
                type="text"
                value={joinInput}
                onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                placeholder={tr("codePlaceholder")}
                maxLength={6}
                className={`${INPUT} min-w-0 flex-1 font-mono uppercase tracking-widest`}
              />
              <button
                type="submit"
                disabled={!joinInput.trim() || roomPending}
                aria-busy={roomPending}
                className={`btn-pencil h-11 shrink-0 px-4 text-[14px] ${FOCUS}`}
              >
                {tr("join")}
              </button>
            </form>
            {joinError && (
              <p role="alert" className="font-hand text-[15px] font-bold text-pen">{errorText(joinError)}</p>
            )}
          </div>
        </motion.div>
      )}

      {/* ── WAITING SCREEN ── */}
      {screen === "waiting" && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="sheet taped relative space-y-5 rounded-[6px] p-8 text-center"
        >
          <div className="mx-auto h-12 w-12 rounded-full border-[3px] border-accent border-t-transparent motion-safe:animate-spin" />

          <div>
            <h2 className={`${HEADING} text-[1.7rem] leading-tight`}>
              {!statusMsg
                ? tr("waiting")
                : statusMsg.key === "opponentLeftWaiting"
                ? tr("opponentLeftWaiting")
                : statusMsg.key === "joined"
                ? t("status.joined", { name: statusMsg.name })
                : t(`status.${statusMsg.key}`)}
            </h2>
            <p className="mt-1 text-sm text-foreground-secondary">
              {t("shareBody")}
            </p>
          </div>

          <div className="sticky-note relative mx-auto max-w-xs p-5 [--note-rot:-1.5deg]">
            <p className={`${LABEL} mb-1 text-[#5b5230]`}>
              {tr("code")}
            </p>
            <div className="flex items-center justify-center gap-3">
              <span className="font-mono text-4xl font-extrabold tracking-widest text-accent">
                {roomId}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className={`rounded-[8px] border-[1.5px] border-accent/40 bg-paper/70 p-2 text-accent transition-colors hover:bg-paper ${FOCUS}`}
                title={tr("copy")}
                aria-label={tr("copy")}
              >
                {copied ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                )}
              </button>
            </div>
            {copied && (
              <p className="mt-2 font-hand text-[15px] font-bold text-accent" role="status">
                {t("copiedLong")}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onLeaveRoom}
            className={`w-full rounded-[10px] border-[1.5px] border-border bg-surface py-2.5 text-sm font-semibold text-foreground-muted transition-colors hover:border-pen hover:text-pen ${FOCUS}`}
          >
            {tr("leaveRoom")}
          </button>
        </motion.div>
      )}
    </div>
  );
}
