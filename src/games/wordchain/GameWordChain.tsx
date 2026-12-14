"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/components/auth";
import { LoginModal } from "@/components/auth/LoginModal";
import { useWordChain } from "./useWordChain";
import { HeadToHeadBadge } from "@/components/shared/HeadToHeadBadge";
import { ResultNote } from "@/components/notebook/ResultNote";
import { SegmentPill } from "@/components/wall/Segment";
import { BTN_PRIMARY, FOCUS, HEADING, INPUT, LABEL, SEGMENTS, segment } from "@/components/wall/ui";
import { useRoomDeepLink } from "@/lib/roomDeepLink";
import { RoomLinkNotice, RematchFromNote } from "@/components/shared/RoomLinkNotice";
import { useWarmSocket } from "@/hooks/useRoomRequest";
import { useTranslations } from "next-intl";
import { useErrorText } from "@/i18n/errorText";

export function GameWordChain() {
    const t = useTranslations("play.wordchain");
    const tr = useTranslations("play.room");
    const errorText = useErrorText();
  const { user, isLoading } = useAuth();
  const {
    screen,
    language,
    setLanguage,
    joinInput,
    setJoinInput,
    joinError,
    roomId,
    copied,
    statusMsg,
    createRoom,
    joinRoom,
    roomPending,
    openSocket,
    copyRoomCode,
    chain,
    currentTurnPlayerId,
    players,
    gameLanguage,
    isMyTurn,
    myPlayerId,
    nextStartHint,
    wordInput,
    setWordInput,
    rejectMsg,
    isSubmitting,
    submitWord,
    timeLeft,
    timerPercent,
    timerColor,
    winnerMsg,
    didIWin,
    leaveRoom,
    requestRematch,
    link,
  } = useWordChain(user?.id || (user as any)?._id);

  // Connect while the signed-in player reads the lobby, so a click only waits for the room.
  useWarmSocket(!isLoading && !!user && screen === "lobby", openSocket);

  // Invite links (/games/wordchain?room=CODE): fill the code in and join like the Join button.
  // A guest already sees the username prompt (shown whenever nobody is signed in).
  useRoomDeepLink({
    active: !isLoading && screen === "lobby",
    canJoin: !!user,
    onCode: setJoinInput,
    onJoin: (code) => user && joinRoom(user.username, code),
  });

  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll chat
  useEffect(() => {
    const timer = setTimeout(() => {
      if (chatEndRef.current) {
        chatEndRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [chain]);

  // Focus input on turn
  useEffect(() => {
    if (isMyTurn && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isMyTurn]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitWord(wordInput);
  };

useEffect(() => {
  if (rejectMsg && inputRef.current) {
    inputRef.current.focus();
  }
}, [rejectMsg]);

  
  const renderWordWithHighlight = (word: string, connector: string, isLastInChain: boolean) => {
    if (!connector) return word;

    const lowerWord = word.toLowerCase();
    const lowerConnector = connector.toLowerCase();

    // If it's the last word in the chain, highlight the END of the word (the connector for the NEXT player)
    if (isLastInChain) {
      if (lowerWord.endsWith(lowerConnector)) {
        const idx = lowerWord.lastIndexOf(lowerConnector);
        return (
          <>
            {word.slice(0, idx)}
            <span className="hl font-bold">{word.slice(idx)}</span>
          </>
        );
      }
    } 
    // For other words (or if it's not the very last one), we usually want to highlight the START of the word 
    // to show how it connected to the previous one. BUT, the connector stored in the entry is what it PROVIDES to the next.
    // So actually, highlighting the connector it PROVIDES is consistent.
    
    // Let's just highlight the provided connector at the end.
    if (lowerWord.endsWith(lowerConnector)) {
      const idx = lowerWord.lastIndexOf(lowerConnector);
      return (
        <>
          {word.slice(0, idx)}
          <span className="hl font-bold">{word.slice(idx)}</span>
        </>
      );
    }

    return word;
  };

  return (
    <>
      {!user && (
        <LoginModal
          title={tr("loginTitle")}
          subtitle={tr("loginSubtitleOnline", { game: "Word Chain" })}
          onSuccess={() => {}}
          onClose={() => {}}
        />
      )}

      <div className="flex flex-col items-center gap-6 mx-auto max-w-4xl h-[calc(100vh-8rem)]">
        {/* Header */}
        <div className="w-full text-center sm:text-left shrink-0">
          <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">
            Word <span className="text-pen">Chain</span>
          </h1>
          <p className="text-sm text-foreground-secondary mt-0.5">
            {t("subtitle")}
          </p>
        </div>

        <RoomLinkNotice link={link} className="w-full shrink-0" />

        {/* ── LOBBY ─────────────────────────────────────────────── */}
        {screen === "lobby" && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="sheet taped relative divide-y divide-dashed divide-border-hover [--tape-rot:2deg] [--tape-x:30%] w-full max-w-md mx-auto mt-8"
          >
            <div className="relative space-y-4 p-5 sm:p-6">
              <h2 className={`${HEADING} text-[1.6rem] leading-none`}>{tr("createTitle")}</h2>
              
              <div className="space-y-2">
                <p id="wordchain-language" className={`${LABEL} text-pen`}>{t("language")}</p>
                <div role="radiogroup" aria-labelledby="wordchain-language" className={`${SEGMENTS} flex w-full`}>
                  {(["en", "vi"] as const).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      role="radio"
                      aria-checked={language === lang}
                      onClick={() => setLanguage(lang)}
                      className={`${segment(language === lang)} flex-1 justify-center`}
                    >
                      {language === lang && <SegmentPill id="wordchain-language-pill" />}
                      <span className="relative">{t(`langs.${lang}`)}</span>
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-sm text-foreground-secondary">{tr("createBody")}</p>
              <button 
                onClick={() => user && createRoom(user.username)} 
                disabled={!user || roomPending}
                aria-busy={roomPending}
                className={`${BTN_PRIMARY} w-full`}
              >
                {tr("create")}
              </button>
            </div>

            <div className="relative space-y-3 p-5 sm:p-6">
              <h2 className={`${HEADING} text-[1.6rem] leading-none`}>{tr("joinTitle")}</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === "Enter" && user && joinRoom(user.username)}
                  placeholder={tr("codePlaceholder")}
                  maxLength={6}
                  className={`${INPUT} min-w-0 flex-1 font-mono uppercase tracking-widest`}
                />
                <button 
                  onClick={() => user && joinRoom(user.username)} 
                  disabled={!user || !joinInput.trim() || roomPending}
                  aria-busy={roomPending}
                  className={`btn-pencil h-11 shrink-0 px-4 text-[14px] ${FOCUS}`}
                >
                  {tr("join")}
                </button>
              </div>
              {joinError && <p role="alert" className="font-hand text-[15px] font-bold text-pen">{errorText(joinError)}</p>}
            </div>
          </motion.div>
        )}

        {/* ── WAITING ─────────────────────────────────────────────── */}
        {screen === "waiting" && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md mx-auto text-center mt-8">
            <div className="sheet taped relative space-y-5 rounded-[6px] p-8">
              <div className="mx-auto h-12 w-12 rounded-full border-[3px] border-accent border-t-transparent motion-safe:animate-spin" />
              <h2 className={`${HEADING} text-[1.7rem] leading-tight`}>{tr(statusMsg)}</h2>

              <div className="sticky-note relative mx-auto max-w-xs p-5 [--note-rot:-1.5deg]">
                <p className={`${LABEL} mb-1 text-[#5b5230]`}>{tr("code")}</p>
                <div className="flex items-center justify-center gap-3">
                  <p className="text-4xl font-extrabold text-accent font-mono tracking-widest">{roomId}</p>
                  <button
                    onClick={copyRoomCode}
                    className={`rounded-[8px] border-[1.5px] border-accent/40 bg-paper/70 p-2 text-accent transition-colors hover:bg-paper ${FOCUS}`}
                    title={tr("copy")}
                    aria-label={tr("copy")}
                  >
                    {copied ? (
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                    )}
                  </button>
                </div>
                <p className="mt-2 font-hand text-[15px] text-[#5b5230]">{t("languageLine", { lang: t(`langs.${language}`) })}</p>
                <p className="mt-1 font-hand text-[14px] font-bold text-pen">{tr("closesSoon")}</p>
              </div>

              <div className="space-y-1 text-sm text-foreground-secondary">
                {players.map((p, i) => (
                  <div key={p.id} className="flex items-center justify-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-accent" />
                    <span>{p.username}</span>
                  </div>
                ))}
              </div>

              <button onClick={leaveRoom} className={`font-hand text-[16px] font-bold text-foreground-secondary underline decoration-dashed underline-offset-4 transition-colors hover:text-pen ${FOCUS}`}>{tr("cancel")}</button>
            </div>
          </motion.div>
        )}

        {/* ── PLAYING / FINISHED ─────────────────────────────────── */}
        {(screen === "playing" || screen === "finished") && (
          <div className="w-full flex-1 flex flex-col lg:flex-row gap-6 min-h-0">
            
            {/* Chat/Game Area */}
            <div className="sheet relative flex w-full flex-1 flex-col overflow-hidden rounded-[6px]">
              
              {/* Chain Display */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 scroll-smooth">
                {chain.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-foreground-muted opacity-60">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" className="mb-4">
                      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                    </svg>
                    <p className="font-medium text-lg text-foreground-secondary">{t("emptyChain")}</p>
                    <p className="text-sm mt-1 text-center">
                      {isMyTurn 
                        ? t("youStart")
                        : tr("waitingStart")}
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {chain.map((entry, idx) => {
                      const isMe = entry.playerId === myPlayerId;
                      const isLast = idx === chain.length - 1;
                      
                      return (
                        <motion.div 
                          initial={{ opacity: 0, y: 10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          key={idx} 
                          className={`flex flex-col ${isMe ? "items-end" : "items-start"} max-w-[80%] ${isMe ? "self-end" : "self-start"}`}
                        >
                          <span className="mb-0.5 px-1 font-hand text-[13px] text-foreground-muted">{entry.username}</span>
                          <div
                            className={`rounded-[14px] border-[1.5px] bg-surface px-4 py-1.5 font-hand text-[20px] font-bold shadow-surface-sm ${
                              isMe
                                ? "rounded-tr-[3px] border-accent/35 text-accent"
                                : "rounded-tl-[3px] border-pen/35 text-pen"
                            }`}
                          >
                            {renderWordWithHighlight(entry.word, entry.connector, isLast)}
                          </div>
                        </motion.div>
                      );
                    })}
                    <div ref={chatEndRef} />
                  </div>
                )}
              </div>

              {/* Input Area */}
              {screen === "playing" && (
                <div className="border-t-2 border-[color:var(--rule-major)] bg-paper p-3">
                  {rejectMsg && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                      role="alert"
                      className="mb-2 rounded-[4px] border border-pen/40 bg-pen-light px-3 py-1.5 font-hand text-[15px] font-bold text-pen"
                    >
                      {errorText(rejectMsg)}
                    </motion.div>
                  )}
                  
                  {nextStartHint && isMyTurn && !rejectMsg && (
                    <motion.div 
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="mb-2 text-xs font-medium text-foreground-secondary px-2 flex items-center gap-1.5"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
                      {t.rich("mustStart", {
                        hint: () => <span className="hl font-hand text-[16px] font-bold uppercase tracking-widest text-accent">&ldquo;{nextStartHint}&rdquo;</span>,
                      })}
                    </motion.div>
                  )}

                  <form onSubmit={handleSubmit} className="flex gap-2 relative">
                    <input
                      ref={inputRef}
                      type="text"
                      value={wordInput}
                      onChange={(e) => setWordInput(e.target.value)}
                      disabled={!isMyTurn || isSubmitting}
                      placeholder={
                        isMyTurn 
                          ? (chain.length === 0 ? t("placeholderStart") : t("placeholderNext", { hint: nextStartHint ?? "" }))
                          : t("opponentTyping")
                      }
                      className={`${INPUT} min-w-0 flex-1 disabled:opacity-50`}
                      autoComplete="off"
                      autoFocus
                    />
                    <button 
                      type="submit"
                      disabled={!isMyTurn || !wordInput.trim() || isSubmitting}
                      className={`btn-ink h-11 min-w-[80px] shrink-0 px-5 text-[14px] ${FOCUS}`}
                    >
                      {isSubmitting ? (
                        <div className="h-5 w-5 rounded-full border-2 border-white/30 border-t-white motion-safe:animate-spin" />
                      ) : (
                        t("send")
                      )}
                    </button>
                  </form>
                </div>
              )}

              {/* Game Over Overlay */}
              <AnimatePresence>
                {screen === "finished" && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute inset-0 z-10 flex items-center justify-center bg-paper/75 p-6 backdrop-blur-[2px]"
                  >
                    <ResultNote
                      outcome={winnerMsg.endsWith("Win") ? "win" : "loss"}
                      title={winnerMsg.endsWith("Win") ? tr("victory") : tr("defeat")}
                      detail={winnerMsg ? t(`result.${winnerMsg}`) : ""}
                      className="w-full max-w-xs"
                    >
                      <RematchFromNote from={link.rematchSent ? null : link.rematchFrom} />
                      <button onClick={requestRematch} disabled={players.length < 2 || link.rematchSent || link.lost || link.gone} aria-busy={link.rematchSent} className={`${BTN_PRIMARY} w-full`}>
                        {link.rematchSent ? tr("rematchSent") : players.length < 2 ? tr("waiting") : tr("rematch")}
                      </button>
                      <button onClick={leaveRoom} className={`btn-pencil h-10 min-h-10 w-full text-[13px] ${FOCUS}`}>
                        {tr("leave")}
                      </button>
                    </ResultNote>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Side panel */}
            <div className="w-full lg:w-64 shrink-0 space-y-4">
              {/* Timer */}
              {chain.length > 0 && screen === "playing" && (
                <div className="sheet relative rounded-[6px] p-4 text-center">
                  <p className={`${LABEL} mb-2 ${isMyTurn ? "text-pen" : "text-foreground-muted"}`}>
                    {isMyTurn ? <span className="hl">{tr("yourTurn")}</span> : tr("opponentTurn")}
                  </p>
                  <p className={`font-mono text-4xl font-extrabold tabular-nums ${timeLeft <= 5 ? "text-pen motion-safe:animate-pulse" : "text-foreground"}`}>
                    {tr("seconds", { s: timeLeft })}
                  </p>
                  <div className="mt-2 h-1.5 rounded-full bg-border overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full transition-colors ${timerColor}`}
                      style={{ width: `${timerPercent}%` }}
                      transition={{ duration: 0.5 }}
                    />
                  </div>
                </div>
              )}

              {/* Waiting for first move */}
              {chain.length === 0 && screen === "playing" && (
                <div className="sheet relative rounded-[6px] p-4 text-center">
                  <p className={`font-hand text-[17px] font-bold ${isMyTurn ? "text-accent" : "text-foreground-muted"}`}>
                    {isMyTurn ? <span className="hl">{tr("firstMoveMine")}</span> : tr("firstMoveTheirs")}
                  </p>
                </div>
              )}

              {/* Room + players */}
              <div className="sheet relative space-y-3 rounded-[6px] p-4">
                <div className="flex items-center justify-between">
                  <span className={`${LABEL} text-pen`}>{tr("room")}</span>
                  <span className="font-mono font-bold text-accent text-sm">{roomId}</span>
                </div>

                {user?.username && players.length >= 2 && (
                  <div className="pt-1 pb-1 flex justify-center">
                    <HeadToHeadBadge
                      player1={user.username}
                      player2={players.find((p) => p.username !== user.username)?.username || ""}
                      gameType="wordchain"
                      compact
                    />
                  </div>
                )}

                {players.map((p, i) => {
                  const isTurn = p.id === currentTurnPlayerId && screen === "playing";
                  const isMe = p.id === myPlayerId;
                  return (
                    <div key={p.id} className={`flex items-center gap-3 rounded-[4px] border px-3 py-2 transition-colors ${isTurn ? "border-pen/45 bg-[rgb(255_219_51/0.3)]" : "border-transparent"}`}>
                      <div className={`h-2.5 w-2.5 rounded-full ${isTurn ? "bg-pen motion-safe:animate-pulse" : "bg-foreground-muted"}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {p.username} {isMe && <span className="text-xs text-foreground-muted font-normal">{tr("you")}</span>}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="sheet relative rounded-[6px] p-4">
                <p className={`${LABEL} mb-1 text-pen`}>{t("chainLength")}</p>
                <p className="font-mono text-2xl font-extrabold tabular-nums text-foreground">{chain.length}</p>
              </div>

              <button onClick={leaveRoom} className={`w-full rounded-[10px] border-[1.5px] border-border bg-surface py-2 text-sm font-semibold text-foreground-muted transition-colors hover:border-pen hover:text-pen ${FOCUS}`}>
                {tr("leaveRoom")}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
