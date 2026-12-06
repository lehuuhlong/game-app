"use client";

/**
 * Holiday look for the whole portal. While an event runs (src/config/progression/events.ts)
 * this sets `data-event="<theme>"` on <html> plus the --event-* color variables, and draws
 * the theme's ambient particles (snow for Christmas, sparks for New Year, apricot petals for
 * Tet, lanterns for Mid-Autumn…). Particles stay off inside game arenas, with reduced
 * motion, or when the player turns them off (`gp-event-fx` = "off").
 *
 * Preview any theme with `?event=<theme>` (e.g. /?event=tet); `?event=none` clears it.
 */

import { createContext, useContext, useEffect, useMemo, useRef, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { THEMES, getActiveEvent, type ParticleKind, type ThemeId } from "@/config/progression/events";

const PREVIEW_KEY = "gp-event-preview";
const FX_KEY = "gp-event-fx";
const FX_EVENT = "gp-event-fx-change";

interface SeasonalValue {
  theme: ThemeId | null;
  effects: boolean;
  setEffects: (on: boolean) => void;
}

const SeasonalContext = createContext<SeasonalValue>({ theme: null, effects: true, setEffects: () => {} });

export function useSeasonal() {
  return useContext(SeasonalContext);
}

function resolveTheme(): ThemeId | null {
  try {
    const q = new URLSearchParams(window.location.search).get("event");
    if (q === "none") sessionStorage.removeItem(PREVIEW_KEY);
    else if (q && q in THEMES) sessionStorage.setItem(PREVIEW_KEY, q);
    const preview = sessionStorage.getItem(PREVIEW_KEY);
    if (preview && preview in THEMES) return preview as ThemeId;
  } catch {
    // storage blocked: fall through to the calendar
  }
  return getActiveEvent()?.theme ?? null;
}

// Re-check hourly so a long-open tab flips when an event starts or ends.
function subscribeTheme(cb: () => void) {
  const t = setInterval(cb, 60 * 60 * 1000);
  window.addEventListener("popstate", cb);
  return () => {
    clearInterval(t);
    window.removeEventListener("popstate", cb);
  };
}

function subscribeEffects(cb: () => void) {
  window.addEventListener(FX_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(FX_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

function readEffects() {
  try {
    return localStorage.getItem(FX_KEY) !== "off";
  } catch {
    return true;
  }
}

export function SeasonalProvider({ children }: { children: ReactNode }) {
  // Server render has no theme; the client resolves it on hydration.
  const theme = useSyncExternalStore(subscribeTheme, resolveTheme, () => null);
  const effects = useSyncExternalStore(subscribeEffects, readEffects, () => true);

  useEffect(() => {
    const root = document.documentElement;
    if (!theme) {
      root.removeAttribute("data-event");
      root.style.removeProperty("--event-accent");
      root.style.removeProperty("--event-accent-soft");
      root.style.removeProperty("--event-secondary");
      return;
    }
    const t = THEMES[theme];
    root.setAttribute("data-event", theme);
    root.style.setProperty("--event-accent", t.accent);
    root.style.setProperty("--event-accent-soft", t.accentSoft);
    root.style.setProperty("--event-secondary", t.secondary);
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      effects,
      setEffects: (on: boolean) => {
        try {
          localStorage.setItem(FX_KEY, on ? "on" : "off");
        } catch {}
        window.dispatchEvent(new Event(FX_EVENT));
      },
    }),
    [theme, effects],
  );

  return (
    <SeasonalContext.Provider value={value}>
      {children}
      <Particles />
    </SeasonalContext.Provider>
  );
}

// ── Particles ───────────────────────────────────────────────────────

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  phase: number;
  color: string;
}

const RISING: ParticleKind[] = ["heart", "bubble", "lantern", "spark"];

function palette(theme: ThemeId): string[] {
  const t = THEMES[theme];
  switch (theme) {
    case "christmas":
      return ["#e8eef6", "#dbe8f5", "#c9d8ea"];
    case "tet":
      return ["#e3c46e", "#e8b6b0", "#d9b56a"];
    case "midautumn":
      return ["#c2704e", "#d9a35e", "#e2bd84"];
    case "halloween":
      return ["#b8794a", "#9c6a3f", "#8a7aa8"];
    default:
      return [t.accent, t.secondary, "#e8eef6"];
  }
}

function spawn(kind: ParticleKind, w: number, h: number, colors: string[], anywhere: boolean): Particle {
  const rising = RISING.includes(kind);
  const size = kind === "snow" ? 1.2 + Math.random() * 2.4 : kind === "lantern" ? 5 + Math.random() * 4 : kind === "spark" ? 1.5 + Math.random() * 2.5 : 3 + Math.random() * 3.5;
  const speed = kind === "snow" ? 0.25 + Math.random() * 0.55 : kind === "lantern" ? 0.15 + Math.random() * 0.2 : 0.3 + Math.random() * 0.45;
  return {
    x: Math.random() * w,
    y: anywhere ? Math.random() * h : rising ? h + 20 : -20,
    r: size,
    vx: (Math.random() - 0.5) * 0.3,
    vy: rising ? -speed : speed,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.02,
    phase: Math.random() * Math.PI * 2,
    color: colors[Math.floor(Math.random() * colors.length)],
  };
}

function draw(ctx: CanvasRenderingContext2D, kind: ParticleKind, p: Particle, t: number) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.fillStyle = p.color;
  ctx.strokeStyle = p.color;
  const r = p.r;
  switch (kind) {
    case "snow":
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "spark": {
      ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(t * 0.002 + p.phase));
      ctx.beginPath();
      ctx.moveTo(0, -r * 2);
      ctx.lineTo(r * 0.45, -r * 0.45);
      ctx.lineTo(r * 2, 0);
      ctx.lineTo(r * 0.45, r * 0.45);
      ctx.lineTo(0, r * 2);
      ctx.lineTo(-r * 0.45, r * 0.45);
      ctx.lineTo(-r * 2, 0);
      ctx.lineTo(-r * 0.45, -r * 0.45);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "petal":
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "flower":
      ctx.globalAlpha = 0.65;
      for (let i = 0; i < 5; i++) {
        ctx.rotate((Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.6, r * 0.38, r * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case "heart":
      ctx.globalAlpha = 0.55;
      ctx.rotate(-p.rot);
      ctx.beginPath();
      ctx.moveTo(0, r * 0.9);
      ctx.bezierCurveTo(-r * 1.4, -r * 0.1, -r * 0.6, -r * 1.2, 0, -r * 0.4);
      ctx.bezierCurveTo(r * 0.6, -r * 1.2, r * 1.4, -r * 0.1, 0, r * 0.9);
      ctx.fill();
      break;
    case "star": {
      ctx.globalAlpha = 0.3 + 0.4 * Math.abs(Math.sin(t * 0.0015 + p.phase));
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.45;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "bubble":
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case "lantern":
      ctx.rotate(-p.rot + Math.sin(t * 0.001 + p.phase) * 0.12);
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.8, r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = "#f3dfae";
      ctx.fillRect(-r * 0.35, -r * 1.15, r * 0.7, r * 0.22);
      ctx.fillRect(-r * 0.35, r * 0.95, r * 0.7, r * 0.22);
      break;
    case "leaf":
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.quadraticCurveTo(0, -r * 0.9, r, 0);
      ctx.quadraticCurveTo(0, r * 0.9, -r, 0);
      ctx.fill();
      break;
  }
  ctx.restore();
}

function Particles() {
  const { theme, effects } = useSeasonal();
  const pathname = usePathname() ?? "/";
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inArena = /^\/games\/.+/.test(pathname);
  const active = Boolean(theme) && effects && !inArena;

  useEffect(() => {
    if (!active || !theme) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const kind = THEMES[theme].particle;
    const colors = palette(theme);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    let parts: Particle[] = [];
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(kind === "lantern" ? 14 : 42, (w * h) / (kind === "lantern" ? 90000 : 32000)));
      parts = Array.from({ length: count }, () => spawn(kind, w, h, colors, true));
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(3, (now - last) / 16.67);
      last = now;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.x += (p.vx + Math.sin(now * 0.0008 + p.phase) * 0.25) * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        if (p.y > h + 24 || p.y < -24 || p.x < -24 || p.x > w + 24) parts[i] = spawn(kind, w, h, colors, false);
        else draw(ctx, kind, p, now);
      }
      raf = requestAnimationFrame(loop);
    };
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };
    raf = requestAnimationFrame(loop);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      ctx.clearRect(0, 0, w, h);
    };
  }, [active, theme]);

  if (!active) return null;
  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-40" />;
}
