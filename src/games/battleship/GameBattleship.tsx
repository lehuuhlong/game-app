'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/components/auth';
import { LoginModal } from '@/components/auth/LoginModal';
import { useBattleship, SHIPS_CONFIG } from './useBattleship';
import { Grid } from './Grid';
import { SHIP_COLORS } from './types';
import { HeadToHeadBadge } from '@/components/shared/HeadToHeadBadge';
import { BTN_PRIMARY, FOCUS, HEADING, INPUT, LABEL } from '@/components/wall/ui';
import { useRoomDeepLink } from '@/lib/roomDeepLink';
import { RoomLinkNotice, RematchFromNote } from '@/components/shared/RoomLinkNotice';
import { useWarmSocket } from '@/hooks/useRoomRequest';
import { isTypingTarget } from '@/lib/keyTargets';
import { useTranslations } from 'next-intl';
import { useErrorText } from '@/i18n/errorText';

type Screen = 'lobby' | 'waiting' | 'playing' | 'finished';

export function GameBattleship() {
    const t = useTranslations('play.battleship');
    const tr = useTranslations('play.room');
    const errorText = useErrorText();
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
  const [statusMsg, setStatusMsg] = useState<'waiting' | 'connected'>('waiting');
  const [roomId, setRoomId] = useState('');

  const {
    room,
    playerId,
    phase,
    myState,
    enemyShots,
    currentTurnPlayerId,
    winner,
    endReason,
    error,
    placedShips,
    isVertical,
    handlePlaceShip,
    placeNextAvailableShip,
    rotatePlacedShip,
    rotateShip,
    resetPlacement,
    readyUp,
    fire,
    restart,
    link,
    leaveRoom,
    joinRoom: hookJoinRoom,
    roomPending,
    openSocket,
    sunkEnemyShips,
    enemySunkTypes,
    revealedEnemyShips,
    localShots,
    joinError: hookJoinError,
    moveShip,
  } = useBattleship(user?.username || '', user?.id || (user as any)?._id);

  const isMyTurn = currentTurnPlayerId === playerId;
  const opponent = room?.players.find(p => p.id !== playerId);
  const allShipsPlaced = placedShips.length === SHIPS_CONFIG.length;

  const handleShipDrop = useCallback((shipType: string, x: number, y: number, offsetX: number, offsetY: number) => {
    const targetX = Math.max(0, Math.min(9, x - offsetX));
    const targetY = Math.max(0, Math.min(9, y - offsetY));
    
    const isUnplaced = !placedShips.some(s => s.type === shipType);
    if (isUnplaced) {
      handlePlaceShip(shipType, targetX, targetY, isVertical);
    } else {
      moveShip(shipType as any, targetX, targetY);
    }
  }, [placedShips, isVertical, handlePlaceShip, moveShip]);

  // Handle Space to rotate
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Not while typing; Space on a focused grid cell still rotates (the tip promises it)
      if (isTypingTarget(e.target)) return;
      if (e.code === 'Space' && phase === 'placement' && !myState?.ready) {
        e.preventDefault();
        rotateShip();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, myState?.ready, rotateShip]);

  // ── Screen transitions (reactive, driven by hook state) ─────────

  // lobby → waiting: fires as soon as server confirms room_joined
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

  // waiting → playing: fires when 2nd player joins
  useEffect(() => {
    if (room && room.players.length >= 2 && screenRef.current === 'waiting') {
      setScreen('playing');
    }
  }, [room, setScreen]);

  // playing → finished
  useEffect(() => {
    if (phase === 'finished' && winner) {
      setScreen('finished');
    }
  }, [phase, winner, setScreen]);

  // finished → playing (Rematch initiated by either player)
  useEffect(() => {
    if (phase === 'placement' && screenRef.current === 'finished') {
      setScreen('playing');
    }
  }, [phase, setScreen]);

  // Status message
  useEffect(() => {
    if (room) {
      setStatusMsg(room.players.length < 2 ? 'waiting' : 'connected');
    }
  }, [room?.players.length]);

  const handleCreateRoom = () => {
    if (!user) { setShowLogin(true); return; }
    const newId = Math.random().toString(36).slice(2, 8).toUpperCase();
    if (!hookJoinRoom(newId, 'create')) return;
    setRoomId(newId);
    setJoinError('');
  };

  const joinByCode = (code: string) => {
    if (!user) { setShowLogin(true); return; }
    const id = code.trim().toUpperCase();
    if (!id) { setJoinError('Please enter a room code.'); return; }
    if (!hookJoinRoom(id, 'join')) return;
    setJoinError('');
    setRoomId(id);
  };
  const handleJoinRoom = () => joinByCode(joinInput);

  // Connect while the signed-in player reads the lobby, so a click only waits for the room.
  useWarmSocket(!isLoading && !!user && screen === 'lobby', openSocket);

  // Invite links (/games/battleship?room=CODE): fill the code in and join like the Join button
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
    setStatusMsg('waiting');
  };

  const handleRematch = () => {
    restart();
  };

  // Ships remaining count
  const getShipsRemaining = () => {
    if (!myState?.ships) return SHIPS_CONFIG.length;
    return myState.ships.filter(s => s.hits < s.length).length;
  };

  return (
    <>
      {showLogin && (
        <LoginModal
          title={tr("loginTitle")}
          subtitle={tr("loginSubtitle", { game: "Battleship" })}
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}

      <div className="flex flex-col items-center gap-6 mx-auto max-w-6xl px-4 pb-12">
        {/* Header */}
        <div className="w-full text-center sm:text-left">
          <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">
            Battle<span className="text-pen">ship</span>
          </h1>
          <p className="text-sm text-foreground-secondary mt-0.5">
            {t('subtitle')}
          </p>
        </div>

        {/* ── LOBBY ─────────────────────────────────────────────── */}
        {screen === 'lobby' && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="sheet taped relative divide-y divide-dashed divide-border-hover [--tape-rot:2deg] [--tape-x:30%] w-full max-w-md mx-auto"
          >
            <div className="relative space-y-4 p-5 sm:p-6">
              <h2 className={`${HEADING} text-[1.6rem] leading-none`}>{tr("createTitle")}</h2>
              <p className="text-sm text-foreground-secondary">{tr("createBody")}</p>
              <button
                onClick={handleCreateRoom}
                disabled={roomPending}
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
                  onKeyDown={(e) => e.key === 'Enter' && handleJoinRoom()}
                  placeholder={tr("codePlaceholder")}
                  maxLength={6}
                  className={`${INPUT} min-w-0 flex-1 font-mono uppercase tracking-widest`}
                />
                <button
                  onClick={handleJoinRoom}
                  disabled={roomPending}
                  aria-busy={roomPending}
                  className={`btn-pencil h-11 shrink-0 px-4 text-[14px] ${FOCUS}`}
                >
                  {tr("join")}
                </button>
              </div>
              {(joinError || hookJoinError) && <p role="alert" className="font-hand text-[15px] font-bold text-pen">{errorText(joinError || hookJoinError)}</p>}
            </div>
          </motion.div>
        )}

        {/* ── WAITING ─────────────────────────────────────────────── */}
        {screen === 'waiting' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md mx-auto text-center"
          >
            <div className="sheet taped relative space-y-5 rounded-[6px] p-8">
              <div className="mx-auto h-12 w-12 rounded-full border-[3px] border-accent border-t-transparent motion-safe:animate-spin" />
              <h2 className={`${HEADING} text-[1.7rem] leading-tight`}>{tr(statusMsg)}</h2>

              <div className="sticky-note relative mx-auto max-w-xs p-5 [--note-rot:-1.5deg]">
                <p className={`${LABEL} mb-1 text-[#5b5230]`}>{tr("code")}</p>
                <div className="flex items-center justify-center gap-3">
                  <p className="text-4xl font-extrabold text-accent font-mono tracking-widest">{roomId}</p>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(roomId);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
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
                <p className="mt-2 font-hand text-[15px] text-[#5b5230]">{tr("share")}</p>
                <p className="mt-1 font-hand text-[14px] font-bold text-pen">{tr("closesSoon")}</p>
              </div>

              <div className="space-y-1 text-sm text-foreground-secondary">
                {room?.players.map((p) => (
                  <div key={p.id} className="flex items-center justify-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-accent" />
                    <span>{p.username}</span>
                    {p.id === playerId && <span className="text-xs text-foreground-muted">{tr("you")}</span>}
                  </div>
                ))}
              </div>

              <button onClick={handleLeaveRoom} className={`font-hand text-[16px] font-bold text-foreground-secondary underline decoration-dashed underline-offset-4 transition-colors hover:text-pen ${FOCUS}`}>
                {tr("cancel")}
              </button>
            </div>
          </motion.div>
        )}

        {/* ── PLAYING / FINISHED ─────────────────────────────────── */}
        {(screen === 'playing' || screen === 'finished') && (
          <div className="w-full flex flex-col items-center gap-8">
            <RoomLinkNotice link={link} className="w-full" />
            {/* Top Bar */}
            <div className="sheet relative flex w-full flex-col items-center justify-between gap-4 rounded-[6px] p-4 md:flex-row">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-accent text-accent" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="5" r="2" />
                    <path d="M12 7v14M8 11h8M5 14a7 7 0 0 0 14 0" />
                  </svg>
                </div>
                <div>
                  <h2 className="font-hand text-[22px] font-bold leading-none text-accent">Battleship</h2>
                  <div className="flex items-center gap-2">
                    <p className={`${LABEL} text-foreground-muted`}>{tr("room")} <span className="font-mono text-accent">{roomId}</span></p>
                    {user?.username && opponent?.username && (
                      <HeadToHeadBadge
                        player1={user.username}
                        player2={opponent.username}
                        gameType="battleship"
                        compact
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-8">
                {room?.players.map(p => (
                  <div key={p.id} className={`flex flex-col items-center rounded-[4px] px-4 py-2 transition-colors ${
                    currentTurnPlayerId === p.id && phase === 'battle'
                      ? p.id === playerId
                        ? 'bg-[rgb(255_219_51/0.32)]'
                        : 'bg-pen-light'
                      : ''
                  }`}>
                    <span className={`font-hand text-[13px] font-bold uppercase tracking-[0.12em] ${
                      currentTurnPlayerId === p.id && phase === 'battle'
                        ? p.id === playerId
                          ? 'text-accent'
                          : 'text-pen'
                        : 'text-foreground-muted'
                    }`}>
                      {p.id === playerId ? t('you') : t('enemy')}
                    </span>
                    <span className="text-sm font-bold text-foreground">{p.username}</span>
                  </div>
                ))}
              </div>

              <div aria-live="polite" className={`rounded-[8px] border-[1.5px] px-4 py-1.5 font-hand text-[17px] font-bold transition-colors ${
                phase === 'placement'
                  ? 'border-tape-gold/70 bg-[rgb(255_219_51/0.3)] text-foreground'
                  : phase === 'battle'
                    ? isMyTurn
                      ? 'border-accent bg-accent text-white'
                      : 'border-pen/40 bg-pen-light text-pen'
                    : 'border-border bg-surface text-foreground-muted'
              }`}>
                {phase === 'placement' ? t('phase.placement') : phase === 'battle' ? (isMyTurn ? t('phase.myTurn') : t('phase.enemyTurn')) : t('phase.over')}
              </div>
            </div>

            {/* GAME OVER BANNER */}
            <AnimatePresence>
              {screen === 'finished' && winner && (
                <motion.div
                  initial={{ opacity: 0, height: 0, y: -20 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  className="w-full overflow-hidden px-2 pt-3"
                >
                  <div
                    role="status"
                    className="sticky-note taped relative mb-6 flex w-full flex-col items-center justify-between gap-5 p-6 md:flex-row [--note-rot:-0.4deg]"
                    style={{ '--note-color': winner.id === '' ? 'var(--sticky-blue)' : winner.id === playerId ? 'var(--sticky-green)' : 'var(--sticky-pink)' } as React.CSSProperties}
                  >
                    <div className="flex items-center gap-5">
                      <span aria-hidden="true" className="stamp stamp-in h-16 w-16 shrink-0 bg-paper/85 text-[17px] [--stamp-delay:0.2s] [--stamp-rot:-12deg]">
                        {winner.id === '' ? t('stampNoResult') : winner.id === playerId ? t('stampWin') : t('stampLoss')}
                      </span>
                      <div>
                        <h2 className="font-hand text-[2.2rem] font-bold leading-none">
                          {winner.id === '' ? t('noResultTitle') : winner.id === playerId ? tr('victory') : t('defeat')}
                        </h2>
                        <p className="mt-1.5 font-medium text-[#5b5230]">
                          {winner.id === ''
                            ? t('noResultBody')
                            : winner.id === playerId
                            ? endReason === 'disconnect'
                              ? tr('opponentLeftWin')
                              : endReason === 'timeout'
                              ? t('timeoutWin')
                              : t('sankAll')
                            : endReason === 'disconnect'
                            ? tr('youLeft')
                            : endReason === 'timeout'
                            ? t('timeoutLoss')
                            : t('sankYours', { name: winner.name })}
                        </p>
                      </div>
                    </div>

                    <div className="flex w-full flex-col items-center gap-2 md:w-auto">
                      <RematchFromNote from={link.rematchSent ? null : link.rematchFrom} />
                      <button
                        onClick={handleRematch}
                        disabled={!room || room.players.length < 2 || link.rematchSent || link.lost || link.gone}
                        aria-busy={link.rematchSent}
                        className={`${BTN_PRIMARY} w-full px-8 md:w-auto`}
                      >
                        {link.rematchSent ? tr('rematchSent') : room && room.players.length >= 2 ? tr('playAgain') : tr('waiting')}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Boards */}
            <div className="w-full flex flex-col lg:flex-row items-center lg:items-start justify-center gap-12">
              {/* LEFT: Your Fleet */}
              <div className="flex flex-col gap-4 w-full max-w-[390px]">
                <h3 className={`${LABEL} text-center text-pen`}>
                  {t('yourFleet')}
                </h3>
                <Grid
                  ships={phase === 'placement' ? placedShips : (myState?.ships || [])}
                  shots={enemyShots}
                  showShips={true}
                  disabled={phase !== 'placement' || myState?.ready}
                  onCellClick={placeNextAvailableShip}
                  onCellContextMenu={(x, y) => {
                    const ship = placedShips.find(s => {
                      if (s.vertical) return s.x === x && y >= s.y && y < s.y + s.length;
                      return y === s.y && x >= s.x && x < s.x + s.length;
                    });
                    if (ship) {
                      rotatePlacedShip(ship.type);
                    } else {
                      rotateShip();
                    }
                  }}
                  onShipDrop={handleShipDrop}
                  isOwnBoard={true}
                />

                {/* Ship Status in Battle Phase — computed from enemyShots for realtime accuracy */}
                {phase !== 'placement' && myState?.ships && (() => {
                  // Count hits per ship from enemyShots (updates immediately via bs_fire_result)
                  const shipsWithLiveHits = myState.ships.map((ship) => {
                    const hitCount = enemyShots.filter((shot) => {
                      if (shot.result === 'miss') return false;
                      if (ship.vertical) {
                        return shot.x === ship.x && shot.y >= ship.y && shot.y < ship.y + ship.length;
                      } else {
                        return shot.y === ship.y && shot.x >= ship.x && shot.x < ship.x + ship.length;
                      }
                    }).length;
                    return { ...ship, liveHits: hitCount };
                  });

                  return (
                    <div className="sheet relative space-y-3 rounded-[6px] p-4">
                      <div className="flex items-center justify-between">
                        <p className={`${LABEL} text-pen`}>{t('fleetStatus')}</p>
                        <span className="font-hand text-[14px] font-bold text-accent">
                          {t('afloat', { left: shipsWithLiveHits.filter(s => s.liveHits < s.length).length, total: shipsWithLiveHits.length })}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-1.5">
                        {shipsWithLiveHits.map((ship) => {
                          const isSunk = ship.liveHits >= ship.length;
                          const label = t(`ships.${ship.type}`);
                          return (
                            <div
                              key={ship.type}
                              className={`flex items-center justify-between border-b border-[color:var(--rule-major)] px-2 py-2 text-xs transition-colors last:border-b-0 ${
                                isSunk ? 'text-pen' : 'text-foreground'
                              }`}
                            >
                              <span className={`font-bold ${isSunk ? 'line-through decoration-2' : ''}`}>
                                {label}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <div className="flex gap-1">
                                  {Array.from({ length: ship.length }).map((_, i) => (
                                    <div
                                      key={i}
                                      className={`w-3 h-3 rounded-full border transition-all ${
                                        i < ship.liveHits
                                          ? 'border-pen bg-pen'
                                          : 'border-accent/50 bg-accent/15'
                                      }`}
                                    />
                                  ))}
                                </div>
                                {isSunk && <span className="ml-1 font-hand text-[13px] font-bold">{t('sunk')}</span>}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>
              {/* RIGHT: Placement Controls OR Enemy Waters */}
              {phase === 'placement' ? (
                <div className="flex flex-col w-full max-w-sm">
                  {/* Placement Controls */}
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="sheet taped relative space-y-4 rounded-[6px] p-5 [--tape-x:70%]"
                  >
                    {/* Orientation & Tips */}
                    <div className="mb-2 rounded-[4px] bg-[rgb(255_219_51/0.3)] p-3.5">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="font-hand text-[15px] font-bold text-foreground">{t('direction')}</span>
                        <span className="rounded-[6px] border-[1.5px] border-accent/40 bg-surface px-2 py-0.5 font-hand text-[14px] font-bold text-accent">
                          {isVertical ? t('vertical') : t('horizontal')}
                        </span>
                      </div>
                      <p className="text-[12px] leading-relaxed text-foreground-secondary">
                        {t.rich('tip', {
                          b: (chunks) => <strong className="text-foreground">{chunks}</strong>,
                          kbd: (chunks) => <kbd className="px-1.5 py-0.5 bg-surface border border-border rounded font-mono shadow-sm mx-0.5">{chunks}</kbd>,
                        })}
                      </p>
                    </div>

                    {/* Unplaced Ships List */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <p className={`${LABEL} text-pen`}>{t('unplaced')}</p>
                        <span className="font-hand text-[13px] text-foreground-muted">{t('dragHint')}</span>
                      </div>
                      
                      <div className="flex flex-col gap-3 min-h-[160px]">
                        {SHIPS_CONFIG.filter(s => !placedShips.some(ps => ps.type === s.type)).map((ship) => {
                          const colors = SHIP_COLORS[ship.type as keyof typeof SHIP_COLORS];
                          return (
                            <div 
                              key={ship.type}
                              draggable={!myState?.ready}
                              onDragStart={(e) => {
                                e.dataTransfer.setData('shipType', ship.type);
                                e.dataTransfer.setData('offsetX', '0');
                                e.dataTransfer.setData('offsetY', '0');
                              }}
                              className={`flex items-center justify-between rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-4 py-3 ${!myState?.ready ? 'lift cursor-grab active:cursor-grabbing' : ''}`}
                            >
                              <div className="flex flex-col">
                                <span className="text-sm font-bold text-foreground">{t(`ships.${ship.type}`)}</span>
                                <span className="text-xs text-foreground-muted">{t('size', { n: ship.length })}</span>
                              </div>
                              {/* Preview of ship */}
                              <div className="flex flex-row gap-0.5">
                                {Array.from({ length: ship.length }).map((_, i) => (
                                  <div key={i} className={`w-5 h-5 rounded-sm shadow-inner opacity-80 ${colors?.bg || 'bg-slate-500'}`} />
                                ))}
                              </div>
                            </div>
                          );
                        })}
                        {allShipsPlaced && (
                          <div className="flex flex-1 flex-col items-center justify-center rounded-[6px] border-2 border-dashed border-border p-4 text-center">
                            <span className="stamp stamp-in h-12 w-12 bg-paper/80 text-[13px] [--stamp-rot:-10deg]" aria-hidden="true">{t('okStamp')}</span>
                            <span className="mt-2 font-hand text-[17px] font-bold text-accent">{t('allPlaced')}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <button
                        onClick={rotateShip}
                        disabled={allShipsPlaced}
                        className={`btn-pencil h-10 min-h-10 px-3 text-[13px] ${FOCUS}`}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path></svg>
                        {t('rotate', { dir: isVertical ? t('dirV') : t('dirH') })}
                      </button>
                      <button
                        onClick={resetPlacement}
                        disabled={myState?.ready}
                        className={`inline-flex h-10 min-h-10 items-center justify-center gap-1.5 rounded-[10px] border-[1.5px] border-border bg-surface px-3 text-[13px] font-bold text-foreground-secondary transition-colors hover:border-pen hover:text-pen disabled:pointer-events-none disabled:opacity-40 ${FOCUS}`}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path></svg>
                        {t('reset')}
                      </button>
                    </div>

                    <button
                      onClick={readyUp}
                      disabled={!allShipsPlaced || myState?.ready}
                      className={`${BTN_PRIMARY} mt-2 w-full`}
                    >
                      {myState?.ready ? t('waitingEnemy') : allShipsPlaced ? t('lockReady') : t('placeMore', { count: SHIPS_CONFIG.length - placedShips.length })}
                    </button>
                  </motion.div>
                </div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex flex-col gap-4 w-full max-w-[390px]"
                >
                  <h3 className={`${LABEL} text-center text-pen`}>
                    {t('enemyWaters')}
                  </h3>
                  <Grid
                    shots={localShots}
                    onCellClick={fire}
                    activeTurn={isMyTurn}
                    disabled={!isMyTurn || phase === 'finished'}
                    isOwnBoard={false}
                    revealedShips={revealedEnemyShips.length > 0 ? revealedEnemyShips : sunkEnemyShips}
                  />

                  {/* Enemy Fleet Tracker */}
                  <div className="sheet relative space-y-3 rounded-[6px] p-4">
                    <div className="flex items-center justify-between">
                      <p className={`${LABEL} text-pen`}>{t('enemyFleet')}</p>
                      <span className="font-hand text-[14px] font-bold text-accent">
                        {t('remaining', { left: SHIPS_CONFIG.length - enemySunkTypes.length, total: SHIPS_CONFIG.length })}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {SHIPS_CONFIG.map((ship) => {
                        const isSunk = enemySunkTypes.includes(ship.type);
                        return (
                          <div
                            key={ship.type}
                            className={`flex items-center justify-between border-b border-[color:var(--rule-major)] px-2 py-2 text-xs transition-colors last:border-b-0 ${
                              isSunk ? 'text-pen' : 'text-foreground'
                            }`}
                          >
                            <span className={`font-bold ${isSunk ? 'line-through decoration-2' : ''}`}>
                              {t(`ships.${ship.type}`)}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <div className={`flex gap-1 ${isSunk ? 'opacity-40' : ''}`}>
                                {Array.from({ length: ship.length }).map((_, i) => (
                                  <div
                                    key={i}
                                    className={`w-3 h-3 rounded-full border transition-all ${
                                      isSunk
                                        ? 'border-pen bg-pen/70'
                                        : 'border-foreground-muted/50 bg-foreground-muted/20'
                                    }`}
                                  />
                                ))}
                              </div>
                              {isSunk && <span className="ml-1 font-hand text-[13px] font-bold">{t('sunk')}</span>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Leave button */}
            <button
              onClick={handleLeaveRoom}
              className={`rounded-[10px] border-[1.5px] border-border bg-surface px-6 py-2 text-sm font-semibold text-foreground-muted transition-colors hover:border-pen hover:text-pen ${FOCUS}`}
            >
              {tr('leaveRoom')}
            </button>

          </div>
        )}
      </div>
    </>
  );
}
