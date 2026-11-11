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
 * renderSnakeCanvas — Charming, Expressive Solid-Color Snake Renderer.
 *
 * Visual Highlights (100% Solid Colors, Zero Gradients):
 * 1. Checkerboard garden meadow lawn with crisp tile definitions.
 * 2. Hand-crafted vector apple with wooden stem, solid leaf & specular shine.
 * 3. Expressive snake character:
 *    - Sculpted head with plump cheeks & cute pink blush dots.
 *    - Anticipation mouth animation: mouth opens eagerly when near an apple!
 *    - Expressive cartoon eyes with directional pupils & double sparkle catchlights.
 *    - Animated forked red tongue flicking out and in.
 *    - Contoured body with solid dark green outline for crisp physical depth.
 *    - Rhythmically spaced diamond/dot scale markings along the spine.
 *    - Smooth tapered serpent tail.
 * 4. Solid apple bite crunch particles on eating.
 */
export function renderSnakeCanvas(
  ctx: CanvasRenderingContext2D,
  state: RenderState
): void {
  const { snake, food, config, particles = [] } = state;
  const { gridSize, tileSize } = config;
  const width = gridSize * tileSize;
  const height = gridSize * tileSize;
  const time = state.time || 0;
  const direction: Direction = state.direction || "RIGHT";

  const isDark = state.isDark ?? true;
  const scaleRatio = tileSize / 20;

  // ── 1. Checkerboard Meadow Lawn (Solid Flat Colors) ──────────────────────
  const tileLight = isDark ? "#1a3425" : "#aad751";
  const tileDark = isDark ? "#14271c" : "#a2d149";

  for (let x = 0; x < gridSize; x++) {
    for (let y = 0; y < gridSize; y++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? tileLight : tileDark;
      ctx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
    }
  }

  // Solid perimeter fence rail
  ctx.strokeStyle = isDark ? "#0f172a" : "#4a7c29";
  ctx.lineWidth = 3 * scaleRatio;
  ctx.strokeRect(1.5, 1.5, width - 3, height - 3);

  // ── 2. Draw Solid Crisp Red Apple ────────────────────────────────────────
  if (food) {
    const fx = food.x * tileSize + tileSize / 2;
    const fy = food.y * tileSize + tileSize / 2;

    // Gentle subtle float/breathing
    const applePulse = 1.0 + Math.sin(time * 0.005) * 0.035;
    const appleR = (tileSize * 0.38) * applePulse;

    ctx.save();
    ctx.translate(fx, fy);

    // Ground Contact Shadow (Solid transparent black)
    ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
    ctx.beginPath();
    ctx.ellipse(0, appleR * 0.88, appleR * 0.9, appleR * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();

    // Apple Stem (Curved wooden twig)
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 2.2 * scaleRatio;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -appleR * 0.6);
    ctx.quadraticCurveTo(-2 * scaleRatio, -appleR * 1.35, -4 * scaleRatio, -appleR * 1.45);
    ctx.stroke();

    // Green Leaf
    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.moveTo(-1 * scaleRatio, -appleR * 1.05);
    ctx.quadraticCurveTo(appleR * 0.7, -appleR * 1.35, appleR * 0.8, -appleR * 0.9);
    ctx.quadraticCurveTo(appleR * 0.4, -appleR * 0.75, -1 * scaleRatio, -appleR * 1.05);
    ctx.closePath();
    ctx.fill();

    // Leaf center vein
    ctx.strokeStyle = "#15803d";
    ctx.lineWidth = 0.8 * scaleRatio;
    ctx.beginPath();
    ctx.moveTo(-1 * scaleRatio, -appleR * 1.05);
    ctx.lineTo(appleR * 0.65, -appleR * 0.95);
    ctx.stroke();

    // Solid Red Apple Body (Two merged circles with top indentation)
    const lobeOffset = appleR * 0.32;
    const lobeR = appleR * 0.85;

    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(-lobeOffset, 0, lobeR, 0, Math.PI * 2);
    ctx.arc(lobeOffset, 0, lobeR, 0, Math.PI * 2);
    ctx.fill();

    // Top Dimple Accent
    ctx.fillStyle = "#991b1b";
    ctx.beginPath();
    ctx.ellipse(0, -appleR * 0.55, 2.4 * scaleRatio, 1.2 * scaleRatio, 0, 0, Math.PI * 2);
    ctx.fill();

    // Solid White Specular Highlight
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(
      -appleR * 0.42,
      -appleR * 0.38,
      appleR * 0.24,
      appleR * 0.12,
      -Math.PI / 4,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.restore();
  }

  // ── 3. Draw Charming Solid Green Snake ───────────────────────────────────
  if (snake.length > 0) {
    const points = snake.map((p) => ({
      x: p.x * tileSize + tileSize / 2,
      y: p.y * tileSize + tileSize / 2,
    }));

    const solidSnakeColor = isDark ? "#16a34a" : "#22c55e";
    const outlineColor = isDark ? "#0f3e1c" : "#15803d";
    const scaleSpotColor = isDark ? "#4ade80" : "#86efac";

    // ── PASS 1: Ground Contact Shadow Under Snake ──────────────────────────
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(0, 0, 0, 0.15)";
    ctx.lineWidth = tileSize * 0.82;

    ctx.beginPath();
    if (points.length >= 2) {
      ctx.moveTo(points[0].x, points[0].y + 2.5 * scaleRatio);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y + 2.5 * scaleRatio);
      }
      ctx.stroke();
    }

    // ── PASS 2: Body Outline (Physical Cartoon Definition) ─────────────────
    if (points.length >= 2) {
      for (let i = points.length - 1; i >= 1; i--) {
        const p1 = points[i];
        const p0 = points[i - 1];

        let baseWidth = tileSize * 0.76;
        if (i >= points.length - 3) {
          const tailOffset = points.length - 1 - i;
          if (tailOffset === 0) baseWidth = tileSize * 0.46;
          else if (tailOffset === 1) baseWidth = tileSize * 0.58;
          else if (tailOffset === 2) baseWidth = tileSize * 0.68;
        }

        ctx.strokeStyle = outlineColor;
        ctx.lineWidth = baseWidth + 3.5 * scaleRatio;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p0.x, p0.y);
        ctx.stroke();
      }
    }

    // ── PASS 3: Solid Body Core ────────────────────────────────────────────
    if (points.length >= 2) {
      for (let i = points.length - 1; i >= 1; i--) {
        const p1 = points[i];
        const p0 = points[i - 1];

        let baseWidth = tileSize * 0.76;
        if (i >= points.length - 3) {
          const tailOffset = points.length - 1 - i;
          if (tailOffset === 0) baseWidth = tileSize * 0.46;
          else if (tailOffset === 1) baseWidth = tileSize * 0.58;
          else if (tailOffset === 2) baseWidth = tileSize * 0.68;
        }

        ctx.strokeStyle = solidSnakeColor;
        ctx.lineWidth = baseWidth;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p0.x, p0.y);
        ctx.stroke();
      }
    }

    // ── PASS 4: Decorative Scale Diamond Spots Along the Spine ─────────────
    if (points.length >= 2) {
      ctx.fillStyle = scaleSpotColor;
      for (let i = 1; i < points.length; i++) {
        const p = points[i];
        // Scale diamond dot
        let dotR = 2.4 * scaleRatio;
        if (i >= points.length - 3) {
          dotR = 1.6 * scaleRatio;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ── PASS 5: Expressive Animated Snake Head ──────────────────────────────
    const head = points[0];
    const headRadius = (tileSize * 0.82) / 2; // ~9.8px at 24 tileSize

    // Check distance between head and apple for eager mouth opening!
    const headGrid = snake[0];
    const distToApple = Math.hypot(headGrid.x - food.x, headGrid.y - food.y);
    const isEager = distToApple <= 2.2; // Eager to chomp when close to food!

    ctx.save();
    ctx.translate(head.x, head.y);

    let rotation = 0;
    if (direction === "DOWN") rotation = Math.PI / 2;
    else if (direction === "LEFT") rotation = Math.PI;
    else if (direction === "UP") rotation = -Math.PI / 2;
    ctx.rotate(rotation);

    // 1. Forked Tongue
    const tongueCycle = (time % 750) / 750;
    const isFlicking = isEager || tongueCycle < 0.42;

    if (isFlicking) {
      const extProgress = isEager ? 1.0 : Math.sin((tongueCycle / 0.42) * Math.PI);
      const tongueLen = headRadius + 3.5 * scaleRatio + extProgress * 7 * scaleRatio;
      const forkSpread = 2.6 * scaleRatio * extProgress;

      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 1.6 * scaleRatio;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(headRadius - 1 * scaleRatio, 0);
      ctx.lineTo(tongueLen, 0);
      ctx.lineTo(tongueLen + 2.5 * scaleRatio, -forkSpread);
      ctx.moveTo(tongueLen, 0);
      ctx.lineTo(tongueLen + 2.5 * scaleRatio, forkSpread);
      ctx.stroke();
    }

    // 2. Head Outline (Dark green contour)
    ctx.fillStyle = outlineColor;
    ctx.beginPath();
    ctx.ellipse(1 * scaleRatio, 0, headRadius + 2.6 * scaleRatio, headRadius + 1.8 * scaleRatio, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Head Silhouette (Solid vibrant green)
    ctx.fillStyle = solidSnakeColor;
    ctx.beginPath();
    ctx.ellipse(1 * scaleRatio, 0, headRadius + 1.2 * scaleRatio, headRadius + 0.4 * scaleRatio, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4. Snout Mouth
    if (isEager) {
      // Mouth opens eagerly for the apple!
      ctx.fillStyle = "#991b1b";
      ctx.beginPath();
      ctx.ellipse(headRadius + 0.2 * scaleRatio, 0, 2.6 * scaleRatio, 2.0 * scaleRatio, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Cute subtle smile curve
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = 1.0 * scaleRatio;
      ctx.beginPath();
      ctx.arc(headRadius - 0.5 * scaleRatio, 0, 2.2 * scaleRatio, -Math.PI / 3, Math.PI / 3);
      ctx.stroke();
    }

    // 5. Cute Pink Cheek Blush Dots
    ctx.fillStyle = "#fca5a5";
    ctx.beginPath();
    ctx.arc(0, -headRadius * 0.72, 1.8 * scaleRatio, 0, Math.PI * 2);
    ctx.arc(0, headRadius * 0.72, 1.8 * scaleRatio, 0, Math.PI * 2);
    ctx.fill();

    // 6. Expressive Cartoon Eyes
    const eyeForward = 2.2 * scaleRatio;
    const eyeSpread = 4.3 * scaleRatio;
    const eyeRadius = 3.5 * scaleRatio;

    // Eye Outline
    ctx.fillStyle = outlineColor;
    ctx.beginPath();
    ctx.arc(eyeForward, -eyeSpread, eyeRadius + 0.8 * scaleRatio, 0, Math.PI * 2);
    ctx.arc(eyeForward, eyeSpread, eyeRadius + 0.8 * scaleRatio, 0, Math.PI * 2);
    ctx.fill();

    // White Sclera
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(eyeForward, -eyeSpread, eyeRadius, 0, Math.PI * 2);
    ctx.arc(eyeForward, eyeSpread, eyeRadius, 0, Math.PI * 2);
    ctx.fill();

    // Big Dark Pupils (Looking forward in direction of movement)
    ctx.fillStyle = "#0f172a";
    const pupilX = eyeForward + 1.1 * scaleRatio;
    const pupilR = 2.0 * scaleRatio;
    ctx.beginPath();
    ctx.arc(pupilX, -eyeSpread, pupilR, 0, Math.PI * 2);
    ctx.arc(pupilX, eyeSpread, pupilR, 0, Math.PI * 2);
    ctx.fill();

    // Sparkling Specular Catchlights (Primary gleam + micro secondary gleam)
    ctx.fillStyle = "#ffffff";
    // Primary catchlight
    ctx.beginPath();
    ctx.arc(pupilX + 0.5 * scaleRatio, -eyeSpread - 0.5 * scaleRatio, 0.75 * scaleRatio, 0, Math.PI * 2);
    ctx.arc(pupilX + 0.5 * scaleRatio, eyeSpread - 0.5 * scaleRatio, 0.75 * scaleRatio, 0, Math.PI * 2);
    ctx.fill();
    // Secondary micro catchlight
    ctx.beginPath();
    ctx.arc(pupilX - 0.6 * scaleRatio, -eyeSpread + 0.6 * scaleRatio, 0.4 * scaleRatio, 0, Math.PI * 2);
    ctx.arc(pupilX - 0.6 * scaleRatio, eyeSpread + 0.6 * scaleRatio, 0.4 * scaleRatio, 0, Math.PI * 2);
    ctx.fill();

    // 7. Nostril Dots
    ctx.fillStyle = outlineColor;
    ctx.beginPath();
    ctx.arc(headRadius + 0.8 * scaleRatio, -1.8 * scaleRatio, 0.65 * scaleRatio, 0, Math.PI * 2);
    ctx.arc(headRadius + 0.8 * scaleRatio, 1.8 * scaleRatio, 0.65 * scaleRatio, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // ── 4. Solid Apple Bite Particles ─────────────────────────────────────────
  if (particles.length > 0) {
    for (const p of particles) {
      if (p.alpha <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  ctx.globalAlpha = 1.0;
}
