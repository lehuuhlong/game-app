"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  Direction,
  FloatingScore,
  GameOverReason,
  GameStatus,
  Particle,
  Point,
  SnakeEngineConfig,
  SnakeGameState,
} from "./types";
import { renderSnakeCanvas } from "./renderSnake";
import {
  playCrashSound,
  playEatSound,
  playStartSound,
  playTurnSound,
} from "./sounds";

// ── Grid & Game Constants ───────────────────────────────────────────────────
export const GRID_SIZE = 20;
export const TILE_SIZE = 30;
export const CANVAS_SIZE = GRID_SIZE * TILE_SIZE; // 600x600

export const DEFAULT_CONFIG: SnakeEngineConfig = {
  gridSize: GRID_SIZE,
  tileSize: TILE_SIZE,
  initialTickRate: 120, // 120ms per tick
  minTickRate: 55, // Speed cap
  speedStep: 2, // Slight acceleration per apple
};

const STORAGE_KEY = "classic-snake-high-score";
const MUTE_STORAGE_KEY = "classic-snake-muted";

const DIRECTION_VECTORS: Record<Direction, Point> = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
};

const OPPOSITE_DIRECTIONS: Record<Direction, Direction> = {
  UP: "DOWN",
  DOWN: "UP",
  LEFT: "RIGHT",
  RIGHT: "LEFT",
};

// ── Helpers ─────────────────────────────────────────────────────────────────
function loadHighScore(): number {
  if (typeof window === "undefined") return 0;
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val ? parseInt(val, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

function saveHighScore(score: number): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(score));
  } catch {
    /* noop */
  }
}

function loadMutePreference(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(MUTE_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function generateRandomFood(
  snake: Point[],
  gridSize: number = GRID_SIZE
): Point | null {
  const occupied = new Set(snake.map((segment) => `${segment.x},${segment.y}`));
  const available: Point[] = [];

  for (let x = 0; x < gridSize; x++) {
    for (let y = 0; y < gridSize; y++) {
      if (!occupied.has(`${x},${y}`)) {
        available.push({ x, y });
      }
    }
  }

  if (available.length === 0) {
    return null; // Grid is completely filled
  }

  const randomIndex = Math.floor(Math.random() * available.length);
  return available[randomIndex];
}

const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
  { x: 9, y: 10 },
  { x: 8, y: 10 },
];

/**
 * useSnakeEngine - Realistic Classic Snake Engine.
 */
export function useSnakeEngine(
  config: SnakeEngineConfig = DEFAULT_CONFIG,
  onGameOverCallback?: (score: number, reason: GameOverReason) => void
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Engine refs
  const snakeRef = useRef<Point[]>([...INITIAL_SNAKE]);
  const foodRef = useRef<Point>({ x: 15, y: 10 });
  const directionRef = useRef<Direction>("RIGHT");

  // Input queue buffer (max length 2)
  const inputQueueRef = useRef<Direction[]>([]);

  // Particle system for juicy apple bite flecks
  const particlesRef = useRef<Particle[]>([]);

  // Tick rate & Delta Time accumulator
  const tickRateRef = useRef<number>(config.initialTickRate);
  const lastTimeRef = useRef<number>(0);
  const accumulatedTimeRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);
  const tickCountRef = useRef<number>(0);

  // Status & Score refs
  const statusRef = useRef<GameStatus>("IDLE");
  const scoreRef = useRef<number>(0);
  const highScoreRef = useRef<number>(loadHighScore());
  const applesEatenRef = useRef<number>(0);
  const levelRef = useRef<number>(1);

  // Audio mute state
  const [isMuted, setIsMuted] = useState<boolean>(() => loadMutePreference());
  const isMutedRef = useRef<boolean>(loadMutePreference());

  // Screen shake state on collision
  const [isShaking, setIsShaking] = useState<boolean>(false);
  const shakeTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Floating score popups
  const [floatingScores, setFloatingScores] = useState<FloatingScore[]>([]);

  // React State for HUD
  const [gameState, setGameState] = useState<SnakeGameState>(() => ({
    score: 0,
    highScore: loadHighScore(),
    status: "IDLE",
    speed: config.initialTickRate,
    length: INITIAL_SNAKE.length,
    level: 1,
    foodEaten: 0,
    combo: 0,
    gameOverReason: null,
  }));

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;
      try {
        localStorage.setItem(MUTE_STORAGE_KEY, String(next));
      } catch {
        /* noop */
      }
      return next;
    });
  }, []);

  const triggerScreenShake = useCallback(() => {
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    setIsShaking(true);
    shakeTimerRef.current = setTimeout(() => {
      setIsShaking(false);
    }, 350);
  }, []);

  // Spawn apple bite particles
  const spawnAppleCrunchEffects = useCallback((fx: number, fy: number) => {
    const pixelX = fx * config.tileSize + config.tileSize / 2;
    const pixelY = fy * config.tileSize + config.tileSize / 2;
    const scaleRatio = config.tileSize / 20;

    // Juicy apple flesh, peel & leaf flecks
    const colors = ["#ef4444", "#dc2626", "#f87171", "#fee2e2", "#22c55e"];
    for (let i = 0; i < 14; i++) {
      const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.5;
      const speed = (1.2 + Math.random() * 2.8) * scaleRatio;
      particlesRef.current.push({
        x: pixelX,
        y: pixelY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: (1.2 + Math.random() * 2.0) * scaleRatio,
        alpha: 1.0,
        maxLife: 18 + Math.floor(Math.random() * 10),
        life: 18 + Math.floor(Math.random() * 10),
      });
    }

    // Floating apple score popup (+10)
    const popupId = `${Date.now()}-${Math.random()}`;
    setFloatingScores((prev) => [
      ...prev.slice(-3),
      {
        id: popupId,
        text: "+10 🍎",
        x: pixelX,
        y: pixelY,
        color: "#ef4444",
      },
    ]);

    setTimeout(() => {
      setFloatingScores((prev) => prev.filter((p) => p.id !== popupId));
    }, 850);
  }, [config.tileSize]);

  // Canvas Redraw
  const draw = useCallback((timestamp = performance.now()) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    renderSnakeCanvas(ctx, {
      snake: snakeRef.current,
      food: foodRef.current,
      config,
      direction: directionRef.current,
      particles: particlesRef.current,
      time: timestamp,
    });
  }, [config]);

  const onRenderRef = useRef<((t?: number) => void)>(draw);
  useEffect(() => {
    onRenderRef.current = draw;
  }, [draw]);

  useEffect(() => {
    draw();
  }, [draw]);

  const stopLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  const handleGameOver = useCallback(
    (reason: GameOverReason) => {
      statusRef.current = "GAME_OVER";
      stopLoop();
      triggerScreenShake();
      playCrashSound(isMutedRef.current);

      setGameState((prev) => ({
        ...prev,
        status: "GAME_OVER",
        gameOverReason: reason,
      }));

      if (onGameOverCallback) {
        onGameOverCallback(scoreRef.current, reason);
      }

      if (onRenderRef.current) {
        onRenderRef.current();
      }
    },
    [onGameOverCallback, stopLoop, triggerScreenShake]
  );

  const changeDirection = useCallback((newDir: Direction) => {
    if (statusRef.current !== "PLAYING") {
      return;
    }

    const lastIntended =
      inputQueueRef.current.length > 0
        ? inputQueueRef.current[inputQueueRef.current.length - 1]
        : directionRef.current;

    if (newDir === lastIntended || OPPOSITE_DIRECTIONS[newDir] === lastIntended) {
      return;
    }

    if (inputQueueRef.current.length < 2) {
      inputQueueRef.current.push(newDir);
      playTurnSound(isMutedRef.current);
    }
  }, []);

  // Tick Step: Movement & Collision Detection
  const stepTick = useCallback(() => {
    if (statusRef.current !== "PLAYING") return;

    if (inputQueueRef.current.length > 0) {
      directionRef.current = inputQueueRef.current.shift()!;
    }

    const currentDirection = directionRef.current;
    const vector = DIRECTION_VECTORS[currentDirection];
    const snake = snakeRef.current;
    const head = snake[0];

    const newHead: Point = {
      x: head.x + vector.x,
      y: head.y + vector.y,
    };

    // 1. Wall Collision
    if (
      newHead.x < 0 ||
      newHead.x >= config.gridSize ||
      newHead.y < 0 ||
      newHead.y >= config.gridSize
    ) {
      handleGameOver("WALL_COLLISION");
      return;
    }

    // 2. Apple Collision
    const currentFood = foodRef.current;
    const isEating = newHead.x === currentFood.x && newHead.y === currentFood.y;

    // 3. Self Collision
    const checkSegmentsLimit = isEating ? snake.length : snake.length - 1;
    for (let i = 0; i < checkSegmentsLimit; i++) {
      if (snake[i].x === newHead.x && snake[i].y === newHead.y) {
        handleGameOver("SELF_COLLISION");
        return;
      }
    }

    const nextSnake = [newHead, ...snake];

    if (isEating) {
      applesEatenRef.current += 1;
      const newScore = scoreRef.current + 10;
      scoreRef.current = newScore;

      tickRateRef.current = Math.max(
        config.minTickRate,
        tickRateRef.current - config.speedStep
      );

      levelRef.current = Math.min(
        10,
        Math.floor((config.initialTickRate - tickRateRef.current) / 7) + 1
      );

      // Play authentic apple crunch sound
      playEatSound(isMutedRef.current);

      // Spawn apple bite particles
      spawnAppleCrunchEffects(currentFood.x, currentFood.y);

      if (newScore > highScoreRef.current) {
        highScoreRef.current = newScore;
        saveHighScore(newScore);
      }

      const nextFood = generateRandomFood(nextSnake, config.gridSize);
      if (!nextFood) {
        snakeRef.current = nextSnake;
        handleGameOver("VICTORY");
        return;
      }

      foodRef.current = nextFood;
      snakeRef.current = nextSnake;

      setGameState((prev) => ({
        ...prev,
        score: newScore,
        highScore: Math.max(prev.highScore, newScore),
        speed: tickRateRef.current,
        length: nextSnake.length,
        level: levelRef.current,
        foodEaten: applesEatenRef.current,
      }));
    } else {
      nextSnake.pop();
      snakeRef.current = nextSnake;
    }
  }, [
    config.gridSize,
    config.initialTickRate,
    config.minTickRate,
    config.speedStep,
    handleGameOver,
    spawnAppleCrunchEffects,
  ]);

  // 60 FPS RequestAnimationFrame Game Loop
  const runLoopRef = useRef<(currentTime: number) => void>(() => {});

  const runLoop = useCallback(
    (currentTime: number) => {
      if (statusRef.current !== "PLAYING") {
        return;
      }

      const deltaTime = Math.min(currentTime - lastTimeRef.current, 250);
      lastTimeRef.current = currentTime;
      accumulatedTimeRef.current += deltaTime;

      while (accumulatedTimeRef.current >= tickRateRef.current) {
        accumulatedTimeRef.current -= tickRateRef.current;
        tickCountRef.current += 1;
        stepTick();

        if (statusRef.current !== "PLAYING") {
          break;
        }
      }

      // Update particle physics
      const particles = particlesRef.current;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.92;
        p.vy *= 0.92;
        p.life -= 1;
        p.alpha = Math.max(0, p.life / p.maxLife);
        if (p.life <= 0) {
          particles.splice(i, 1);
        }
      }

      if (onRenderRef.current) {
        onRenderRef.current(currentTime);
      }

      if (statusRef.current === "PLAYING") {
        rafIdRef.current = requestAnimationFrame((time) => runLoopRef.current(time));
      }
    },
    [stepTick]
  );

  useEffect(() => {
    runLoopRef.current = runLoop;
  }, [runLoop]);

  const startLoop = useCallback(() => {
    stopLoop();
    lastTimeRef.current = performance.now();
    accumulatedTimeRef.current = 0;
    rafIdRef.current = requestAnimationFrame((time) => runLoopRef.current(time));
  }, [stopLoop]);

  // Public Controls
  const startGame = useCallback(() => {
    snakeRef.current = INITIAL_SNAKE.map((p) => ({ ...p }));
    directionRef.current = "RIGHT";
    inputQueueRef.current = [];
    particlesRef.current = [];
    const initialFood = generateRandomFood(snakeRef.current, config.gridSize);
    foodRef.current = initialFood || { x: 15, y: 10 };
    tickRateRef.current = config.initialTickRate;
    scoreRef.current = 0;
    applesEatenRef.current = 0;
    levelRef.current = 1;
    tickCountRef.current = 0;
    statusRef.current = "PLAYING";

    playStartSound(isMutedRef.current);

    setGameState((prev) => ({
      ...prev,
      score: 0,
      status: "PLAYING",
      speed: config.initialTickRate,
      length: INITIAL_SNAKE.length,
      level: 1,
      foodEaten: 0,
      gameOverReason: null,
    }));

    startLoop();

    if (onRenderRef.current) {
      onRenderRef.current();
    }
  }, [config.gridSize, config.initialTickRate, startLoop]);

  const pauseGame = useCallback(() => {
    if (statusRef.current === "PLAYING") {
      statusRef.current = "PAUSED";
      stopLoop();
      setGameState((prev) => ({ ...prev, status: "PAUSED" }));
      if (onRenderRef.current) onRenderRef.current();
    } else if (statusRef.current === "PAUSED") {
      statusRef.current = "PLAYING";
      setGameState((prev) => ({ ...prev, status: "PLAYING" }));
      startLoop();
    }
  }, [startLoop, stopLoop]);

  const resetGame = useCallback(() => {
    stopLoop();
    statusRef.current = "IDLE";
    snakeRef.current = INITIAL_SNAKE.map((p) => ({ ...p }));
    directionRef.current = "RIGHT";
    inputQueueRef.current = [];
    particlesRef.current = [];
    foodRef.current = { x: 15, y: 10 };
    scoreRef.current = 0;
    applesEatenRef.current = 0;
    levelRef.current = 1;
    tickRateRef.current = config.initialTickRate;
    accumulatedTimeRef.current = 0;

    setGameState((prev) => ({
      ...prev,
      score: 0,
      status: "IDLE",
      speed: config.initialTickRate,
      length: INITIAL_SNAKE.length,
      level: 1,
      foodEaten: 0,
      gameOverReason: null,
    }));

    if (onRenderRef.current) {
      onRenderRef.current();
    }
  }, [config.initialTickRate, stopLoop]);

  // Keyboard listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)
      ) {
        e.preventDefault();
      }

      switch (e.key) {
        case "ArrowUp":
        case "w":
        case "W":
          changeDirection("UP");
          break;
        case "ArrowDown":
        case "s":
        case "S":
          changeDirection("DOWN");
          break;
        case "ArrowLeft":
        case "a":
        case "A":
          changeDirection("LEFT");
          break;
        case "ArrowRight":
        case "d":
        case "D":
          changeDirection("RIGHT");
          break;
        case " ":
          if (statusRef.current === "IDLE" || statusRef.current === "GAME_OVER") {
            startGame();
          } else if (statusRef.current === "PLAYING" || statusRef.current === "PAUSED") {
            pauseGame();
          }
          break;
        case "p":
        case "P":
          if (statusRef.current === "PLAYING" || statusRef.current === "PAUSED") {
            pauseGame();
          }
          break;
        case "m":
        case "M":
          toggleMute();
          break;
        case "Enter":
          if (statusRef.current === "IDLE" || statusRef.current === "GAME_OVER") {
            startGame();
          }
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [changeDirection, pauseGame, startGame, toggleMute]);

  useEffect(() => {
    return () => {
      stopLoop();
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    };
  }, [stopLoop]);

  return {
    canvasRef,
    gameState,
    snakeRef,
    foodRef,
    directionRef,
    inputQueueRef,
    tickRateRef,
    tickCountRef,
    statusRef,
    scoreRef,
    highScoreRef,
    isMuted,
    toggleMute,
    isShaking,
    floatingScores,
    setGameState,
    saveHighScore,
    startGame,
    pauseGame,
    resetGame,
    changeDirection,
    draw,
    config,
  };
}
