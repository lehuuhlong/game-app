'use client';

/**
 * Glassmorphic Cyber Mini-Map Component for Neon Drift 3D.
 * Displays real-time circuit trajectory, player location, ghost position,
 * checkpoints, and start/finish line in a transparent, non-intrusive HUD overlay.
 * Follows Dark Sanctuary single-accent styling (#60a5fa) and Glassmorphism best practices.
 */

import React, { useMemo, useSyncExternalStore } from 'react';
import {
  TRACK_CURVE,
  mapWorldToSvg,
  MINI_MAP_SVG_PATH,
  START_LINE_SVG,
  CHECKPOINT_SVG_POINTS,
} from './track3D';

const emptySubscribe = () => () => {};
function useIsMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

interface NeonDriftMiniMapProps {
  trackProgress: number; // 0..1 player progress
  ghostProgress: number | null; // 0..1 ghost progress (if active)
  hasGhost: boolean;
  isDrifting?: boolean;
}

export function NeonDriftMiniMap({
  trackProgress,
  ghostProgress,
  hasGhost,
  isDrifting = false,
}: NeonDriftMiniMapProps) {
  const mounted = useIsMounted();

  // Compute player position in SVG coordinates
  const playerPos = useMemo(() => {
    const clampedU = ((trackProgress % 1.0) + 1.0) % 1.0;
    const pt = TRACK_CURVE.getPointAt(clampedU);
    return mapWorldToSvg(pt.x, pt.z);
  }, [trackProgress]);

  // Compute ghost position in SVG coordinates (if ghost is playing)
  const ghostPos = useMemo(() => {
    if (ghostProgress === null) return null;
    const clampedU = ((ghostProgress % 1.0) + 1.0) % 1.0;
    const pt = TRACK_CURVE.getPointAt(clampedU);
    return mapWorldToSvg(pt.x, pt.z);
  }, [ghostProgress]);

  const progressPercent = mounted
    ? Math.round((((trackProgress % 1.0) + 1.0) % 1.0) * 100)
    : 0;

  return (
    <div className="w-[132px] sm:w-[156px] bg-[#050a18]/45 backdrop-blur-md border border-[#1e293b]/70 hover:border-accent/40 rounded-xl p-2 sm:p-2.5 shadow-xl transition-all select-none">
      {/* Top Header Label */}
      <div className="flex items-center justify-between mb-1 px-0.5">
        <span className="text-[9px] font-mono font-bold tracking-wider text-foreground-secondary uppercase">
          Metropolis GP
        </span>
        <span className="text-[9px] font-mono font-semibold text-accent tabular-nums">
          {progressPercent}%
        </span>
      </div>

      {/* Circuit Vector Graphic */}
      <div className="relative w-full aspect-[160/140]">
        <svg
          viewBox="0 0 160 140"
          className="w-full h-full overflow-visible pointer-events-none"
        >
          {/* Base Outer Road Surface */}
          <path
            d={MINI_MAP_SVG_PATH}
            fill="none"
            stroke="#1e293b"
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Inner Asphalt Ribbon */}
          <path
            d={MINI_MAP_SVG_PATH}
            fill="none"
            stroke="#0c1425"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Centerline Neon Laser Guide */}
          <path
            d={MINI_MAP_SVG_PATH}
            fill="none"
            stroke="#3b82f6"
            strokeWidth="1"
            strokeOpacity="0.45"
            strokeDasharray="3 3"
          />

          {/* Start/Finish Line Tick */}
          <line
            x1={START_LINE_SVG.x1}
            y1={START_LINE_SVG.y1}
            x2={START_LINE_SVG.x2}
            y2={START_LINE_SVG.y2}
            stroke="#f1f5f9"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* 10 Checkpoint dots */}
          {CHECKPOINT_SVG_POINTS.map((cp, idx) => (
            <circle
              key={idx}
              cx={cp.sx}
              cy={cp.sy}
              r={1.4}
              fill="#475569"
              opacity={0.8}
            />
          ))}

          {/* Ghost Car Marker (Cyan ring) */}
          {mounted && ghostPos && (
            <g>
              <circle
                cx={ghostPos.sx}
                cy={ghostPos.sy}
                r={3.2}
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.5"
                strokeDasharray="2 1"
              />
            </g>
          )}

          {/* Player Car Marker (Accent Blue with pulsing radar) */}
          {mounted && (
            <g>
              <circle
                cx={playerPos.sx}
                cy={playerPos.sy}
                r={isDrifting ? 7 : 5}
                fill="#60a5fa"
                fillOpacity={isDrifting ? 0.45 : 0.25}
                className="animate-pulse"
              />
              <circle
                cx={playerPos.sx}
                cy={playerPos.sy}
                r={3.6}
                fill="#60a5fa"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
            </g>
          )}
        </svg>
      </div>

      {/* Mini Legend Footer */}
      <div className="flex items-center justify-between text-[8px] font-mono text-foreground-muted mt-1 px-0.5">
        <div className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block" />
          <span>YOU</span>
        </div>
        {hasGhost && (
          <div className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full border border-[#38bdf8] inline-block" />
            <span className="text-[#38bdf8]">GHOST</span>
          </div>
        )}
      </div>
    </div>
  );
}
