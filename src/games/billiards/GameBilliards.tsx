"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Matter from "matter-js";
import { usePhysicsEngine } from "./usePhysicsEngine";
import { useCanvasRenderer } from "./useCanvasRenderer";
import { useAiming, type ShotPayload } from "./useAiming";
import { useBilliardsRules } from "./useBilliardsRules";
import { useBallInHand } from "./useBallInHand";
import { TABLE_WIDTH, TABLE_HEIGHT, BALL_CONFIGS, MAX_FORCE } from "./constants";
import { CueStickPowerGauge } from "./components/CueStickPowerGauge";
import { PottedBallsTray } from "./components/PottedBallsTray";
import { BilliardsLobby } from "./components/BilliardsLobby";
import { useBilliardsMultiplayer } from "./useBilliardsMultiplayer";
import { useAuth } from "@/components/auth/AuthProvider";
import { LoginModal } from "@/components/auth/LoginModal";
import { useRoomDeepLink } from "@/lib/roomDeepLink";
import { useWarmSocket } from "@/hooks/useRoomRequest";
import { RoomLinkNotice, RematchFromNote } from "@/components/shared/RoomLinkNotice";
import { isActivationTarget, isTypingTarget } from "@/lib/keyTargets";
import { HeadToHeadBadge } from "@/components/shared/HeadToHeadBadge";
import { ResultNote } from "@/components/notebook/ResultNote";
import { BTN_PRIMARY, FOCUS } from "@/components/wall/ui";
import type { SignedMatchResult } from "@/types/socket";
import { isSignedRecorder, relayedStats, signedMatchData, signedMatchPlayers } from "@/lib/signedMatch";
import { useTranslations } from "next-intl";
import { useRuleText } from "./ruleText";

const { Body } = Matter;

// ─── Types ──────────────────────────────────────────────────────────────────

export type GamePhase = "idle" | "aiming" | "shooting";

export function GameBilliards() {
  const t = useTranslations("play.billiards");
  const tr = useTranslations("play.room");
  const ruleText = useRuleText();
  const { user, isLoading } = useAuth();
  const [showLogin, setShowLogin] = useState(false);
  const [joinInput, setJoinInput] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const [canvasScale, setCanvasScale] = useState(1);
  const [phase, setPhase] = useState<GamePhase>("idle");
  const mountedRef = useRef(false);
  const phaseRef = useRef<GamePhase>("idle");
  const ballStopCheckRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [foulFlash, setFoulFlash] = useState(false);
  const [aimPower, setAimPower] = useState(0);
  const [isAiming, setIsAiming] = useState(false);
  const [copiedRoomCode, setCopiedRoomCode] = useState(false);
  const lastAimEmitRef = useRef<number>(0);
  const lastPhysicsTickEmitRef = useRef<number>(0);
  const matchSavedRef = useRef(false);
  const matchSubmittedToApiRef = useRef(false);
  const fallbackSubmitTimerRef = useRef<NodeJS.Timeout | null>(null);
  /** The server-signed result of the current rack (set by billiards_match_result / a forfeit). */
  const [signedResult, setSignedResult] = useState<SignedMatchResult | null>(null);

  // Physics engine
  const {
    engineRef,
    ballsRef,
    cueBallRef,
    pocketsRef,
    init: initPhysics,
    startLoop: startPhysicsLoop,
    stopLoop: stopPhysicsLoop,
    cleanup: cleanupPhysics,
    areAllBallsStopped,
    snapAllBallsToStop,
    resetBalls,
    respotCueBall,
    removeBall,
    syncSettledBalls,
    setOnTick,
  } = usePhysicsEngine();

  // Canvas renderer
  const {
    canvasRef,
    startRenderLoop,
    stopRenderLoop,
    addSinkingBall,
    clearSinkingBalls,
  } = useCanvasRenderer();

  // Game rules
  const {
    rulesState,
    rulesRef,
    onShotStart,
    previewShotWinner,
    notePotted,
    evaluateShot,
    resetRules,
    setBallInHand,
    syncRulesState,
    startCollisionDetection,
    stopCollisionDetection,
  } = useBilliardsRules();

  // ── Restart local state ──────────────────────────────────────────────────
  const handleRestartLocal = useCallback(() => {
    if (ballStopCheckRef.current) {
      clearInterval(ballStopCheckRef.current);
      ballStopCheckRef.current = null;
    }

    stopCollisionDetection();
    clearSinkingBalls();

    const result = resetBalls();
    if (result) {
      resetRules();
      setPhase("aiming");
      phaseRef.current = "aiming";
      setFoulFlash(false);
      setAimPower(0);
      setIsAiming(false);
      matchSavedRef.current = false;
      matchSubmittedToApiRef.current = false;
      setSignedResult(null);
      if (fallbackSubmitTimerRef.current) {
        clearTimeout(fallbackSubmitTimerRef.current);
        fallbackSubmitTimerRef.current = null;
      }

      if (engineRef.current) {
        startCollisionDetection(engineRef.current, handleRemoveBall);
      }
    }
  }, [resetBalls, resetRules, stopCollisionDetection, clearSinkingBalls, startCollisionDetection, engineRef]);

  // ── Multiplayer Hook ─────────────────────────────────────────────────────
  const multiplayer = useBilliardsMultiplayer({
    onRemoteAim: (data) => {
      setRemoteAim({
        aimDir: data.aimDir,
        power: data.power,
        isDragging: data.power > 0.001,
      });
    },
    onRemoteShoot: (data) => {
      setRemoteAim(null);

      // 1. Pre-align ball coordinates from shooter so trajectories match identically
      if (data.initialBalls && data.initialBalls.length > 0) {
        for (const bData of data.initialBalls) {
          const body = ballsRef.current.find((b) => b.label === `ball-${bData.id}`);
          if (body) {
            Body.setPosition(body, { x: bData.x, y: bData.y });
            Body.setVelocity(body, { x: 0, y: 0 });
          }
        }
      }
      if (data.cueBallPos && cueBallRef.current) {
        Body.setPosition(cueBallRef.current, data.cueBallPos);
        Body.setVelocity(cueBallRef.current, { x: 0, y: 0 });
      }

      // 2. Apply impulse
      const cueBall = cueBallRef.current;
      if (cueBall) {
        const forceMagnitude = data.power * MAX_FORCE;
        Body.applyForce(cueBall, cueBall.position, {
          x: data.aimDir.x * forceMagnitude,
          y: data.aimDir.y * forceMagnitude,
        });
      }
      setPhase("shooting");
      phaseRef.current = "shooting";
      onShotStart();
      waitForBallsToStop(false);
    },
    onRemoteSyncPhysics: (data) => {
      // If we are the non-shooter, mirror the shooter's physics in real time
      if (!multiplayer.isMyTurn(rulesState.currentPlayer)) {
        if (data.sunkBall) {
          const ball = ballsRef.current.find(
            (b) => b.label === `ball-${data.sunkBall!.id}`
          );
          if (ball) {
            notePotted(data.sunkBall.id);
            addSinkingBall(ball.label, ball.position, {
              x: data.sunkBall.pocketX,
              y: data.sunkBall.pocketY,
            });
            removeBall(ball);
          }
        }
        for (const bData of data.balls) {
          const body = ballsRef.current.find((b) => b.label === `ball-${bData.id}`);
          if (body) {
            Body.setPosition(body, { x: bData.x, y: bData.y });
            Body.setVelocity(body, { x: bData.vx, y: bData.vy });
          }
        }
      }
    },
    onRemoteSettled: (data) => {
      syncSettledBalls(data.balls);
      syncRulesState({
        currentPlayer: data.currentPlayer,
        player1: {
          group: data.assignedTypes[1],
          pottedBalls: data.pottedHistory[1],
        },
        player2: {
          group: data.assignedTypes[2],
          pottedBalls: data.pottedHistory[2],
        },
        groupsAssigned: Boolean(data.assignedTypes[1] || data.assignedTypes[2]),
        gameOver: data.winner !== null,
        winner: data.winner,
        ballInHand: data.ballInHand,
        turnMessage: data.statusMessage,
        foulMessage: data.fouled ? data.statusMessage : "",
      });

      if (data.fouled) {
        setFoulFlash(true);
        setTimeout(() => setFoulFlash(false), 2000);
      }

      if (data.winner !== null) {
        setPhase("idle");
        phaseRef.current = "idle";
      } else {
        setPhase("aiming");
        phaseRef.current = "aiming";
      }
    },
    onRemoteBallInHandMove: (data) => {
      if (cueBallRef.current) {
        Body.setPosition(cueBallRef.current, { x: data.x, y: data.y });
        Body.setVelocity(cueBallRef.current, { x: 0, y: 0 });
      }
    },
    onRemoteBallInHandConfirm: (data) => {
      if (cueBallRef.current) {
        Body.setPosition(cueBallRef.current, { x: data.x, y: data.y });
        Body.setVelocity(cueBallRef.current, { x: 0, y: 0 });
      }
      setBallInHand(false);
    },
    onGameStarted: () => {
      handleRestartLocal();
      setPhase("aiming");
      phaseRef.current = "aiming";
    },
    onGameRestarted: () => {
      handleRestartLocal();
    },
    onGameOver: ({ winner, reason }) => {
      setPhase("idle");
      phaseRef.current = "idle";
      setIsAiming(false);
      setAimPower(0);
      setBallInHand(false);

      const isWinner = winner === multiplayer.myPlayerNum;
      let displayReason = rulesState.winReason;
      if (reason === "disconnect") {
        displayReason = isWinner
          ? "Opponent left the match — you win!"
          : "You left the match.";
      }

      syncRulesState({
        gameOver: true,
        winner,
        winReason: displayReason,
      });
    },
    onMatchResult: (result) => {
      setSignedResult(result);
    },
    onUnconfirmed: () => {
      // No agreed winner: the rack ends without a record and both players may rematch
      setPhase("idle");
      phaseRef.current = "idle";
      setIsAiming(false);
      setAimPower(0);
      setBallInHand(false);
      syncRulesState({
        gameOver: true,
        winner: null,
        winReason: "The rack result could not be confirmed, so nothing was recorded.",
      });
    },
    onMatchSaved: ({ users }) => {
      matchSavedRef.current = true;
      if (fallbackSubmitTimerRef.current) {
        clearTimeout(fallbackSubmitTimerRef.current);
        fallbackSubmitTimerRef.current = null;
      }
      try {
        const stored = localStorage.getItem("game-portal-user");
        if (stored && users && Array.isArray(users)) {
          const u = JSON.parse(stored);
          const updated = relayedStats(users, u.id);
          if (updated) {
            Object.assign(u, updated);
            localStorage.setItem("game-portal-user", JSON.stringify(u));
            if (typeof window !== "undefined") {
              window.dispatchEvent(new CustomEvent("userProfileUpdated"));
            }
          }
        }
      } catch {}
    },
  });

  // ── Ball removal in pockets ──────────────────────────────────────────────
  const handleRemoveBall = useCallback(
    (ball: Matter.Body, pocketPos?: { x: number; y: number }) => {
      if (pocketPos) {
        addSinkingBall(ball.label, ball.position, pocketPos);

        // If online shooter, broadcast this sinking ball immediately to opponent
        if (multiplayer.isMyTurn(rulesState.currentPlayer)) {
          multiplayer.sendPhysicsTick({
            balls: ballsRef.current
              .filter((b) => b.parent === b && b !== ball)
              .map((b) => ({
                id: Number(b.label.replace("ball-", "")),
                x: Math.round(b.position.x * 10) / 10,
                y: Math.round(b.position.y * 10) / 10,
                vx: Math.round(b.velocity.x * 100) / 100,
                vy: Math.round(b.velocity.y * 100) / 100,
              })),
            sunkBall: {
              id: Number(ball.label.replace("ball-", "")),
              pocketX: pocketPos.x,
              pocketY: pocketPos.y,
            },
          });
        }
      }
      removeBall(ball);
    },
    [addSinkingBall, removeBall, multiplayer, rulesState.currentPlayer, ballsRef]
  );

  // ── Waiting for balls to settle ──────────────────────────────────────────
  const waitForBallsToStop = useCallback(
    (isShooter: boolean) => {
      if (ballStopCheckRef.current) clearInterval(ballStopCheckRef.current);
      ballStopCheckRef.current = setInterval(() => {
        if (areAllBallsStopped()) {
          if (ballStopCheckRef.current) {
            clearInterval(ballStopCheckRef.current);
            ballStopCheckRef.current = null;
          }
          snapAllBallsToStop();

          // The opponent cross-checks the shooter's report with the result of its own simulation
          if (!isShooter) multiplayer.noteLocalWinner(previewShotWinner());

          if (isShooter) {
            const result = evaluateShot(respotCueBall);

            if (result.foul) {
              setFoulFlash(true);
              setTimeout(() => setFoulFlash(false), 2000);
            }

            if (result.gameResult.type === "win") {
              setPhase("idle");
              phaseRef.current = "idle";
            } else {
              setPhase("aiming");
              phaseRef.current = "aiming";
            }

            // Sync with opponent
            const allBallData = BALL_CONFIGS.map((cfg) => {
              const b = ballsRef.current.find((item) => item.label === cfg.label);
              return {
                id: cfg.number,
                x: b ? b.position.x : -100,
                y: b ? b.position.y : -100,
                vx: 0,
                vy: 0,
                isPotted: !b,
              };
            });

            multiplayer.sendSettled({
              balls: allBallData,
              currentPlayer: rulesRef.current.currentPlayer,
              assignedTypes: {
                1: rulesRef.current.player1.group,
                2: rulesRef.current.player2.group,
              },
              pottedHistory: {
                1: rulesRef.current.player1.pottedBalls,
                2: rulesRef.current.player2.pottedBalls,
              },
              winner: rulesRef.current.winner,
              ballInHand: rulesRef.current.ballInHand,
              fouled: Boolean(result.foul),
              statusMessage: result.message,
            });
          }
        }
      }, 50);
    },
    [areAllBallsStopped, snapAllBallsToStop, evaluateShot, previewShotWinner, respotCueBall, multiplayer, ballsRef, rulesRef]
  );

  // ── Ball in Hand hook ────────────────────────────────────────────────────
  const handleBallInHandMove = useCallback(
    (pos: { x: number; y: number }) => {
      if (multiplayer.isMyTurn(rulesState.currentPlayer)) {
        multiplayer.sendBallInHandMove(pos);
      }
    },
    [multiplayer, rulesState.currentPlayer]
  );

  const handleBallInHandConfirm = useCallback(
    (pos?: { x: number; y: number }) => {
      setBallInHand(false);
      if (multiplayer.isMyTurn(rulesState.currentPlayer) && pos) {
        multiplayer.sendBallInHandConfirm(pos);
      }
    },
    [multiplayer, rulesState.currentPlayer, setBallInHand]
  );

  const {
    isDragging: isPlacingBall,
    isValid: isPlacementValid,
    confirmPlacement,
  } = useBallInHand({
    canvasRef,
    cueBallRef,
    ballsRef,
    active: rulesState.ballInHand && !rulesState.gameOver && (multiplayer.room?.players.length ?? 0) >= 2,
    enabled: multiplayer.isMyTurn(rulesState.currentPlayer) && !rulesState.gameOver && (multiplayer.room?.players.length ?? 0) >= 2,
    onConfirm: handleBallInHandConfirm,
    onMove: handleBallInHandMove,
    respotCueBall,
  });

  const ballInHandRenderStateRef = useRef({
    active: false,
    isValid: true,
    isDragging: false,
  });

  useEffect(() => {
    ballInHandRenderStateRef.current = {
      active: rulesState.ballInHand,
      isValid: isPlacementValid,
      isDragging: isPlacingBall,
    };
  }, [rulesState.ballInHand, isPlacementValid, isPlacingBall]);

  // Space or Enter shortcut for ball in hand
  useEffect(() => {
    if (!rulesState.ballInHand || !multiplayer.isMyTurn(rulesState.currentPlayer)) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || isActivationTarget(e.target)) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (isPlacementValid) {
          confirmPlacement();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [rulesState.ballInHand, isPlacementValid, confirmPlacement, multiplayer, rulesState.currentPlayer]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // ── Aiming Hook ──────────────────────────────────────────────────────────
  const canAim = useCallback(() => {
    return (
      phaseRef.current === "aiming" &&
      areAllBallsStopped() &&
      !rulesState.gameOver &&
      !rulesState.ballInHand &&
      multiplayer.isMyTurn(rulesState.currentPlayer) &&
      (multiplayer.room?.players.length ?? 0) >= 2
    );
  }, [areAllBallsStopped, rulesState.gameOver, rulesState.ballInHand, multiplayer, rulesState.currentPlayer]);

  const handleAimChange = useCallback(
    (power: number, dragging: boolean, aimDir?: { x: number; y: number }) => {
      setAimPower(power);
      setIsAiming(dragging);

      if (multiplayer.isMyTurn(rulesState.currentPlayer)) {
        const now = Date.now();
        if (!dragging) {
          multiplayer.sendAim({ cueAngle: 0, aimDir: { x: 1, y: 0 }, power: 0 });
        } else if (now - lastAimEmitRef.current > 40) {
          lastAimEmitRef.current = now;
          multiplayer.sendAim({
            cueAngle: 0,
            aimDir: aimDir || { x: 1, y: 0 },
            power,
          });
        }
      }
    },
    [multiplayer, rulesState.currentPlayer]
  );

  const onShot = useCallback(
    (payload: ShotPayload) => {
      setPhase("shooting");
      phaseRef.current = "shooting";
      onShotStart();

      if (multiplayer.isMyTurn(rulesState.currentPlayer)) {
        const initialBalls = ballsRef.current
          .filter((b) => b.parent === b)
          .map((b) => ({
            id: Number(b.label.replace("ball-", "")),
            x: Math.round(b.position.x * 10) / 10,
            y: Math.round(b.position.y * 10) / 10,
          }));

        multiplayer.sendShoot({
          cueAngle: 0,
          aimDir: payload.aimDir,
          power: payload.power,
          cueBallPos: cueBallRef.current
            ? { x: cueBallRef.current.position.x, y: cueBallRef.current.position.y }
            : undefined,
          initialBalls,
        });
      }

      waitForBallsToStop(true);
    },
    [onShotStart, multiplayer, rulesState.currentPlayer, waitForBallsToStop, ballsRef, cueBallRef]
  );

  const {
    getAimState,
    setRemoteAim,
    setGaugePower,
    triggerGaugeShot,
    attachListeners,
    detachListeners,
  } = useAiming(canvasRef, cueBallRef, canAim, onShot, handleAimChange);

  // ── Attach canvas listeners & recalculate scale when entering playing screen ────
  useEffect(() => {
    if (multiplayer.screen === "playing") {
      attachListeners();
      function handleResize() {
        if (!containerRef.current) return;
        const containerW = containerRef.current.clientWidth;
        const sidePanelsW = containerW >= 960 ? 100 : 80;
        const availableW = containerW - sidePanelsW;
        const scale = Math.min(1, Math.max(0.35, availableW / TABLE_WIDTH));
        setCanvasScale(scale);
      }
      handleResize();
      window.addEventListener("resize", handleResize);
      return () => {
        detachListeners();
        window.removeEventListener("resize", handleResize);
      };
    }
  }, [multiplayer.screen, attachListeners, detachListeners]);

  // ── Physics tick streaming from active shooter to opponent ───────────────
  useEffect(() => {
    setOnTick(() => {
      if (
        phaseRef.current === "shooting" &&
        multiplayer.isMyTurn(rulesState.currentPlayer)
      ) {
        const now = performance.now();
        if (now - lastPhysicsTickEmitRef.current >= 33) {
          lastPhysicsTickEmitRef.current = now;
          const ballsData = ballsRef.current
            .filter((b) => b.parent === b)
            .map((b) => ({
              id: Number(b.label.replace("ball-", "")),
              x: Math.round(b.position.x * 10) / 10,
              y: Math.round(b.position.y * 10) / 10,
              vx: Math.round(b.velocity.x * 100) / 100,
              vy: Math.round(b.velocity.y * 100) / 100,
            }));
          multiplayer.sendPhysicsTick({ balls: ballsData });
        }
      }
    });
    return () => {
      setOnTick(null);
    };
  }, [setOnTick, multiplayer, rulesState.currentPlayer, ballsRef]);

  // ── Init on mount ────────────────────────────────────────────────────────
  useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;

    const { engine } = initPhysics();
    startPhysicsLoop();
    startRenderLoop(
      () => ballsRef.current.filter((b) => b.parent === b),
      () => getAimState(),
      () => ballInHandRenderStateRef.current
    );
    attachListeners();

    startCollisionDetection(engine, handleRemoveBall);

    setPhase("aiming");
    phaseRef.current = "aiming";

    return () => {
      stopCollisionDetection();
      detachListeners();
      stopRenderLoop();
      stopPhysicsLoop();
      cleanupPhysics();
      if (ballStopCheckRef.current) {
        clearInterval(ballStopCheckRef.current);
        ballStopCheckRef.current = null;
      }
      if (fallbackSubmitTimerRef.current) {
        clearTimeout(fallbackSubmitTimerRef.current);
        fallbackSubmitTimerRef.current = null;
      }
      mountedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Record match when game ends ──────────────────────────────────────────
  // Only the server-signed result is recorded (the API rejects anything else)
  useEffect(() => {
    const signed = signedResult;
    if (signed && !matchSavedRef.current) {
      const isWinner = isSignedRecorder(signed, user?.username || "Guest");

      const submitMatch = () => {
        if (matchSubmittedToApiRef.current) return;
        matchSubmittedToApiRef.current = true;
        matchSavedRef.current = true;

        fetch("/api/matches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            gameType: "billiards",
            players: signedMatchPlayers(signed),
            duration: signed.duration,
            gameData: {
              roomId: signed.roomId,
              reason: rulesState.winReason,
              winner: rulesState.winner,
              mode: "online",
              signed: signedMatchData(signed),
            },
          }),
        })
          .then((r) => r.json())
          .then((data) => {
            if (data && data.users && Array.isArray(data.users)) {
              multiplayer.sendMatchSaved(data.users);
              try {
                const stored = localStorage.getItem("game-portal-user");
                if (stored) {
                  const u = JSON.parse(stored);
                  const updated = data.users.find(
                    (x: any) =>
                      (u.id && x.id === u.id) ||
                      (u._id && x._id === u._id) ||
                      (x.username && x.username === u.username)
                  );
                  if (updated) {
                    Object.assign(u, updated);
                    localStorage.setItem("game-portal-user", JSON.stringify(u));
                    if (typeof window !== "undefined") {
                      window.dispatchEvent(new CustomEvent("userProfileUpdated"));
                    }
                  }
                }
              } catch {}
            }
          })
          .catch(() => {});
      };

      if (isWinner) {
        submitMatch();
      } else {
        if (fallbackSubmitTimerRef.current) clearTimeout(fallbackSubmitTimerRef.current);
        fallbackSubmitTimerRef.current = setTimeout(() => {
          submitMatch();
        }, 1800);
      }
    }
  }, [signedResult, rulesState.winReason, rulesState.winner, multiplayer, user]);

  const handleRestart = useCallback(() => {
    if (!multiplayer.room || multiplayer.room.players.length < 2) {
      multiplayer.leaveRoom();
      return;
    }
    multiplayer.restartOnlineGame();
  }, [multiplayer]);

  const handleCopyCode = async () => {
    if (!multiplayer.roomId) return;
    try {
      await navigator.clipboard.writeText(multiplayer.roomId);
      setCopiedRoomCode(true);
      setTimeout(() => setCopiedRoomCode(false), 2000);
    } catch {}
  };

  const handleCreateRoom = useCallback(() => {
    if (!user) {
      setShowLogin(true);
      return;
    }
    multiplayer.createRoom(user.username);
  }, [user, multiplayer]);

  const handleJoinRoom = useCallback(
    (code: string) => {
      if (!user) {
        setShowLogin(true);
        return;
      }
      multiplayer.joinRoom(code, user.username);
    },
    [user, multiplayer]
  );

  // Connect while the signed-in player reads the lobby, so a click only waits for the room.
  useWarmSocket(!isLoading && !!user && multiplayer.screen === "lobby", multiplayer.openSocket);

  // Invite links (/games/billiards?room=CODE): fill the code in and join like the Join button
  useRoomDeepLink({
    active: !isLoading && multiplayer.screen === "lobby",
    canJoin: !!user,
    onCode: setJoinInput,
    onJoin: handleJoinRoom,
    onNeedIdentity: () => setShowLogin(true),
  });

  const { currentPlayer, player1, player2, gameOver, winner, winReason, turnMessage, foulMessage, isBreakShot } = rulesState;

  const player1DisplayName =
    multiplayer.originalPlayers?.[0]?.username || multiplayer.room?.players[0]?.username || t("player1");

  const player2DisplayName =
    multiplayer.originalPlayers?.[1]?.username || multiplayer.room?.players[1]?.username || t("player2");

  const isCurrentTurnMine = multiplayer.isMyTurn(currentPlayer);

  // If in lobby or waiting screen, render the lobby UI
  if (multiplayer.screen === "lobby" || multiplayer.screen === "waiting") {
    return (
      <>
        {showLogin && (
          <LoginModal
            title={tr("loginTitle")}
            subtitle={tr("loginSubtitleOnline", { game: "8 Ball Pool" })}
            onSuccess={() => setShowLogin(false)}
            onClose={() => setShowLogin(false)}
          />
        )}

        <div className="flex flex-col items-center gap-6 py-6 mx-auto max-w-5xl">
          <div className="w-full text-center sm:text-left">
            <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">
              8 Ball Pool
            </h1>
            <p className="text-sm text-foreground-secondary mt-0.5">
              {t("subtitle")}
            </p>
          </div>

          <BilliardsLobby
            screen={multiplayer.screen}
            roomId={multiplayer.roomId}
            room={multiplayer.room}
            statusMsg={multiplayer.statusMsg}
            error={multiplayer.error}
            joinError={multiplayer.joinError}
            roomPending={multiplayer.roomPending}
            joinInput={joinInput}
            onJoinInputChange={setJoinInput}
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
            onLeaveRoom={multiplayer.leaveRoom}
          />
        </div>
      </>
    );
  }

  return (
    <>
      {showLogin && (
        <LoginModal
          title={tr("loginTitle")}
          subtitle={tr("loginSubtitleOnline", { game: "8 Ball Pool" })}
          onSuccess={() => setShowLogin(false)}
          onClose={() => setShowLogin(false)}
        />
      )}

      <div className="flex flex-col items-center gap-4">
      <RoomLinkNotice link={multiplayer.link} className="w-full" />
      {/* ── Header ──────────────────────────────────────────────── */}
      <div className="w-full flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-hand text-2xl font-bold leading-tight text-accent sm:text-[1.9rem]">
              8 Ball Pool
            </h1>
            <span className="flex items-center gap-1.5 rounded-full border-[1.5px] border-accent/40 bg-surface px-2.5 py-0.5 font-hand text-[14px] font-bold text-accent">
              <span className="inline-block h-2 w-2 rounded-full bg-pen" aria-hidden="true" />
              {t.rich("roomBadge", { code: () => <span className="font-mono">{multiplayer.roomId}</span> })}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-foreground-secondary mt-0.5">
            {t("playingAs", { seat: multiplayer.myPlayerNum === 1 ? t("seatHost") : t("seatGuest"), opponent: multiplayer.opponent?.username || t("opponent") })}
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          {user?.username && multiplayer.opponent?.username && (
            <HeadToHeadBadge
              player1={user.username}
              player2={multiplayer.opponent.username}
              gameType="billiards"
              compact
            />
          )}
          <button
            type="button"
            onClick={handleCopyCode}
            className={`btn-pencil h-9 min-h-9 gap-1.5 border-[1.5px] px-3 text-[13px] ${FOCUS}`}
            title={tr("copy")}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {copiedRoomCode ? (
                <polyline points="20 6 9 17 4 12" />
              ) : (
                <>
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </>
              )}
            </svg>
            {copiedRoomCode ? t("copied") : <span className="font-mono">{multiplayer.roomId}</span>}
          </button>
          <button
            type="button"
            onClick={multiplayer.leaveRoom}
            className={`inline-flex h-9 items-center rounded-[10px] border-[1.5px] border-border bg-surface px-3 text-[13px] font-semibold text-foreground-muted transition-colors hover:border-pen hover:text-pen ${FOCUS}`}
          >
            {tr("leave")}
          </button>
        </div>
      </div>

      {/* ── TOP: Player Scoreboard & Potted Balls Bar ── */}
      <PottedBallsTray
        player1={player1}
        player2={player2}
        currentPlayer={currentPlayer}
        gameOver={gameOver}
        winner={winner}
        width={Math.round(TABLE_WIDTH * canvasScale) + 84}
        player1Name={player1DisplayName}
        player2Name={player2DisplayName}
        myPlayerNum={multiplayer.myPlayerNum}
      />

      {/* ── Billiard Arena (Left Cue Power + Center Table) ── */}
      <div
        ref={containerRef}
        className="w-full flex items-center justify-center gap-3 sm:gap-4 lg:gap-5"
      >
        {/* ── LEFT: Vertical Cue Stick Power Gauge ── */}
        <CueStickPowerGauge
          power={aimPower}
          isAiming={isAiming}
          height={Math.round(TABLE_HEIGHT * canvasScale)}
          disabled={
            !isCurrentTurnMine ||
            phase !== "aiming" ||
            rulesState.gameOver ||
            rulesState.ballInHand ||
            (multiplayer.room?.players.length ?? 0) < 2
          }
          onPowerChange={setGaugePower}
          onRelease={triggerGaugeShot}
        />

        {/* ── CENTER: Billiards Canvas Table ── */}
        <div
          className="relative rounded-2xl overflow-hidden shadow-2xl shrink-0"
          style={{
            width: TABLE_WIDTH * canvasScale,
            height: TABLE_HEIGHT * canvasScale,
            boxShadow:
              "0 14px 48px rgba(0,0,0,0.55), 0 0 0 4px #3d2010, 0 0 0 6px rgba(120, 53, 15, 0.35)",
          }}
        >
          <canvas
            ref={canvasRef}
            width={TABLE_WIDTH}
            height={TABLE_HEIGHT}
            className={`block touch-none select-none ${
              rulesState.ballInHand
                ? isPlacingBall
                  ? "cursor-grabbing"
                  : isCurrentTurnMine
                  ? "cursor-grab"
                  : "cursor-not-allowed"
                : isCurrentTurnMine
                ? "cursor-crosshair"
                : "cursor-default"
            }`}
            style={{
              width: TABLE_WIDTH * canvasScale,
              height: TABLE_HEIGHT * canvasScale,
            }}
            aria-label={t("table")}
          />

          {/* Game Over Overlay */}
          {gameOver && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/45 p-6 backdrop-blur-[2px]">
              <ResultNote
                outcome={winner === null ? "draw" : winner === multiplayer.myPlayerNum ? "win" : "loss"}
                title={
                  winner === null
                    ? t("rackUnconfirmed")
                    : winner === multiplayer.myPlayerNum
                    ? t("youWon")
                    : t("nameWon", { name: winner === 1 ? player1DisplayName : player2DisplayName })
                }
                detail={
                  <>
                    <span className="block font-hand text-[13px] font-bold uppercase tracking-[0.12em] text-pen">
                      {winReason?.includes("left") || winReason?.includes("Opponent") || winReason?.includes("disconnect")
                        ? t("opponentDisconnected")
                        : t("matchFinished")}
                    </span>
                    {ruleText(winReason)}
                  </>
                }
                className="pointer-events-auto w-full max-w-[340px]"
              >
                {/* Final score summary */}
                <div className="flex justify-center gap-3">
                  {[
                    { name: player1DisplayName, potted: player1.pottedBalls.length },
                    { name: player2DisplayName, potted: player2.pottedBalls.length },
                  ].map((p) => (
                    <div key={p.name} className="min-w-0 flex-1 rounded-[4px] border border-[#2b2614]/15 bg-paper/60 px-3 py-2">
                      <div className="truncate font-hand text-[13px] font-bold text-[#5b5230]">{p.name}</div>
                      <div className="font-mono text-xl font-extrabold tabular-nums text-[#2b2614]">{p.potted}</div>
                    </div>
                  ))}
                </div>

                {/* Action buttons: if opponent left, only Back to Lobby is displayed */}
                {multiplayer.room &&
                multiplayer.room.players.length >= 2 &&
                !winReason?.includes("left") &&
                !winReason?.includes("Opponent") &&
                !winReason?.includes("disconnect") ? (
                  <>
                    <RematchFromNote from={multiplayer.link.rematchSent ? null : multiplayer.link.rematchFrom} />
                    <button
                      type="button"
                      onClick={handleRestart}
                      disabled={multiplayer.link.rematchSent || multiplayer.link.lost || multiplayer.link.gone}
                      aria-busy={multiplayer.link.rematchSent}
                      className={`${BTN_PRIMARY} w-full`}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                        <polyline points="1 4 1 10 7 10" />
                        <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
                      </svg>
                      {multiplayer.link.rematchSent ? tr("rematchSent") : tr("playAgain")}
                    </button>
                    <button type="button" onClick={multiplayer.leaveRoom} className={`btn-pencil h-10 min-h-10 w-full text-[13px] ${FOCUS}`}>
                      {t("backToLobby")}
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={multiplayer.leaveRoom} className={`${BTN_PRIMARY} w-full`}>
                    {t("backToLobby")}
                  </button>
                )}
              </ResultNote>
            </div>
          )}
        </div>
      </div>

      {/* ── Bottom Single Unified Status / Turn Banner (in English) ── */}
      <div className="w-full min-h-[44px] flex items-center justify-center">
        {rulesState.ballInHand && !rulesState.gameOver && (multiplayer.room?.players.length ?? 0) >= 2 ? (
          <div className="flex w-full max-w-[820px] flex-wrap items-center justify-between gap-3 rounded-[4px] bg-[rgb(255_219_51/0.34)] px-4 py-2">
            <div className="flex items-center gap-2.5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-hand text-[15px] font-bold text-foreground">
                    {t("ballInHand", { turn: isCurrentTurnMine ? t("yourTurnCap") : t("nameTurn", { name: currentPlayer === 1 ? player1DisplayName : player2DisplayName }) })}
                  </span>
                  <span
                    className={`rounded-full border-[1.5px] bg-surface px-2 py-0.5 text-[11px] font-bold ${
                      isPlacementValid ? "border-accent/40 text-accent" : "border-pen/50 text-pen"
                    }`}
                  >
                    {isPlacementValid ? t("legal") : t("overlaps")}
                  </span>
                </div>
                <p className="text-xs text-foreground-secondary">
                  {isCurrentTurnMine
                    ? isPlacingBall
                      ? isPlacementValid
                        ? t("releaseHere")
                        : t("moveOpen")
                      : t("dragOrClick")
                    : t("opponentPlacing")}
                </p>
              </div>
            </div>

            {isCurrentTurnMine && (
              <button
                type="button"
                onClick={confirmPlacement}
                disabled={!isPlacementValid}
                className={`btn-ink h-9 min-h-9 gap-2 px-4 text-[13px] ${FOCUS}`}
                title={isPlacementValid ? t("confirmTitle") : t("invalidTitle")}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                {isPlacementValid ? t("confirm") : t("invalid")}
              </button>
            )}
          </div>
        ) : foulFlash && foulMessage ? (
          <div role="alert" className="rounded-[4px] border border-pen/40 bg-pen-light px-4 py-1.5 text-center font-hand text-[16px] font-bold text-pen">
            {ruleText(foulMessage)}
          </div>
        ) : turnMessage && !gameOver && phase === "aiming" ? (
          <div className="rounded-[4px] bg-[rgb(255_219_51/0.34)] px-4 py-1.5 text-center font-hand text-[16px] font-bold text-foreground">
            {isCurrentTurnMine
              ? t("yourTurnMsg", { message: ruleText(turnMessage) })
              : t("opponentTurnMsg", { message: ruleText(turnMessage) })}
          </div>
        ) : (
          <div className="flex items-center gap-2 font-hand text-[15px] text-foreground-secondary">
            <span className={`inline-block h-2 w-2 rounded-full ${
              gameOver
                ? "bg-accent"
                : phase === "shooting"
                ? "bg-tape-gold"
                : isCurrentTurnMine
                ? "bg-accent"
                : "bg-pen"
            } motion-safe:animate-pulse`} />
            <span className="font-bold">
              {gameOver
                ? winner === null
                  ? ruleText(winReason)
                  : t(winner === multiplayer.myPlayerNum ? "youWonReason" : "opponentWonReason", { reason: ruleText(winReason) })
                : phase === "shooting"
                ? t("inMotion")
                : isCurrentTurnMine
                ? isBreakShot
                  ? t("breakShot")
                  : t("aimShot")
                : t("waitingStrike", { name: currentPlayer === 1 ? player1DisplayName : player2DisplayName })}
            </span>
          </div>
        )}
      </div>
    </div>
    </>
  );
}
