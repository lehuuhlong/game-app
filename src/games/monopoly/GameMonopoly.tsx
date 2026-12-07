'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/components/auth';
import { LoginModal } from '@/components/auth/LoginModal';
import { useMonopoly } from './useMonopoly';
import { MonopolyBoard } from './MonopolyBoard';
import { BTN_PRIMARY, FOCUS, HEADING, INPUT, LABEL } from '@/components/wall/ui';
import { useRoomDeepLink } from '@/lib/roomDeepLink';

type Screen = 'lobby' | 'waiting' | 'playing' | 'finished';

export function GameMonopoly() {
  const { user, isLoading } = useAuth();
  const [showLogin, setShowLogin] = useState(false);
  const [screenState, setScreenState] = useState<Screen>('lobby');
  const screenRef = useRef<Screen>('lobby');
  const screen = screenState;
  const setScreen = useCallback((s: Screen) => {
    screenRef.current = s;
    setScreenState(s);
  }, []);

  const [joinInput, setJoinInput] = useState('');
  const [joinError, setJoinError] = useState('');
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState('Waiting for players...');
  const [roomId, setRoomId] = useState('');

  const {
    room,
    playerId,
    gameState,
    error,
    buyOffer,
    upgradeOffer,
    winner,
    endReason,
    monopolyCelebration,
    joinRoom: hookJoinRoom,
    leaveRoom,
    startGame,
    rollDice,
    buyProperty,
    upgradeProperty,
    sellProperty,
    payDebt,
    declareBankruptcy,
    endTurn,
    restart,
    dismissMonopolyCelebration,
    worldTourTravel,
    hostWorldCup,
    selectChanceTarget,
    joinError: hookJoinError,
  } = useMonopoly(user?.username || '', user?.id || (user as any)?._id);

  // ── Screen transitions ──────────────────────────────────────────

  // lobby → waiting
  useEffect(() => {
    if (room && playerId && screenRef.current === 'lobby') {
      setScreen('waiting');
    }
  }, [room, playerId, setScreen]);

  // if room is cleared (e.g. room_expired), return to lobby
  useEffect(() => {
    if (!room && screenRef.current !== 'lobby') {
      setScreen('lobby');
    }
  }, [room, setScreen]);

  // waiting → playing (when game starts)
  useEffect(() => {
    if (gameState && !winner && screenRef.current === 'waiting') {
      setScreen('playing');
    }
  }, [gameState, winner, setScreen]);

  // playing → finished
  useEffect(() => {
    if (winner && screenRef.current === 'playing') {
      setScreen('finished');
    }
  }, [winner, setScreen]);

  // finished → playing (rematch)
  useEffect(() => {
    if (gameState && !winner && screenRef.current === 'finished') {
      setScreen('playing');
    }
  }, [gameState, winner, setScreen]);

  // Status message
  useEffect(() => {
    if (room) {
      const count = room.players.length;
      setStatusMsg(
        count < 2
          ? `${count}/4 players — waiting for more...`
          : `${count}/4 players — host can start!`
      );
    }
  }, [room?.players.length]);

  // Hook join errors
  useEffect(() => {
    if (hookJoinError) {
      setJoinError(hookJoinError);
    }
  }, [hookJoinError]);

  // ── Actions ───────────────────────────────────────────────────

  const isHost = room?.players[0]?.socketId === (room?.players.find(
    p => p.id === playerId
  )?.socketId);

  const handleCreateRoom = () => {
    if (!user) { setShowLogin(true); return; }
    const newId = Math.random().toString(36).slice(2, 8).toUpperCase();
    setRoomId(newId);
    setJoinError('');
    hookJoinRoom(newId, 'create');
  };

  const joinByCode = (code: string) => {
    if (!user) { setShowLogin(true); return; }
    const id = code.trim().toUpperCase();
    if (!id) { setJoinError('Please enter a room code.'); return; }
    setJoinError('');
    setRoomId(id);
    hookJoinRoom(id, 'join');
  };
  const handleJoinRoom = () => joinByCode(joinInput);

  // Invite links (/games/monopoly?room=CODE): fill the code in and join like the Join button
  useRoomDeepLink({
    active: !isLoading && screen === 'lobby',
    canJoin: !!user,
    onCode: setJoinInput,
    onJoin: joinByCode,
    onNeedIdentity: () => setShowLogin(true),
  });

  const handleLeaveRoom = () => {
    leaveRoom(roomId);
    setScreen('lobby');
    setRoomId('');
    setJoinInput('');
    setJoinError('');
    setStatusMsg('Waiting for players...');
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* Clipboard not available */
    }
  };

  const handleRematch = () => {
    restart();
  };

  // Player token list styling order
  const tokenColorsArray = ['red', 'blue', 'green', 'yellow'];

  return (
    <>
      {showLogin && (
        <LoginModal
          title="Enter your username"
          subtitle="You need a username to play Monopoly"
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}

      <div className={`flex flex-col items-center mx-auto max-w-7xl px-2 ${
        screen === 'playing' || screen === 'finished' ? 'gap-1 pb-1' : 'gap-6 pb-12'
      }`}>
        {/* Main Header (Shown on lobby/waiting) */}
        {screen !== 'playing' && screen !== 'finished' && (
          <div className="w-full text-center sm:pl-6 sm:text-left">
            <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">
              Mono<span className="text-pen">poly</span>
            </h1>
            <p className="mt-0.5 text-sm text-foreground-secondary">
              Real-time multiplayer property trading — 2 to 4 players
            </p>
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* ── LOBBY SCREEN (Synchronized with Caro / Battleship / Word Chain) ── */}
          {screen === 'lobby' && (
            <motion.div
              key="lobby"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              className="w-full max-w-md mx-auto space-y-4"
            >
              <div className="sheet relative space-y-4 rounded-[6px] p-5 sm:p-6">
                <h2 className={`${HEADING} text-[1.6rem] leading-none`}>Create a Room</h2>
                <p className="text-sm text-foreground-secondary">Start a new game and share the room code with your friends.</p>
                <button
                  onClick={handleCreateRoom}
                  className={`${BTN_PRIMARY} w-full`}
                >
                  Create Room
                </button>
              </div>

              <div className="sheet relative space-y-3 rounded-[6px] p-5 sm:p-6">
                <h2 className={`${HEADING} text-[1.6rem] leading-none`}>Join a Room</h2>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={joinInput}
                    onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                    onKeyDown={(e) => e.key === 'Enter' && handleJoinRoom()}
                    placeholder="Room code..."
                    maxLength={6}
                    className={`${INPUT} min-w-0 flex-1 font-mono uppercase tracking-widest`}
                  />
                  <button
                    onClick={handleJoinRoom}
                    className={`btn-pencil h-11 shrink-0 px-4 text-[14px] ${FOCUS}`}
                  >
                    Join
                  </button>
                </div>
                {(joinError || hookJoinError) && (
                  <p role="alert" className="font-hand text-[15px] font-bold text-pen">{joinError || hookJoinError}</p>
                )}
              </div>
            </motion.div>
          )}

          {/* ── WAITING SCREEN (Synchronized with Caro / Battleship / Word Chain) ── */}
          {screen === 'waiting' && (
            <motion.div
              key="waiting"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md mx-auto text-center"
            >
              <div className="sheet taped relative space-y-5 rounded-[6px] p-8">
                <div className="mx-auto h-12 w-12 rounded-full border-[3px] border-accent border-t-transparent motion-safe:animate-spin" />
                <h2 className={`${HEADING} text-[1.7rem] leading-tight`}>{statusMsg}</h2>

                <div className="sticky-note relative mx-auto max-w-xs p-5 [--note-rot:-1.5deg]">
                  <p className={`${LABEL} mb-1 text-[#5b5230]`}>Room code</p>
                  <div className="flex items-center justify-center gap-3">
                    <p className="text-4xl font-extrabold text-accent font-mono tracking-widest">{roomId}</p>
                    <button
                      onClick={handleCopyCode}
                      className={`rounded-[8px] border-[1.5px] border-accent/40 bg-paper/70 p-2 text-accent transition-colors hover:bg-paper ${FOCUS}`}
                      title="Copy Room Code"
                      aria-label="Copy room code"
                    >
                      {copied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                      )}
                    </button>
                  </div>
                  <p className="mt-2 font-hand text-[15px] text-[#5b5230]">Share it with your friends</p>
                  <p className="mt-1 font-hand text-[14px] font-bold text-pen">The room closes in 3 minutes if the match does not start</p>
                </div>

                <div className="space-y-1.5 text-sm text-foreground-secondary">
                  {room?.players.map((p, i) => (
                    <div key={p.id} className="flex items-center justify-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-accent" />
                      <span className="font-medium text-foreground">{p.username}</span>
                      {p.id === playerId && <span className="text-xs text-foreground-muted">(you)</span>}
                      {i === 0 && <span className="font-hand text-[14px] font-bold text-pen">(host)</span>}
                    </div>
                  ))}
                </div>

                {isHost && (room?.players.length ?? 0) >= 2 && (
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={startGame}
                    className={`${BTN_PRIMARY} w-full`}
                  >
                    Start Game ({room?.players.length}/4)
                  </motion.button>
                )}

                <div>
                  <button
                    onClick={handleLeaveRoom}
                    className={`font-hand text-[16px] font-bold text-foreground-secondary underline decoration-dashed underline-offset-4 transition-colors hover:text-pen ${FOCUS}`}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── PLAYING / FINISHED SCREEN ───────────────────────────── */}
          {(screen === 'playing' || screen === 'finished') && (
            <motion.div
              key="playing"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full"
            >
              {/* Main Monopoly Board Component */}
              <MonopolyBoard
                gameState={gameState}
                playerId={playerId}
                room={room}
                roomId={roomId}
                onRollDice={rollDice}
                onBuyProperty={buyProperty}
                onUpgradeProperty={upgradeProperty}
                onSellProperty={sellProperty}
                onPayDebt={payDebt}
                onDeclareBankruptcy={declareBankruptcy}
                onEndTurn={endTurn}
                onLeaveRoom={handleLeaveRoom}
                onRematch={handleRematch}
                isFinished={screen === 'finished'}
                buyOffer={buyOffer}
                upgradeOffer={upgradeOffer}
                monopolyCelebration={monopolyCelebration}
                onDismissCelebration={dismissMonopolyCelebration}
                onWorldTourTravel={worldTourTravel}
                onHostWorldCup={hostWorldCup}
                onSelectChanceTarget={selectChanceTarget}
                endReason={endReason}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
