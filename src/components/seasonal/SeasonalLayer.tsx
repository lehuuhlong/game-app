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

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { subscribeVietnamDate } from "@/hooks/useVietnamDate";
import { tetDay } from "@/config/tet2027";
import { usePathname } from "@/i18n/navigation";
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
  if (tetDay(Date.now())) return "tet";
  return getActiveEvent()?.theme ?? null;
}

// Re-check at midnight in Vietnam and when a sleeping tab returns.
function subscribeTheme(cb: () => void) {
  const stop = subscribeVietnamDate(cb);
  window.addEventListener("popstate", cb);
  return () => {
    stop();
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
    root.dataset.holidayFx = effects ? "on" : "off";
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
  }, [theme, effects]);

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
//
// Each particle is a tiny SVG moved by CSS transform/opacity animations (globals.css,
// `fx-*`), which the browser runs on the compositor: the main thread does no per-frame
// work, so page navigation and input never compete with the effect. (A full-screen
// canvas redrawn every frame cost a phone ~40% of a core on every page.)

const RISING: ParticleKind[] = ["heart", "bubble", "lantern", "spark"];
/** Particles stop at this many for the viewport classes below (CSS hides the rest). */
const MAX_PARTICLES = 42;
const MAX_LANTERNS = 14;
/** Viewport height the fall speeds are tuned for; taller screens fall proportionally faster. */
const REF_HEIGHT = 900;
/** Horizontal sway: ±19 px over a ~7.9 s cycle. */
const SWAY_HALF_PERIOD_S = 3.93;

function palette(theme: ThemeId): string[] {
  const t = THEMES[theme];
  switch (theme) {
    // Pencil tones that read on the paper page (white snow vanished on it).
    case "christmas":
      return ["#8fb0d6", "#a5bfdd", "#7d9fc8"];
    case "tet":
      return ["#e3c46e", "#e8b6b0", "#d9b56a"];
    case "midautumn":
      return ["#c2704e", "#d9a35e", "#e2bd84"];
    case "halloween":
      return ["#b8794a", "#9c6a3f", "#8a7aa8"];
    default:
      return [t.accent, t.secondary, "#9db4cf"];
  }
}

/** Deterministic random (Park–Miller) so the layout is stable and rendering stays pure. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

interface Particle {
  /** Which gutter the particle falls in (-1 left, 1 right). */
  side: -1 | 1;
  /** How far into its gutter it starts, 0 (the screen edge) to 1 (the gutter's inner edge). */
  inset: number;
  r: number;
  color: string;
  /** Seconds to cross the reference viewport height. */
  travel: number;
  /** Total horizontal drift over one crossing, px. */
  drift: number;
  /** Seconds per full turn; negative turns counter-clockwise. 0 = no spin. */
  spin: number;
  /** 0..1 offsets of each loop, so particles start spread over the screen. */
  phase: number;
  swayPhase: number;
  spinPhase: number;
  /** Viewport class at which this particle appears (density grows with screen size). */
  tier: 0 | 1 | 2 | 3;
}

function makeParticles(kind: ParticleKind, colors: string[]): Particle[] {
  const rand = seeded(kind.length * 7919 + colors.length);
  const lantern = kind === "lantern";
  const count = lantern ? MAX_LANTERNS : MAX_PARTICLES;
  const list: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const r = kind === "snow" ? 1.2 + rand() * 2.4 : lantern ? 5 + rand() * 4 : kind === "spark" ? 1.5 + rand() * 2.5 : 3 + rand() * 3.5;
    // px per 60 Hz frame, as the canvas version used.
    const speed = kind === "snow" ? 0.25 + rand() * 0.55 : lantern ? 0.15 + rand() * 0.2 : 0.3 + rand() * 0.45;
    const vx = (rand() - 0.5) * 0.3;
    const vr = (rand() - 0.5) * 0.02;
    const travel = (REF_HEIGHT + 96) / (speed * 60);
    const radPerSecond = Math.abs(vr) * 60;
    // Phone ~10, tablet ~24, laptop ~36, desktop 42 (lanterns: 4 / 9 / 14).
    const tier = lantern ? (i < 4 ? 0 : i < 9 ? 1 : 2) : i < 10 ? 0 : i < 24 ? 1 : i < 36 ? 2 : 3;
    // Particles fall in the page gutters only, never across the text column (see .fx-layer).
    const side = i % 2 ? -1 : 1;
    list.push({
      side,
      inset: rand(),
      r,
      color: colors[Math.floor(rand() * colors.length)],
      travel,
      // Drift only outward, toward the screen edge, and never far.
      drift: side * Math.min(48, Math.abs(vx * 60 * travel)),
      spin: radPerSecond < 0.05 ? 0 : (Math.sign(vr) * (Math.PI * 2)) / radPerSecond,
      phase: rand(),
      swayPhase: rand(),
      spinPhase: rand(),
      tier,
    });
  }
  return list;
}

const TIER_CLASS = ["block", "hidden md:block", "hidden lg:block", "hidden xl:block"] as const;

/** Half-size of the SVG box per kind, in units of r. */
function extent(kind: ParticleKind) {
  return kind === "spark" ? 2.1 : kind === "lantern" || kind === "flower" ? 1.45 : 1.25;
}

/** The particle's shape, centred on 0,0 — the same geometry the canvas version drew. */
function Shape({ kind, r, color }: { kind: ParticleKind; r: number; color: string }) {
  switch (kind) {
    case "snow": {
      // A doodled snowflake: three crossed pencil strokes.
      const a = r * 1.15;
      return (
        <g stroke={color} strokeWidth={Math.max(1, r * 0.32)} strokeLinecap="round" opacity={0.8}>
          <path d={`M0 ${-a}V${a}`} />
          <path d={`M${-a * 0.87} ${-a / 2}L${a * 0.87} ${a / 2}`} />
          <path d={`M${-a * 0.87} ${a / 2}L${a * 0.87} ${-a / 2}`} />
        </g>
      );
    }
    case "spark": {
      const a = r * 0.45;
      const b = r * 2;
      return <polygon points={`0,${-b} ${a},${-a} ${b},0 ${a},${a} 0,${b} ${-a},${a} ${-b},0 ${-a},${-a}`} fill={color} opacity={0.8} />;
    }
    case "petal":
      return <ellipse rx={r} ry={r * 0.55} fill={color} opacity={0.7} />;
    case "flower":
      return (
        <g fill={color}>
          {[0, 1, 2, 3, 4].map((i) => (
            <ellipse key={i} cy={-r * 0.6} rx={r * 0.38} ry={r * 0.62} opacity={0.65} transform={`rotate(${72 * (i + 1)})`} />
          ))}
        </g>
      );
    case "heart":
      return (
        <path
          d={`M0 ${r * 0.9}C${-r * 1.4} ${-r * 0.1} ${-r * 0.6} ${-r * 1.2} 0 ${-r * 0.4}C${r * 0.6} ${-r * 1.2} ${r * 1.4} ${-r * 0.1} 0 ${r * 0.9}Z`}
          fill={color}
          opacity={0.55}
        />
      );
    case "star": {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.45;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        pts.push(`${(Math.cos(a) * rad).toFixed(2)},${(Math.sin(a) * rad).toFixed(2)}`);
      }
      return <polygon points={pts.join(" ")} fill={color} opacity={0.7} />;
    }
    case "bubble":
      return <circle r={r} fill="none" stroke={color} strokeWidth={1} opacity={0.45} />;
    case "lantern":
      return (
        <g>
          <ellipse rx={r * 0.8} ry={r} fill={color} opacity={0.6} />
          <rect x={-r * 0.35} y={-r * 1.15} width={r * 0.7} height={r * 0.22} fill="#f3dfae" opacity={0.5} />
          <rect x={-r * 0.35} y={r * 0.95} width={r * 0.7} height={r * 0.22} fill="#f3dfae" opacity={0.5} />
        </g>
      );
    case "leaf":
      return <path d={`M${-r} 0Q0 ${-r * 0.9} ${r} 0Q0 ${r * 0.9} ${-r} 0Z`} fill={color} opacity={0.6} />;
  }
}

function Particles() {
  const { theme, effects } = useSeasonal();
  const pathname = usePathname() ?? "/";
  const inArena = /^\/games\/.+/.test(pathname);
  const active = Boolean(theme) && effects && !inArena;
  const kind = theme ? THEMES[theme].particle : null;
  const particles = useMemo(() => (theme && kind ? makeParticles(kind, palette(theme)) : []), [theme, kind]);

  if (!active || !kind) return null;
  const rising = RISING.includes(kind);
  // Sparks and stars twinkle; lanterns sway instead of spinning; hearts stay upright.
  const twinkle = kind === "spark" ? 0.79 : kind === "star" ? 1.05 : 0;
  const ext = extent(kind);

  return (
    <div aria-hidden="true" className="fx-layer pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {particles.map((p, i) => {
        const half = Math.ceil(p.r * ext) + 1;
        const size = half * 2;
        const spinning = kind !== "lantern" && kind !== "heart" && kind !== "snow" && kind !== "bubble" && p.spin !== 0;
        // One element carries the fall (`translate`) and the sway (`transform`); a child only
        // when the shape also turns or twinkles, so plain snow is one animated node.
        const inner: string[][] = [];
        if (kind === "lantern") inner.push(["fx-swing", "3.14s", `${(-p.spinPhase * 6.28).toFixed(2)}s`, "ease-in-out", "alternate"]);
        if (spinning) inner.push(["fx-spin", `${Math.abs(p.spin).toFixed(1)}s`, `${(-p.spinPhase * Math.abs(p.spin)).toFixed(1)}s`, "linear", p.spin < 0 ? "reverse" : "normal"]);
        if (twinkle) inner.push(["fx-twinkle", `${twinkle}s`, `${(-p.spinPhase * twinkle * 2).toFixed(2)}s`, "ease-in-out", "alternate"]);
        const shape = (
          <svg width={size} height={size} viewBox={`${-half} ${-half} ${size} ${size}`} className="block overflow-visible">
            <Shape kind={kind} r={p.r} color={p.color} />
          </svg>
        );
        return (
          <div
            key={i}
            className={`absolute top-0 ${TIER_CLASS[p.tier]}`}
            style={
              {
                left:
                  // Offset by the half-size so the whole shape, not just its centre, stays in the gutter.
                  p.side < 0
                    ? `calc(var(--fx-gutter) * ${p.inset.toFixed(3)} - ${half}px)`
                    : `calc(100% - var(--fx-gutter) * ${p.inset.toFixed(3)} + ${half}px)`,
                width: size,
                height: size,
                marginLeft: -half,
                marginTop: -half,
                animationName: `${rising ? "fx-rise" : "fx-fall"}, fx-sway`,
                animationDuration: `${p.travel.toFixed(2)}s, ${SWAY_HALF_PERIOD_S}s`,
                animationDelay: `${(-p.phase * p.travel).toFixed(2)}s, ${(-p.swayPhase * SWAY_HALF_PERIOD_S * 2).toFixed(2)}s`,
                animationTimingFunction: "linear, ease-in-out",
                animationDirection: "normal, alternate",
                animationIterationCount: "infinite",
                "--fx-dx": `${p.drift.toFixed(1)}px`,
              } as CSSProperties
            }
          >
            {inner.length ? (
              <div
                style={{
                  animationName: inner.map((a) => a[0]).join(", "),
                  animationDuration: inner.map((a) => a[1]).join(", "),
                  animationDelay: inner.map((a) => a[2]).join(", "),
                  animationTimingFunction: inner.map((a) => a[3]).join(", "),
                  animationDirection: inner.map((a) => a[4]).join(", "),
                  animationIterationCount: "infinite",
                }}
              >
                {shape}
              </div>
            ) : (
              shape
            )}
          </div>
        );
      })}
    </div>
  );
}
