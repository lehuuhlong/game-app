import type { Direction, Particle, Point, SnakeEngineConfig } from "./types";

export interface RenderState {
  snake: Point[];
  food: Point;
  config: SnakeEngineConfig;
  direction?: Direction;
  isDark?: boolean;
  particles?: Particle[];
  time?: number;
}

/**
 * renderSnakeCanvas — Extreme Performance Neon Snake Canvas Renderer.
 *
 * Implements the "Fake Neon" dual-rectangle technique without expensive shadow APIs:
 * - STRICTLY FORBIDDEN: No `ctx.shadowBlur` or `ctx.shadowColor`.
 * - For each entity (Energy Cell, Body Segment, Head), two rectangles are drawn:
 *   1. Glow rectangle: slightly larger than the tile with low opacity.
 *   2. Core rectangle: centered, with high-contrast vibrant color (alpha 1.0).
 *   3. Inner bright filament: gives the illusion of a hot neon tube.
 */
export function renderSnakeCanvas(
  ctx: CanvasRenderingContext2D,
  state: RenderState
): void {
  const { snake, food, config, particles = [] } = state;
  const { gridSize, tileSize } = config;
  const width = gridSize * tileSize;
  const height = gridSize * tileSize;
  const direction: Direction = state.direction || "RIGHT";
  const time = state.time || 0;

  // 1. Clear Background (Deep Cyber Slate)
  ctx.globalAlpha = 1.0;
  ctx.fillStyle = "#050a18";
  ctx.fillRect(0, 0, width, height);

  // 2. Cyberpunk Grid Lines (single stroke path for peak 60fps performance)
  ctx.strokeStyle = "rgba(51, 65, 85, 0.45)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= gridSize; i++) {
    const pos = i * tileSize + 0.5;
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, height);
    ctx.moveTo(0, pos);
    ctx.lineTo(width, pos);
  }
  ctx.stroke();

  // Subtle Outer Neon Perimeter Line
  ctx.strokeStyle = "rgba(34, 211, 238, 0.28)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0.75, 0.75, width - 1.5, height - 1.5);

  // 3. Draw Neon Energy Cell (Food)
  if (food) {
    const fx = food.x * tileSize;
    const fy = food.y * tileSize;

    // Subtle breathing pulse for glowing energy cell
    const pulse = Math.sin(time * 0.008) * 1.5;

    // 1st Layer: Neon Glow Rectangle
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(
      fx - 2 - pulse,
      fy - 2 - pulse,
      tileSize + 4 + pulse * 2,
      tileSize + 4 + pulse * 2
    );

    // 2nd Layer: Vibrant Core
    ctx.globalAlpha = 1.0;
    ctx.fillStyle = "#fb7185";
    ctx.fillRect(fx + 3, fy + 3, tileSize - 6, tileSize - 6);

    // 3rd Layer: White Hot Filament
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(fx + 6, fy + 6, tileSize - 12, tileSize - 12);
  }

  // 4. Draw Snake Body (Tail to Neck)
  for (let i = snake.length - 1; i >= 1; i--) {
    const segment = snake[i];
    const bx = segment.x * tileSize;
    const by = segment.y * tileSize;

    const isAlt = i % 2 === 0;
    const glowColor = isAlt ? "#818cf8" : "#a855f7";
    const coreColor = isAlt ? "#6366f1" : "#8b5cf6";
    const innerAccent = isAlt ? "#a5b4fc" : "#c084fc";

    // 1st Layer: Neon Glow
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = glowColor;
    ctx.fillRect(bx - 2, by - 2, tileSize + 4, tileSize + 4);

    // 2nd Layer: Vibrant Core
    ctx.globalAlpha = 1.0;
    ctx.fillStyle = coreColor;
    ctx.fillRect(bx + 2, by + 2, tileSize - 4, tileSize - 4);

    // 3rd Layer: Inner Bright Filament
    ctx.fillStyle = innerAccent;
    ctx.fillRect(bx + 5, by + 5, tileSize - 10, tileSize - 10);
  }

  // 5. Draw Snake Head
  if (snake.length > 0) {
    const head = snake[0];
    const hx = head.x * tileSize;
    const hy = head.y * tileSize;

    // 1st Layer: Cyan Neon Glow
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = "#06b6d4";
    ctx.fillRect(hx - 3, hy - 3, tileSize + 6, tileSize + 6);

    // 2nd Layer: Core Cyan
    ctx.globalAlpha = 1.0;
    ctx.fillStyle = "#22d3ee";
    ctx.fillRect(hx + 2, hy + 2, tileSize - 4, tileSize - 4);

    // 3rd Layer: Bright Center Core
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(hx + 5, hy + 5, tileSize - 10, tileSize - 10);

    // Cyber Sensor Eyes (Facing Current Direction)
    ctx.fillStyle = "#0891b2";
    if (direction === "RIGHT") {
      ctx.fillRect(hx + tileSize - 5, hy + 4, 3, 3);
      ctx.fillRect(hx + tileSize - 5, hy + tileSize - 7, 3, 3);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(hx + tileSize - 4, hy + 5, 1.5, 1.5);
      ctx.fillRect(hx + tileSize - 4, hy + tileSize - 6, 1.5, 1.5);
    } else if (direction === "LEFT") {
      ctx.fillRect(hx + 2, hy + 4, 3, 3);
      ctx.fillRect(hx + 2, hy + tileSize - 7, 3, 3);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(hx + 2.5, hy + 5, 1.5, 1.5);
      ctx.fillRect(hx + 2.5, hy + tileSize - 6, 1.5, 1.5);
    } else if (direction === "UP") {
      ctx.fillRect(hx + 4, hy + 2, 3, 3);
      ctx.fillRect(hx + tileSize - 7, hy + 2, 3, 3);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(hx + 5, hy + 2.5, 1.5, 1.5);
      ctx.fillRect(hx + tileSize - 6, hy + 2.5, 1.5, 1.5);
    } else {
      // DOWN
      ctx.fillRect(hx + 4, hy + tileSize - 5, 3, 3);
      ctx.fillRect(hx + tileSize - 7, hy + tileSize - 5, 3, 3);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(hx + 5, hy + tileSize - 4, 1.5, 1.5);
      ctx.fillRect(hx + tileSize - 6, hy + tileSize - 4, 1.5, 1.5);
    }
  }

  // 6. Cyber Energy Fleck Particles
  if (particles.length > 0) {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
  }

  // Reset Canvas Alpha
  ctx.globalAlpha = 1.0;
}
