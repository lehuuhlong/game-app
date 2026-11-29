'use client';

import React from 'react';

interface GameVisualGraphicProps {
  id: string;
  className?: string;
}

/**
 * Bespoke dynamic SVG & CSS visual graphics for every game in the portal.
 * Each preview sits on a flat neutral ground; gradients are kept only for material shading (balls, eggs, cue wood).
 */
export function GameVisualGraphic({ id, className = '' }: GameVisualGraphicProps) {
  return (
    <div className={`relative flex h-full w-full items-center justify-center overflow-hidden select-none ${className}`}>
      {/* ── 1. FLAPPY BIRD ───────────────────────────────────────── */}
      {id === 'flappybird' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg
            viewBox="0 0 192 112"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="Flappy Bird"
          >
            {/* Clouds */}
            <g fill="white" opacity=".75">
              <ellipse cx="28" cy="23" rx="22" ry="7" />
              <ellipse cx="37" cy="17" rx="11" ry="10" />
              <ellipse cx="91" cy="37" rx="18" ry="6" />
              <ellipse cx="160" cy="20" rx="24" ry="8" />
            </g>
            {/* Pipes */}
            <g stroke="#14532d" strokeWidth="2.2" fill="#22c55e">
              <animateTransform attributeName="transform" type="translate" values="5 0;-5 0;5 0" dur="2.4s" repeatCount="indefinite" />
              <rect x="126" y="-4" width="30" height="40" />
              <rect x="122" y="32" width="38" height="12" rx="2" />
              <rect x="126" y="79" width="30" height="35" />
              <rect x="122" y="75" width="38" height="12" rx="2" />
            </g>
            {/* Bird */}
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="50 58;50 52;50 58;50 62;50 58"
                dur="1.35s"
                repeatCount="indefinite"
              />
              <g transform="rotate(-8) scale(.5)">
                <ellipse cx="0" cy="0" rx="23" ry="18" fill="#f59e0b" stroke="#92400e" strokeWidth="2.5" />
                <g>
                  <animateTransform attributeName="transform" type="rotate" values="-14 -8 7;20 -8 7;-14 -8 7" dur=".38s" repeatCount="indefinite" />
                  <ellipse cx="-8" cy="7" rx="14" ry="9" fill="#fbbf24" stroke="#92400e" strokeWidth="2.5" />
                </g>
                <circle cx="10" cy="-7" r="8" fill="white" stroke="#92400e" strokeWidth="2.5" />
                <circle cx="13" cy="-7" r="3" fill="#111827" />
                <path d="M19 1 38 6 19 10Z" fill="#fb7185" stroke="#92400e" strokeWidth="2.5" strokeLinejoin="round" />
              </g>
            </g>
            {/* Ground */}
            <rect y="101" width="192" height="11" fill="#84cc16" />
            <rect y="101" width="192" height="4" fill="#d9f99d" />
            <path d="M0 110h192" stroke="#4d7c0f" strokeWidth="2" strokeDasharray="8 5" />
          </svg>
        </div>
      )}

      {/* ── 2. T-REX RUNNER ──────────────────────────────────────── */}
      {id === 'trex' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg
            viewBox="0 0 192 112"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="T-Rex Runner"
          >
            {/* Sky Clouds & Moon */}
            <g className="fill-emerald-800/20 dark:fill-white/60">
              <circle cx="25" cy="18" r="1.5" />
              <circle cx="85" cy="12" r="1" />
              <circle cx="140" cy="22" r="1.5" />
              <circle cx="112" cy="20" r="6" className="fill-amber-400 dark:fill-slate-100" opacity="0.85" />
            </g>
            <g className="fill-emerald-900/15 dark:fill-slate-700/50">
              <animateTransform attributeName="transform" type="translate" values="10 0;-20 0;10 0" dur="4s" repeatCount="indefinite" />
              <rect x="40" y="28" width="22" height="5" rx="2.5" />
              <rect x="110" y="36" width="28" height="6" rx="3" />
            </g>
            {/* T-Rex Runner */}
            <g className="fill-emerald-700 dark:fill-emerald-400">
              <animateTransform attributeName="transform" type="translate" values="32 58;32 44;32 58" dur="1.1s" repeatCount="indefinite" />
              <g transform="scale(0.65)">
                <rect x="26" y="0" width="18" height="14" rx="2" />
                <rect x="34" y="6" width="12" height="10" rx="1" />
                <rect x="30" y="3" width="3" height="3" className="fill-emerald-100 dark:fill-slate-950" />
                <rect x="16" y="12" width="16" height="20" rx="2" />
                <rect x="10" y="20" width="18" height="16" rx="2" />
                <rect x="26" y="20" width="6" height="3" rx="1" />
                <rect x="2" y="18" width="10" height="8" rx="2" />
                <rect x="14" y="34" width="5" height="10" rx="1" />
                <rect x="22" y="34" width="5" height="10" rx="1" />
              </g>
            </g>
            {/* Cacti */}
            <g className="fill-emerald-600 dark:fill-emerald-500">
              <animateTransform attributeName="transform" type="translate" values="12 0;-16 0;12 0" dur="1.8s" repeatCount="indefinite" />
              <rect x="135" y="66" width="6" height="26" rx="2" />
              <rect x="130" y="73" width="6" height="4" rx="1" />
              <rect x="130" y="69" width="3" height="6" rx="1" />
              <rect x="139" y="76" width="6" height="4" rx="1" />
              <rect x="142" y="72" width="3" height="6" rx="1" />
            </g>
            {/* Ground Line */}
            <rect y="92" width="192" height="20" className="fill-emerald-300/40 dark:fill-slate-900" />
            <rect y="92" width="192" height="2" className="fill-emerald-600 dark:fill-emerald-500" />
            <path d="M0 98h192" className="stroke-emerald-700/40 dark:stroke-slate-600" strokeWidth="1.5" strokeDasharray="8 6" />
            {/* Score HUD */}
            {/* Right-anchored inside the area that survives a 16:10 slice crop. */}
            <text x="158" y="14" textAnchor="end" className="fill-slate-600 dark:fill-slate-400" fontFamily="monospace" fontSize="7" fontWeight="bold">
              HI 09999
            </text>
            <text x="180" y="14" textAnchor="end" className="fill-emerald-700 dark:fill-emerald-400" fontFamily="monospace" fontSize="7" fontWeight="bold">
              0248
            </text>
          </svg>
        </div>
      )}

      {/* ── 3. 2048 ─────────────────────────────────────────────── */}
      {id === '2048' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg viewBox="0 0 192 112" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label="2048">
            <rect
              x="24"
              y="12"
              width="144"
              height="88"
              rx="8"
              className="fill-amber-200/60 dark:fill-slate-800/80 stroke-amber-300 dark:stroke-slate-700"
              strokeWidth="1.5"
            />
            {/* Tile 128 */}
            <rect x="32" y="20" width="30" height="24" rx="4" fill="#64748b" />
            <text x="47" y="34" fill="#f1f5f9" fontFamily="sans-serif" fontWeight="900" fontSize="9" textAnchor="middle" dominantBaseline="middle">
              128
            </text>
            {/* Tile 512 */}
            <rect x="66" y="20" width="30" height="24" rx="4" fill="#ec4899" />
            <text x="81" y="34" fill="white" fontFamily="sans-serif" fontWeight="900" fontSize="9" textAnchor="middle" dominantBaseline="middle">
              512
            </text>
            {/* Tile 1024 */}
            <rect x="100" y="20" width="30" height="24" rx="4" fill="#ea580c" />
            <text x="115" y="34" fill="white" fontFamily="sans-serif" fontWeight="900" fontSize="8" textAnchor="middle" dominantBaseline="middle">
              1024
            </text>
            {/* Tile 64 */}
            <rect x="134" y="20" width="26" height="24" rx="4" fill="#f43f5e" />
            <text x="147" y="34" fill="#ffffff" fontFamily="sans-serif" fontWeight="900" fontSize="9" textAnchor="middle" dominantBaseline="middle">
              64
            </text>
            {/* Tile 2048 (Golden Star) */}
            <g transform="translate(32, 48)">
              <rect x="0" y="0" width="64" height="24" rx="5" fill="#f59e0b" stroke="#fde047" strokeWidth="1.5">
                <animate attributeName="opacity" values="0.9;1;0.9" dur="1.8s" repeatCount="indefinite" />
              </rect>
              <text x="32" y="14" fill="#451a03" fontFamily="sans-serif" fontWeight="900" fontSize="12" textAnchor="middle" dominantBaseline="middle">
                2048
              </text>
              <polygon points="5,4 6,7 9,8 6,9 5,12 4,9 1,8 4,7" fill="#ffffff" />
            </g>
            {/* Tile 256 */}
            <rect x="100" y="48" width="30" height="24" rx="4" fill="#8b5cf6" />
            <text x="115" y="62" fill="white" fontFamily="sans-serif" fontWeight="900" fontSize="9" textAnchor="middle" dominantBaseline="middle">
              256
            </text>
            {/* Tile 32 */}
            <rect x="134" y="48" width="26" height="24" rx="4" fill="#f97316" />
            <text x="147" y="62" fill="#ffffff" fontFamily="sans-serif" fontWeight="900" fontSize="9" textAnchor="middle" dominantBaseline="middle">
              32
            </text>
            {/* Bottom Row */}
            <rect x="32" y="76" width="30" height="18" rx="3" className="fill-amber-300/80 dark:fill-slate-900" />
            <text
              x="47"
              y="86"
              className="fill-amber-950 dark:fill-slate-400"
              fontFamily="sans-serif"
              fontWeight="900"
              fontSize="8"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              2
            </text>
            <rect x="66" y="76" width="30" height="18" rx="3" className="fill-amber-300/80 dark:fill-slate-900" />
            <text
              x="81"
              y="86"
              className="fill-amber-950 dark:fill-slate-400"
              fontFamily="sans-serif"
              fontWeight="900"
              fontSize="8"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              4
            </text>
            <rect x="100" y="76" width="30" height="18" rx="3" fill="#38bdf8" />
            <text x="115" y="86" fill="#ffffff" fontFamily="sans-serif" fontWeight="900" fontSize="8" textAnchor="middle" dominantBaseline="middle">
              8
            </text>
            <rect x="134" y="76" width="26" height="18" rx="3" fill="#10b981" />
            <text x="147" y="86" fill="#ffffff" fontFamily="sans-serif" fontWeight="900" fontSize="8" textAnchor="middle" dominantBaseline="middle">
              16
            </text>
          </svg>
        </div>
      )}

      {/* ── 4. CHESS ────────────────────────────────────────────── */}
      {id === 'chess' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg viewBox="0 0 192 112" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Chess">
            <g transform="translate(96, 68) scale(1, 0.52) rotate(45)">
              <rect
                x="-55"
                y="-55"
                width="110"
                height="110"
                rx="5"
                className="fill-amber-900/20 dark:fill-slate-800 stroke-amber-800/40 dark:stroke-slate-600"
                strokeWidth="3"
              />
              {/* Checkers */}
              <rect x="-45" y="-45" width="22" height="22" fill="#fffbeb" />
              <rect x="-23" y="-45" width="22" height="22" fill="#78350f" />
              <rect x="-1" y="-45" width="22" height="22" fill="#fffbeb" />
              <rect x="21" y="-45" width="22" height="22" fill="#78350f" />
              <rect x="-45" y="-23" width="22" height="22" fill="#78350f" />
              <rect x="-23" y="-23" width="22" height="22" fill="#38bdf8" fillOpacity="0.75" />
              <rect x="-1" y="-23" width="22" height="22" fill="#78350f" />
              <rect x="21" y="-23" width="22" height="22" fill="#fffbeb" />
              <rect x="-45" y="-1" width="22" height="22" fill="#fffbeb" />
              <rect x="-23" y="-1" width="22" height="22" fill="#78350f" />
              <rect x="-1" y="-1" width="22" height="22" fill="#38bdf8" fillOpacity="0.9" />
              <rect x="21" y="-1" width="22" height="22" fill="#78350f" />
            </g>
            {/* Gold King Piece */}
            <g transform="translate(96, 46)">
              <animateTransform attributeName="transform" type="translate" values="96 46;96 42;96 46" dur="2s" repeatCount="indefinite" />
              <path d="M-2 -24 H2 V-21 H-2 Z M-5 -23 H5 V-21 H-5 Z" fill="#fde047" />
              <path
                d="M-9 -19 C-9 -22 9 -22 9 -19 C8 -16 7 -13 8 -10 C5 -11 -5 -11 -8 -10 C-7 -13 -8 -16 -9 -19 Z"
                fill="#f59e0b"
                stroke="#78350f"
                strokeWidth="1.2"
              />
              <path d="M-8 -10 C-8 -5 -5 9 -10 18 H10 C5 9 8 -5 8 -10 Z" fill="#f59e0b" stroke="#78350f" strokeWidth="1.2" />
              <rect x="-12" y="18" width="24" height="5" rx="1.5" fill="#f59e0b" stroke="#78350f" strokeWidth="1.2" />
            </g>
            {/* Silver Knight (Left) */}
            <g transform="translate(54, 56) scale(0.65)">
              <path
                d="M-8 -18 C-4 -22 8 -20 10 -14 C12 -10 6 -6 8 -2 C6 6 8 14 10 18 H-10 C-8 12 -10 4 -8 -6 Z"
                fill="#64748b"
                stroke="#334155"
                strokeWidth="1.5"
              />
              <rect x="-12" y="18" width="24" height="5" rx="1.5" fill="#64748b" stroke="#334155" strokeWidth="1.5" />
            </g>
            {/* Silver Queen (Right) */}
            <g transform="translate(138, 56) scale(0.65)">
              <circle cx="-8" cy="-20" r="1.5" fill="#f8fafc" />
              <circle cx="0" cy="-22" r="2" fill="#f8fafc" />
              <circle cx="8" cy="-20" r="1.5" fill="#f8fafc" />
              <path
                d="M-8 -19 L-5 -12 L0 -20 L5 -12 L8 -19 C7 -10 6 8 10 18 H-10 C-6 8 -7 -10 -8 -19 Z"
                fill="#64748b"
                stroke="#334155"
                strokeWidth="1.5"
              />
              <rect x="-12" y="18" width="24" height="5" rx="1.5" fill="#64748b" stroke="#334155" strokeWidth="1.5" />
            </g>
          </svg>
        </div>
      )}

      {/* ── 5. MONOPOLY ─────────────────────────────────────────── */}
      {id === 'monopoly' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg viewBox="0 0 192 112" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Monopoly">
            <g transform="translate(96, 62) scale(1, 0.5) rotate(45)">
              <rect x="-50" y="-50" width="100" height="100" rx="5" fill="#ecfdf5" stroke="#047857" strokeWidth="3.5" />
              <rect x="-35" y="-35" width="70" height="70" fill="#d1fae5" stroke="#059669" strokeWidth="1.5" />
              {/* Properties */}
              <rect x="-35" y="-50" width="15" height="15" fill="#fee2e2" stroke="#dc2626" strokeWidth="0.8" />
              <rect x="-35" y="-50" width="15" height="5" fill="#ef4444" />
              <rect x="-20" y="-50" width="15" height="15" fill="#fee2e2" stroke="#dc2626" strokeWidth="0.8" />
              <rect x="-20" y="-50" width="15" height="5" fill="#ef4444" />
              <rect x="35" y="-35" width="15" height="15" fill="#fef3c7" stroke="#d97706" strokeWidth="0.8" />
              <rect x="45" y="-35" width="5" height="15" fill="#f59e0b" />
            </g>
            {/* Animated Dice */}
            {/* Position on the outer group: animateTransform replaces the inner group's transform. */}
            <g transform="translate(74, 52)">
              <g transform="rotate(-10)">
              <animateTransform attributeName="transform" type="rotate" values="-10; -5; -10" dur="1.5s" repeatCount="indefinite" />
              <rect x="-13" y="-13" width="26" height="26" rx="5" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.8" />
              <circle cx="-6" cy="-6" r="2.5" fill="#0f172a" />
              <circle cx="-6" cy="6" r="2.5" fill="#0f172a" />
              <circle cx="6" cy="-6" r="2.5" fill="#0f172a" />
              <circle cx="6" cy="6" r="2.5" fill="#0f172a" />
              </g>
            </g>
            <g transform="translate(116, 56)">
              <g transform="rotate(14)">
              <animateTransform attributeName="transform" type="rotate" values="14; 20; 14" dur="1.5s" repeatCount="indefinite" />
              <rect x="-12" y="-12" width="24" height="24" rx="5" fill="#f59e0b" stroke="#fde047" strokeWidth="1.8" />
              <circle cx="-5" cy="-5" r="2" fill="#451a03" />
              <circle cx="5" cy="-5" r="2" fill="#451a03" />
              <circle cx="0" cy="0" r="2.5" fill="#ffffff" />
              <circle cx="-5" cy="5" r="2" fill="#451a03" />
              <circle cx="5" cy="5" r="2" fill="#451a03" />
            </g>
            </g>
            {/* Cash Dollar Note */}
            <g transform="translate(42, 74) rotate(-20)">
              <rect x="-14" y="-8" width="28" height="16" rx="2" fill="#10b981" stroke="#059669" strokeWidth="1.2" />
              <text x="0" y="2.5" fill="white" fontFamily="sans-serif" fontWeight="900" fontSize="9" textAnchor="middle">
                $
              </text>
            </g>
          </svg>
        </div>
      )}

      {/* ── 6. CARO (GOMOKU) ─────────────────────────────────────── */}
      {id === 'caro' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg viewBox="0 0 192 112" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Caro">
            <rect
              x="24"
              y="12"
              width="144"
              height="88"
              rx="8"
              className="fill-white/80 dark:fill-slate-900/90 stroke-violet-300 dark:stroke-slate-700"
              strokeWidth="1.5"
            />
            {/* Grid Lines */}
            <g className="stroke-violet-400/40 dark:stroke-slate-600/50" strokeWidth="1" strokeDasharray="2 3">
              <line x1="32" y1="34" x2="160" y2="34" />
              <line x1="32" y1="56" x2="160" y2="56" />
              <line x1="32" y1="78" x2="160" y2="78" />
              <line x1="56" y1="20" x2="56" y2="92" />
              <line x1="82" y1="20" x2="82" y2="92" />
              <line x1="108" y1="20" x2="108" y2="92" />
              <line x1="134" y1="20" x2="134" y2="92" />
            </g>
            {/* Laser Line */}
            <line x1="44" y1="56" x2="148" y2="56" stroke="#a855f7" strokeWidth="4" strokeLinecap="round" opacity="0.65">
              <animate attributeName="opacity" values="0.4;0.9;0.4" dur="1.2s" repeatCount="indefinite" />
            </line>
            {/* O's and X's */}
            <circle cx="56" cy="34" r="7" stroke="#0284c7" strokeWidth="2.5" fill="rgba(56,189,248,0.2)" />
            <circle cx="134" cy="34" r="7" stroke="#0284c7" strokeWidth="2.5" fill="rgba(56,189,248,0.2)" />
            {[56, 82, 108, 134].map((x, i) => (
              <g key={i} transform={`translate(${x}, 56)`}>
                <line x1="-5" y1="-5" x2="5" y2="5" stroke="#7c3aed" strokeWidth="3" strokeLinecap="round" />
                <line x1="5" y1="-5" x2="-5" y2="5" stroke="#7c3aed" strokeWidth="3" strokeLinecap="round" />
              </g>
            ))}
            <circle cx="82" cy="78" r="7" stroke="#0284c7" strokeWidth="2.5" fill="rgba(56,189,248,0.2)" />
          </svg>
        </div>
      )}

      {/* ── 7. BATTLESHIP ────────────────────────────────────────── */}
      {id === 'battleship' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg
            viewBox="0 0 192 112"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="Battleship"
          >
            {/* Grid */}
            <g className="stroke-sky-600/25 dark:stroke-sky-400/25" strokeWidth="0.8">
              <line x1="30" y1="0" x2="30" y2="112" />
              <line x1="60" y1="0" x2="60" y2="112" />
              <line x1="90" y1="0" x2="90" y2="112" />
              <line x1="120" y1="0" x2="120" y2="112" />
              <line x1="150" y1="0" x2="150" y2="112" />
              <line x1="0" y1="28" x2="192" y2="28" />
              <line x1="0" y1="56" x2="192" y2="56" />
              <line x1="0" y1="84" x2="192" y2="84" />
            </g>
            {/* Sonar Radar */}
            <g transform="translate(56, 56)">
              <circle cx="0" cy="0" r="38" className="stroke-sky-600/40 dark:stroke-sky-400/40" strokeWidth="1.2" />
              <circle cx="0" cy="0" r="24" className="stroke-sky-600/30 dark:stroke-sky-400/30" strokeWidth="1" strokeDasharray="3 3" />
              <path d="M0 0 L26 -26 A38 38 0 0 1 38 0 Z" fill="#0284c7" fillOpacity="0.25">
                <animateTransform attributeName="transform" type="rotate" values="0;360" dur="4s" repeatCount="indefinite" />
              </path>
              <circle cx="16" cy="-12" r="2" fill="#0284c7" />
            </g>
            {/* Aircraft Carrier */}
            <g transform="translate(126, 46)">
              <path d="M-30 0 L26 -3 L32 0 L26 3 L-30 0 Z" className="fill-slate-700 dark:fill-slate-400" stroke="#334155" strokeWidth="1" />
              <line x1="-24" y1="0" x2="20" y2="0" stroke="#f8fafc" strokeWidth="1" strokeDasharray="4 3" />
              <rect x="5" y="-6" width="9" height="3" rx="0.5" className="fill-slate-800 dark:fill-slate-300" />
            </g>
            {/* Explosion Hit */}
            <g transform="translate(136, 44)">
              <circle cx="0" cy="0" r="10" stroke="#ef4444" strokeWidth="1.2" opacity="0.7">
                <animate attributeName="r" values="6;12;6" dur="1s" repeatCount="indefinite" />
              </circle>
              <polygon points="0,-8 2,-2 8,-2 3,2 5,8 0,4 -5,8 -3,2 -8,-2 -2,-2" fill="#ef4444" />
              <circle cx="0" cy="0" r="2" fill="#ffffff" />
            </g>
            {/* Patrol Boat */}
            <g transform="translate(126, 80)">
              <path d="M-15 0 L12 -2 L16 0 L12 2 L-15 0 Z" className="fill-slate-600 dark:fill-slate-400" />
            </g>
          </svg>
        </div>
      )}

      {/* ── 8. WORDLE ───────────────────────────────────────────── */}
      {id === 'wordle' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg viewBox="0 0 192 112" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Wordle">
            <g transform="translate(32, 16)">
              {/* Row 1 */}
              <rect x="0" y="0" width="22" height="22" rx="4" fill="#eab308" />
              <text x="11" y="13" fill="#ffffff" fontFamily="monospace" fontWeight="900" fontSize="11" textAnchor="middle" dominantBaseline="middle">
                G
              </text>
              <rect x="26" y="0" width="22" height="22" rx="4" fill="#22c55e" />
              <text x="37" y="13" fill="#ffffff" fontFamily="monospace" fontWeight="900" fontSize="11" textAnchor="middle" dominantBaseline="middle">
                A
              </text>
              <rect x="52" y="0" width="22" height="22" rx="4" className="fill-slate-400 dark:fill-slate-700" />
              <text x="63" y="13" fill="#f8fafc" fontFamily="monospace" fontWeight="900" fontSize="11" textAnchor="middle" dominantBaseline="middle">
                M
              </text>
              <rect x="78" y="0" width="22" height="22" rx="4" fill="#eab308" />
              <text x="89" y="13" fill="#ffffff" fontFamily="monospace" fontWeight="900" fontSize="11" textAnchor="middle" dominantBaseline="middle">
                E
              </text>
              <rect x="104" y="0" width="22" height="22" rx="4" fill="#22c55e" />
              <text x="115" y="13" fill="#ffffff" fontFamily="monospace" fontWeight="900" fontSize="11" textAnchor="middle" dominantBaseline="middle">
                S
              </text>

              {/* Row 2 */}
              <rect x="0" y="28" width="22" height="22" rx="4" fill="#eab308" />
              <text x="11" y="41" fill="#ffffff" fontFamily="monospace" fontWeight="900" fontSize="11" textAnchor="middle" dominantBaseline="middle">
                P
              </text>
              <rect x="26" y="28" width="22" height="22" rx="4" fill="#22c55e" />
              <text x="37" y="41" fill="#ffffff" fontFamily="monospace" fontWeight="900" fontSize="11" textAnchor="middle" dominantBaseline="middle">
                L
              </text>
              <rect x="52" y="28" width="22" height="22" rx="4" fill="#22c55e" />
              <text x="63" y="41" fill="#ffffff" fontFamily="monospace" fontWeight="900" fontSize="11" textAnchor="middle" dominantBaseline="middle">
                A
              </text>
              <rect x="78" y="28" width="22" height="22" rx="4" className="fill-slate-400 dark:fill-slate-700" />
              <text x="89" y="41" fill="#f8fafc" fontFamily="monospace" fontWeight="900" fontSize="11" textAnchor="middle" dominantBaseline="middle">
                N
              </text>
              <rect x="104" y="28" width="22" height="22" rx="4" className="fill-slate-400 dark:fill-slate-700" />
              <text x="115" y="41" fill="#f8fafc" fontFamily="monospace" fontWeight="900" fontSize="11" textAnchor="middle" dominantBaseline="middle">
                E
              </text>

              {/* Row 3: VICTORY PLAYS */}
              {['P', 'L', 'A', 'Y', 'S'].map((char, i) => (
                <g key={i} transform={`translate(${i * 26}, 56)`}>
                  <rect x="0" y="0" width="22" height="22" rx="4" fill="#22c55e" stroke="#86efac" strokeWidth="1">
                    <animate attributeName="opacity" values="0.85;1;0.85" dur="1.5s" repeatCount="indefinite" />
                  </rect>
                  <text
                    x="11"
                    y="13"
                    fill="#ffffff"
                    fontFamily="monospace"
                    fontWeight="900"
                    fontSize="12"
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    {char}
                  </text>
                </g>
              ))}
            </g>
          </svg>
        </div>
      )}

      {/* ── 9. MINESWEEPER ──────────────────────────────────────── */}
      {id === 'minesweeper' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg
            viewBox="0 0 192 112"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="Minesweeper"
          >
            <g transform="translate(24, 16)">
              <rect
                x="0"
                y="0"
                width="24"
                height="24"
                rx="4"
                className="fill-white dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700"
                strokeWidth="1"
              />
              <text x="12" y="14" fill="#0284c7" fontFamily="monospace" fontWeight="900" fontSize="12" textAnchor="middle" dominantBaseline="middle">
                1
              </text>
              <rect
                x="28"
                y="0"
                width="24"
                height="24"
                rx="4"
                className="fill-white dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700"
                strokeWidth="1"
              />
              <text x="40" y="14" fill="#16a34a" fontFamily="monospace" fontWeight="900" fontSize="12" textAnchor="middle" dominantBaseline="middle">
                2
              </text>
              <rect
                x="56"
                y="0"
                width="24"
                height="24"
                rx="4"
                className="fill-white dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700"
                strokeWidth="1"
              />
              <text x="68" y="14" fill="#dc2626" fontFamily="monospace" fontWeight="900" fontSize="12" textAnchor="middle" dominantBaseline="middle">
                3
              </text>

              <rect
                x="0"
                y="28"
                width="24"
                height="24"
                rx="4"
                className="fill-white dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700"
                strokeWidth="1"
              />
              <text x="12" y="42" fill="#0284c7" fontFamily="monospace" fontWeight="900" fontSize="12" textAnchor="middle" dominantBaseline="middle">
                1
              </text>
              {/* Flagged Mine */}
              <rect x="28" y="28" width="24" height="24" rx="4" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.2" />
              <line x1="36" y1="34" x2="36" y2="48" stroke="#475569" strokeWidth="1.5" />
              <polygon points="36,34 46,38 36,42" fill="#ef4444" />
              <rect
                x="56"
                y="28"
                width="24"
                height="24"
                rx="4"
                className="fill-white dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700"
                strokeWidth="1"
              />
              <text x="68" y="42" fill="#16a34a" fontFamily="monospace" fontWeight="900" fontSize="12" textAnchor="middle" dominantBaseline="middle">
                2
              </text>

              <rect
                x="0"
                y="56"
                width="24"
                height="24"
                rx="4"
                className="fill-slate-200 dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-800"
                strokeWidth="1"
              />
              <rect
                x="28"
                y="56"
                width="24"
                height="24"
                rx="4"
                className="fill-white dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-700"
                strokeWidth="1"
              />
              <text x="40" y="70" fill="#0284c7" fontFamily="monospace" fontWeight="900" fontSize="12" textAnchor="middle" dominantBaseline="middle">
                1
              </text>
              <rect
                x="56"
                y="56"
                width="24"
                height="24"
                rx="4"
                className="fill-slate-200 dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-800"
                strokeWidth="1"
              />
            </g>
            {/* 3D Naval Mine */}
            <g transform="translate(142, 56)">
              <g className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="4" strokeLinecap="round">
                <line x1="0" y1="-26" x2="0" y2="26" />
                <line x1="-26" y1="0" x2="26" y2="0" />
                <line x1="-18" y1="-18" x2="18" y2="18" />
                <line x1="-18" y1="18" x2="18" y2="-18" />
              </g>
              <circle cx="0" cy="0" r="22" className="fill-slate-700 dark:fill-slate-800 stroke-slate-500" strokeWidth="1.8" />
              <circle cx="0" cy="0" r="4" fill="#ef4444">
                <animate attributeName="fill" values="#ef4444;#fee2e2;#ef4444" dur="0.8s" repeatCount="indefinite" />
              </circle>
            </g>
          </svg>
        </div>
      )}

      {/* ── 10. SUDOKU ──────────────────────────────────────────── */}
      {id === 'sudoku' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg viewBox="0 0 192 112" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Sudoku">
            <g transform="translate(50, 10)">
              <rect
                x="0"
                y="0"
                width="92"
                height="92"
                rx="6"
                className="fill-white/85 dark:fill-slate-900/90 stroke-sky-400 dark:stroke-sky-500"
                strokeWidth="2"
              />
              {/* Intersection Cross */}
              <rect x="0" y="31" width="92" height="15" fill="#38bdf8" fillOpacity="0.2" />
              <rect x="31" y="0" width="15" height="92" fill="#38bdf8" fillOpacity="0.2" />
              <rect x="31" y="31" width="15" height="15" fill="#0284c7" fillOpacity="0.35" stroke="#0284c7" strokeWidth="1" />
              {/* Block Borders */}
              <line x1="31" y1="0" x2="31" y2="92" stroke="#0284c7" strokeWidth="1.5" />
              <line x1="62" y1="0" x2="62" y2="92" stroke="#0284c7" strokeWidth="1.5" />
              <line x1="0" y1="31" x2="92" y2="31" stroke="#0284c7" strokeWidth="1.5" />
              <line x1="0" y1="62" x2="92" y2="62" stroke="#0284c7" strokeWidth="1.5" />
              {/* Numbers */}
              <g fontFamily="sans-serif" fontWeight="900" fontSize="8" textAnchor="middle" dominantBaseline="middle">
                <text x="15" y="16" className="fill-slate-800 dark:fill-slate-100">
                  5
                </text>
                <text x="46" y="16" className="fill-slate-500 dark:fill-slate-400">
                  3
                </text>
                <text x="77" y="16" className="fill-slate-800 dark:fill-slate-100">
                  7
                </text>
                <text x="15" y="47" className="fill-slate-500 dark:fill-slate-400">
                  6
                </text>
                <text x="39" y="39" className="fill-sky-950 dark:fill-white font-extrabold" fontSize="9">
                  8
                </text>
                <text x="77" y="47" fill="#0284c7">
                  1
                </text>
                <text x="15" y="77" className="fill-slate-800 dark:fill-slate-100">
                  4
                </text>
                <text x="46" y="77" fill="#0284c7">
                  9
                </text>
                <text x="77" y="77" className="fill-slate-500 dark:fill-slate-400">
                  2
                </text>
              </g>
            </g>
          </svg>
        </div>
      )}

      {/* ── 11. AIM TRAINER ─────────────────────────────────────── */}
      {id === 'aimtrainer' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg
            viewBox="0 0 192 112"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="Aim Trainer"
          >
            <g transform="translate(96, 56)">
              <circle cx="0" cy="0" r="42" stroke="#f43f5e" strokeWidth="1.2" strokeDasharray="4 4" opacity="0.6">
                <animateTransform attributeName="transform" type="rotate" values="0;360" dur="8s" repeatCount="indefinite" />
              </circle>
              <circle cx="0" cy="0" r="28" stroke="#f43f5e" strokeWidth="1.5" opacity="0.8" />
              <circle cx="0" cy="0" r="10" fill="#e11d48" stroke="#fecdd3" strokeWidth="1.5">
                <animate attributeName="r" values="8;11;8" dur="0.9s" repeatCount="indefinite" />
              </circle>
              <circle cx="0" cy="0" r="2" fill="#ffffff" />
              {/* Lasers */}
              <line x1="-50" y1="0" x2="-14" y2="0" stroke="#f43f5e" strokeWidth="1.5" />
              <line x1="14" y1="0" x2="50" y2="0" stroke="#f43f5e" strokeWidth="1.5" />
              <line x1="0" y1="-50" x2="0" y2="-14" stroke="#f43f5e" strokeWidth="1.5" />
              <line x1="0" y1="14" x2="0" y2="50" stroke="#f43f5e" strokeWidth="1.5" />
            </g>
            {/* Accuracy Badge */}
            <rect
              x="18"
              y="82"
              width="54"
              height="16"
              rx="4"
              className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700"
              strokeWidth="1"
            />
            <text
              x="45"
              y="93"
              className="fill-emerald-700 dark:fill-emerald-400"
              fontFamily="monospace"
              fontWeight="900"
              fontSize="8"
              textAnchor="middle"
            >
              99.8% ACC
            </text>
            {/* +100 CRIT */}
            <rect x="120" y="16" width="54" height="16" rx="4" fill="#e11d48" stroke="#fecdd3" strokeWidth="1" />
            <text x="147" y="27" fill="#ffffff" fontFamily="monospace" fontWeight="900" fontSize="8" textAnchor="middle">
              +100 CRIT
            </text>
          </svg>
        </div>
      )}

      {/* ── 12. WORD CHAIN ──────────────────────────────────────── */}
      {id === 'wordchain' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg
            viewBox="0 0 192 112"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="Word Chain"
          >
            {/* Connecting Laser Arc */}
            <path
              d="M40 56 C70 56 80 34 100 34 C120 34 130 78 160 78"
              stroke="#0d9488"
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
              opacity="0.65"
            />
            <path d="M40 56 C70 56 80 34 100 34 C120 34 130 78 160 78" stroke="#ffffff" strokeWidth="1" strokeDasharray="4 4" fill="none" />

            {/* Word 1: W - O - R - D */}
            <g transform="translate(16, 42)">
              <rect x="0" y="0" width="58" height="26" rx="6" className="fill-white dark:fill-slate-900 stroke-teal-500" strokeWidth="1.5" />
              <text x="12" y="16" className="fill-slate-800 dark:fill-teal-100" fontFamily="monospace" fontWeight="900" fontSize="10">
                W
              </text>
              <text x="24" y="16" className="fill-slate-800 dark:fill-teal-100" fontFamily="monospace" fontWeight="900" fontSize="10">
                O
              </text>
              <text x="36" y="16" className="fill-slate-800 dark:fill-teal-100" fontFamily="monospace" fontWeight="900" fontSize="10">
                R
              </text>
              <circle cx="50" cy="13" r="6" fill="#f59e0b" />
              <text x="50" y="16.5" fill="#451a03" fontFamily="monospace" fontWeight="900" fontSize="10" textAnchor="middle">
                D
              </text>
            </g>

            {/* Word 2: D - U - E - L */}
            <g transform="translate(86, 20)">
              <rect x="0" y="0" width="58" height="26" rx="6" className="fill-white dark:fill-slate-900 stroke-amber-500" strokeWidth="1.5" />
              <circle cx="10" cy="13" r="6" fill="#f59e0b" />
              <text x="10" y="16.5" fill="#451a03" fontFamily="monospace" fontWeight="900" fontSize="10" textAnchor="middle">
                D
              </text>
              <text x="24" y="16" className="fill-slate-800 dark:fill-amber-100" fontFamily="monospace" fontWeight="900" fontSize="10">
                U
              </text>
              <text x="36" y="16" className="fill-slate-800 dark:fill-amber-100" fontFamily="monospace" fontWeight="900" fontSize="10">
                E
              </text>
              <circle cx="50" cy="13" r="6" fill="#0d9488" />
              <text x="50" y="16.5" fill="#ffffff" fontFamily="monospace" fontWeight="900" fontSize="10" textAnchor="middle">
                L
              </text>
            </g>

            {/* Word 3: L - I - N - K */}
            <g transform="translate(118, 64)">
              <rect x="0" y="0" width="58" height="26" rx="6" className="fill-white dark:fill-slate-900 stroke-teal-500" strokeWidth="1.5" />
              <circle cx="10" cy="13" r="6" fill="#0d9488" />
              <text x="10" y="16.5" fill="#ffffff" fontFamily="monospace" fontWeight="900" fontSize="10" textAnchor="middle">
                L
              </text>
              <text x="24" y="16" className="fill-slate-800 dark:fill-teal-100" fontFamily="monospace" fontWeight="900" fontSize="10">
                I
              </text>
              <text x="36" y="16" className="fill-slate-800 dark:fill-teal-100" fontFamily="monospace" fontWeight="900" fontSize="10">
                N
              </text>
              <text x="48" y="16" className="fill-slate-800 dark:fill-teal-100" fontFamily="monospace" fontWeight="900" fontSize="10">
                K
              </text>
            </g>
          </svg>
        </div>
      )}

      {/* ── 13. Pikachu ───────────────────────────────────── */}
      {id === 'pikachu' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg viewBox="0 0 192 112" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Pikachu">
            <defs>
              <filter id="pika-glow">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Background Grid Accent */}
            <rect
              x="36"
              y="16"
              width="120"
              height="80"
              rx="12"
              fill="none"
              stroke="#e2e8f0"
              className="dark:stroke-slate-800"
              strokeWidth="1"
              strokeDasharray="3 3"
            />

            {/* Inactive Tiles */}
            <rect
              x="46"
              y="28"
              width="24"
              height="24"
              rx="6"
              className="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-800"
              strokeWidth="1"
            />
            <text x="58" y="44" fontSize="12" textAnchor="middle">
              🔥
            </text>

            <rect
              x="122"
              y="60"
              width="24"
              height="24"
              rx="6"
              className="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-800"
              strokeWidth="1"
            />
            <text x="134" y="76" fontSize="12" textAnchor="middle">
              💧
            </text>

            {/* Connecting Neon Electric Lightning Beam (L-shape/Z-shape path) */}
            <path
              d="M 70 72 L 96 72 L 96 40 L 122 40"
              stroke="#38bdf8"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              opacity="0.4"
              filter="url(#pika-glow)"
            />
            <path
              d="M 70 72 L 96 72 L 96 40 L 122 40"
              stroke="#38bdf8"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <path d="M 70 72 L 96 72 L 96 40 L 122 40" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none" />

            {/* Sparks */}
            <circle cx="96" cy="72" r="3" fill="#fef08a" filter="url(#pika-glow)" />
            <circle cx="96" cy="40" r="3" fill="#38bdf8" filter="url(#pika-glow)" />

            {/* Matched Pikachu Tile 1 */}
            <g transform="translate(46, 60)">
              <rect
                x="0"
                y="0"
                width="24"
                height="24"
                rx="6"
                className="fill-amber-50 dark:fill-slate-900 stroke-amber-400"
                strokeWidth="2"
                filter="url(#pika-glow)"
              />
              <text x="12" y="16.5" fontSize="13" textAnchor="middle">
                ⚡
              </text>
            </g>

            {/* Matched Pikachu Tile 2 */}
            <g transform="translate(122, 28)">
              <rect
                x="0"
                y="0"
                width="24"
                height="24"
                rx="6"
                className="fill-amber-50 dark:fill-slate-900 stroke-amber-400"
                strokeWidth="2"
                filter="url(#pika-glow)"
              />
              <text x="12" y="16.5" fontSize="13" textAnchor="middle">
                ⚡
              </text>
            </g>
          </svg>
        </div>
      )}

      {/* ── 14. 8 BALL POOL (BILLIARDS) ─────────────────────────── */}
      {id === 'billiards' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg
            viewBox="0 0 192 112"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="8 Ball Pool"
          >
            <defs>
              <radialGradient id="ball-gloss" cx="35%" cy="30%" r="65%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.75" />
                <stop offset="40%" stopColor="#ffffff" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.45" />
              </radialGradient>
              <linearGradient id="stick-gradient" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fed7aa" />
                <stop offset="40%" stopColor="#d97706" />
                <stop offset="100%" stopColor="#78350f" />
              </linearGradient>
            </defs>

            {/* Table Frame & Rails */}
            <rect x="8" y="10" width="176" height="92" rx="10" fill="#451a03" stroke="#78350f" strokeWidth="2.5" />
            <rect x="18" y="20" width="156" height="72" rx="4" fill="#047857" />

            {/* Pockets */}
            <circle cx="21" cy="23" r="5" fill="#0f172a" />
            <circle cx="96" cy="19" r="4" fill="#0f172a" />
            <circle cx="171" cy="23" r="5" fill="#0f172a" />
            <circle cx="21" cy="89" r="5" fill="#0f172a" />
            <circle cx="96" cy="93" r="4" fill="#0f172a" />
            <circle cx="171" cy="89" r="5" fill="#0f172a" />

            {/* Aiming guideline */}
            <line x1="58" y1="56" x2="105" y2="52" stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 2" opacity="0.85" />

            {/* Solid Ball (Yellow 1) */}
            <g transform="translate(136, 44)">
              <ellipse cx="1" cy="6" rx="6" ry="2.5" fill="#000000" opacity="0.3" />
              <circle cx="0" cy="0" r="7" fill="#eab308" />
              <circle cx="0" cy="0" r="7" fill="url(#ball-gloss)" />
              <circle cx="0" cy="0" r="2.8" fill="#ffffff" />
              <text x="0" y="2" fontSize="5" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle" fill="#000000">
                1
              </text>
            </g>

            {/* Stripe Ball (Red 11) */}
            <g transform="translate(142, 62)">
              <ellipse cx="1" cy="6" rx="6" ry="2.5" fill="#000000" opacity="0.3" />
              <circle cx="0" cy="0" r="7" fill="#ffffff" />
              <rect x="-7" y="-3.2" width="14" height="6.4" fill="#ef4444" />
              <circle cx="0" cy="0" r="7" fill="url(#ball-gloss)" />
              <circle cx="0" cy="0" r="2.8" fill="#ffffff" />
              <text x="0" y="2" fontSize="4.5" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle" fill="#000000">
                11
              </text>
            </g>

            {/* Solid Ball (Blue 2) */}
            <g transform="translate(122, 66)">
              <ellipse cx="1" cy="6" rx="6" ry="2.5" fill="#000000" opacity="0.3" />
              <circle cx="0" cy="0" r="7" fill="#2563eb" />
              <circle cx="0" cy="0" r="7" fill="url(#ball-gloss)" />
              <circle cx="0" cy="0" r="2.8" fill="#ffffff" />
              <text x="0" y="2" fontSize="5" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle" fill="#ffffff">
                2
              </text>
            </g>

            {/* 8-Ball Center Target with subtle pulse */}
            <g transform="translate(112, 51)">
              <ellipse cx="1" cy="7" rx="7.5" ry="3" fill="#000000" opacity="0.4" />
              <circle cx="0" cy="0" r="8" fill="#111827" />
              <circle cx="0" cy="0" r="8" fill="url(#ball-gloss)" />
              <circle cx="0" cy="0" r="3.2" fill="#ffffff" />
              <text x="0" y="2.2" fontSize="6" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" fill="#000000">
                8
              </text>
            </g>

            {/* Cue Ball */}
            <g transform="translate(56, 56)">
              <ellipse cx="1" cy="6.5" rx="7" ry="2.5" fill="#000000" opacity="0.35" />
              <circle cx="0" cy="0" r="7.5" fill="#f8fafc" />
              <circle cx="0" cy="0" r="7.5" fill="url(#ball-gloss)" />
              <circle cx="-1.5" cy="-1.5" r="1" fill="#ef4444" />
            </g>

            {/* Cue Stick with Pullback Animation */}
            <g>
              <animateTransform attributeName="transform" type="translate" values="-8 1; 2 -0.2; -8 1" dur="2.2s" repeatCount="indefinite" />
              <g transform="translate(46, 57) rotate(5)">
                {/* Chalk tip */}
                <rect x="-2" y="-1.5" width="2" height="3" fill="#38bdf8" />
                {/* Ferrule */}
                <rect x="-5" y="-1.6" width="3" height="3.2" fill="#ffffff" />
                {/* Cue shaft */}
                <polygon points="-5,-1.6 -5,1.6 -65,3 -65,-3" fill="url(#stick-gradient)" stroke="#451a03" strokeWidth="0.4" />
              </g>
            </g>
          </svg>
        </div>
      )}

      {/* ── 15. LINE 98 (COLOR LINES) ─────────────────────────────── */}
      {id === 'line98' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg viewBox="0 0 192 112" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Line 98">
            <defs>
              <radialGradient id="l98-ball-gloss" cx="35%" cy="28%" r="65%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
                <stop offset="35%" stopColor="#ffffff" stopOpacity="0.15" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.4" />
              </radialGradient>
            </defs>

            {/* Board border & inner plate */}
            <rect
              x="28"
              y="12"
              width="136"
              height="90"
              rx="6"
              className="fill-white/80 dark:fill-slate-900/80 stroke-indigo-200 dark:stroke-indigo-800/50"
              strokeWidth="1.2"
            />

            {/* Subtle grid lines */}
            <g className="stroke-indigo-300/40 dark:stroke-slate-700/40" strokeWidth="0.6">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
                <line key={`h${i}`} x1="28" y1={12 + i * 10} x2="164" y2={12 + i * 10} />
              ))}
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((i) => (
                <line key={`v${i}`} x1={28 + i * 9.7} y1="12" x2={28 + i * 9.7} y2="102" />
              ))}
            </g>

            {/* Static balls on grid */}
            {/* Red ball */}
            <g transform="translate(52, 32)">
              <circle cx="0" cy="0" r="6" fill="#ef4444" />
              <circle cx="0" cy="0" r="6" fill="url(#l98-ball-gloss)" />
            </g>
            {/* Blue ball */}
            <g transform="translate(72, 52)">
              <circle cx="0" cy="0" r="6" fill="#3b82f6" />
              <circle cx="0" cy="0" r="6" fill="url(#l98-ball-gloss)" />
            </g>
            {/* Green ball */}
            <g transform="translate(112, 32)">
              <circle cx="0" cy="0" r="6" fill="#22c55e" />
              <circle cx="0" cy="0" r="6" fill="url(#l98-ball-gloss)" />
            </g>
            {/* Yellow ball */}
            <g transform="translate(92, 72)">
              <circle cx="0" cy="0" r="6" fill="#eab308" />
              <circle cx="0" cy="0" r="6" fill="url(#l98-ball-gloss)" />
            </g>
            {/* Orange ball */}
            <g transform="translate(132, 72)">
              <circle cx="0" cy="0" r="6" fill="#f97316" />
              <circle cx="0" cy="0" r="6" fill="url(#l98-ball-gloss)" />
            </g>

            {/* Animated row of 5 purple balls forming a line */}
            <g transform="translate(52, 82)">
              <circle cx="0" cy="0" r="5.5" fill="#a855f7" />
              <circle cx="0" cy="0" r="5.5" fill="url(#l98-ball-gloss)" />
            </g>
            <g transform="translate(72, 82)">
              <circle cx="0" cy="0" r="5.5" fill="#a855f7" />
              <circle cx="0" cy="0" r="5.5" fill="url(#l98-ball-gloss)" />
            </g>
            <g transform="translate(92, 82)">
              <circle cx="0" cy="0" r="5.5" fill="#a855f7" />
              <circle cx="0" cy="0" r="5.5" fill="url(#l98-ball-gloss)" />
            </g>
            <g transform="translate(112, 82)">
              <circle cx="0" cy="0" r="5.5" fill="#a855f7" />
              <circle cx="0" cy="0" r="5.5" fill="url(#l98-ball-gloss)" />
            </g>

            {/* 5th purple ball slides in to complete the line */}
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="132 52; 132 52; 132 82; 132 82"
                keyTimes="0; 0.3; 0.5; 1"
                dur="3s"
                repeatCount="indefinite"
              />
              <circle cx="0" cy="0" r="5.5" fill="#a855f7" />
              <circle cx="0" cy="0" r="5.5" fill="url(#l98-ball-gloss)" />
            </g>

            {/* Match flash line */}
            <line x1="46" y1="82" x2="138" y2="82" className="stroke-violet-500 dark:stroke-violet-300" strokeWidth="2" opacity="0">
              <animate attributeName="opacity" values="0;0;0.85;0" keyTimes="0;0.5;0.6;1" dur="3s" repeatCount="indefinite" />
            </line>

            {/* Sparkle effects on match */}
            <g opacity="0">
              <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.55;0.65;0.85" dur="3s" repeatCount="indefinite" />
              <circle cx="62" cy="78" r="1.5" className="fill-violet-400 dark:fill-purple-200" />
              <circle cx="82" cy="86" r="1" className="fill-violet-400 dark:fill-purple-200" />
              <circle cx="102" cy="77" r="1.5" className="fill-violet-400 dark:fill-purple-200" />
              <circle cx="122" cy="87" r="1" className="fill-violet-400 dark:fill-purple-200" />
              <circle cx="132" cy="77" r="1.5" className="fill-violet-400 dark:fill-purple-200" />
            </g>

            {/* Cyan ball top-left */}
            <g transform="translate(142, 42)">
              <circle cx="0" cy="0" r="6" fill="#06b6d4" />
              <circle cx="0" cy="0" r="6" fill="url(#l98-ball-gloss)" />
            </g>

            {/* Selection ring on moving ball */}
            <circle cx="132" cy="52" r="8" fill="none" className="stroke-violet-500 dark:stroke-violet-300" strokeWidth="1.2" opacity="0">
              <animate attributeName="opacity" values="0.7;0.7;0;0" keyTimes="0;0.25;0.35;1" dur="3s" repeatCount="indefinite" />
              <animate attributeName="r" values="8;9;9;9" keyTimes="0;0.15;0.35;1" dur="3s" repeatCount="indefinite" />
            </circle>
          </svg>
        </div>
      )}

      {/* ── 16. NEON SNAKE ─────────────────────────────────────────── */}
      {id === 'neonsnake' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg
            viewBox="0 0 192 112"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="Neon Snake"
          >
            {/* Cyber Tech Outer Frame */}
            <rect x="8" y="6" width="176" height="100" rx="6" fill="#0b1120" stroke="#1e293b" strokeWidth="1" />

            {/* Cyberpunk Grid Lines */}
            <g stroke="#1e293b" strokeWidth="0.8" opacity="0.6">
              {[20, 34, 48, 62, 76, 90, 104, 118, 132, 146, 160, 174].map((x) => (
                <line key={`x${x}`} x1={x} y1="6" x2={x} y2="106" />
              ))}
              {[18, 32, 46, 60, 74, 88, 102].map((y) => (
                <line key={`y${y}`} x1="8" y1={y} x2="184" y2={y} />
              ))}
            </g>

            {/* Glowing Food (Magenta Energy Cell) */}
            <g transform="translate(146, 32)">
              <rect x="-8" y="-8" width="16" height="16" rx="3" fill="#ec4899" opacity="0.35">
                <animate attributeName="opacity" values="0.25;0.6;0.25" dur="1.4s" repeatCount="indefinite" />
              </rect>
              <rect x="-6" y="-6" width="12" height="12" rx="2" fill="#f43f5e" />
              <rect x="-2.5" y="-2.5" width="5" height="5" rx="1" fill="#ffffff" />
            </g>

            {/* Neon Snake Body Segments */}
            {/* Tail 4 */}
            <g transform="translate(34, 74)">
              <rect x="-6" y="-6" width="12" height="12" rx="2.5" fill="#a855f7" opacity="0.25" />
              <rect x="-4.5" y="-4.5" width="9" height="9" rx="2" fill="#9333ea" />
              <rect x="-2" y="-2" width="4" height="4" rx="1" fill="#c084fc" />
            </g>

            {/* Body 3 */}
            <g transform="translate(48, 74)">
              <rect x="-6" y="-6" width="12" height="12" rx="2.5" fill="#818cf8" opacity="0.28" />
              <rect x="-4.5" y="-4.5" width="9" height="9" rx="2" fill="#6366f1" />
              <rect x="-2" y="-2" width="4" height="4" rx="1" fill="#a855f7" />
            </g>

            {/* Body 2 */}
            <g transform="translate(62, 74)">
              <rect x="-6" y="-6" width="12" height="12" rx="2.5" fill="#a855f7" opacity="0.28" />
              <rect x="-4.5" y="-4.5" width="9" height="9" rx="2" fill="#8b5cf6" />
              <rect x="-2" y="-2" width="4" height="4" rx="1" fill="#c084fc" />
            </g>

            {/* Body 1 (Turn) */}
            <g transform="translate(76, 74)">
              <rect x="-6" y="-6" width="12" height="12" rx="2.5" fill="#818cf8" opacity="0.28" />
              <rect x="-4.5" y="-4.5" width="9" height="9" rx="2" fill="#6366f1" />
              <rect x="-2" y="-2" width="4" height="4" rx="1" fill="#a5b4fc" />
            </g>

            {/* Body Up 1 */}
            <g transform="translate(76, 60)">
              <rect x="-6" y="-6" width="12" height="12" rx="2.5" fill="#38bdf8" opacity="0.3" />
              <rect x="-4.5" y="-4.5" width="9" height="9" rx="2" fill="#0284c7" />
              <rect x="-2" y="-2" width="4" height="4" rx="1" fill="#38bdf8" />
            </g>

            {/* Body Up 2 */}
            <g transform="translate(76, 46)">
              <rect x="-6" y="-6" width="12" height="12" rx="2.5" fill="#06b6d4" opacity="0.32" />
              <rect x="-4.5" y="-4.5" width="9" height="9" rx="2" fill="#0891b2" />
              <rect x="-2" y="-2" width="4" height="4" rx="1" fill="#22d3ee" />
            </g>

            {/* Body Right Turn */}
            <g transform="translate(90, 46)">
              <rect x="-6" y="-6" width="12" height="12" rx="2.5" fill="#06b6d4" opacity="0.35" />
              <rect x="-4.5" y="-4.5" width="9" height="9" rx="2" fill="#06b6d4" />
              <rect x="-2" y="-2" width="4" height="4" rx="1" fill="#67e8f9" />
            </g>

            {/* Body Right 2 */}
            <g transform="translate(104, 46)">
              <rect x="-6" y="-6" width="12" height="12" rx="2.5" fill="#06b6d4" opacity="0.35" />
              <rect x="-4.5" y="-4.5" width="9" height="9" rx="2" fill="#06b6d4" />
              <rect x="-2" y="-2" width="4" height="4" rx="1" fill="#67e8f9" />
            </g>

            {/* Snake Head (Facing Right towards Energy Cell) */}
            <g transform="translate(118, 46)">
              <rect x="-7.5" y="-7.5" width="15" height="15" rx="3.5" fill="#06b6d4" opacity="0.45">
                <animate attributeName="opacity" values="0.35;0.6;0.35" dur="1.2s" repeatCount="indefinite" />
              </rect>
              <rect x="-5.5" y="-5.5" width="11" height="11" rx="2.5" fill="#22d3ee" />
              <rect x="-2.5" y="-2.5" width="5" height="5" rx="1" fill="#e0f2fe" />
              {/* Sensor Eyes */}
              <circle cx="3.5" cy="-2.5" r="1" fill="#0891b2" />
              <circle cx="3.5" cy="2.5" r="1" fill="#0891b2" />
              <circle cx="3.8" cy="-2.5" r="0.4" fill="#ffffff" />
              <circle cx="3.8" cy="2.5" r="0.4" fill="#ffffff" />
            </g>

            {/* Corner Cyber Brackets */}
            <path d="M 12 16 L 12 10 L 18 10" fill="none" stroke="#22d3ee" strokeWidth="1.2" opacity="0.6" />
            <path d="M 180 16 L 180 10 L 174 10" fill="none" stroke="#22d3ee" strokeWidth="1.2" opacity="0.6" />
            <path d="M 12 96 L 12 102 L 18 102" fill="none" stroke="#22d3ee" strokeWidth="1.2" opacity="0.6" />
            <path d="M 180 96 L 180 102 L 174 102" fill="none" stroke="#22d3ee" strokeWidth="1.2" opacity="0.6" />
          </svg>
        </div>
      )}

      {/* ── 17. RETRO BLOCK DROP ───────────────────────────────────── */}
      {id === 'blockdrop' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg
            viewBox="0 0 192 112"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="Retro Block Drop"
          >
            <defs>
              <pattern id="bd-card-grid" width="14" height="14" patternUnits="userSpaceOnUse">
                <path d="M 14 0 L 0 0 0 14" fill="none" className="stroke-slate-300/60 dark:stroke-slate-800/70" strokeWidth="0.75" />
              </pattern>
            </defs>

            {/* Inner Plate Board */}
            <rect
              x="26"
              y="8"
              width="140"
              height="96"
              rx="6"
              className="fill-white/80 dark:fill-slate-950/75 stroke-purple-300/50 dark:stroke-purple-900/40"
              strokeWidth="1"
            />
            <rect x="26" y="8" width="140" height="96" rx="6" fill="url(#bd-card-grid)" />

            {/* Falling T-Piece (Amethyst Purple) */}
            <g transform="translate(86, 26)">
              {/* Pulse animation */}
              <rect x="-6" y="-19" width="12" height="12" rx="2" className="fill-purple-500 stroke-purple-300" strokeWidth="1">
                <animate attributeName="opacity" values="0.85;1;0.85" dur="2s" repeatCount="indefinite" />
              </rect>
              <rect x="-19" y="-6" width="12" height="12" rx="2" className="fill-purple-500 stroke-purple-300" strokeWidth="1" />
              <rect x="-6" y="-6" width="12" height="12" rx="2" className="fill-purple-500 stroke-purple-300" strokeWidth="1" />
              <rect x="7" y="-6" width="12" height="12" rx="2" className="fill-purple-500 stroke-purple-300" strokeWidth="1" />
            </g>

            {/* Ghost outline below */}
            <g transform="translate(86, 68)" opacity="0.4">
              <rect x="-6" y="-19" width="12" height="12" rx="2" fill="none" stroke="#c084fc" strokeWidth="1" strokeDasharray="2,2" />
              <rect x="-19" y="-6" width="12" height="12" rx="2" fill="none" stroke="#c084fc" strokeWidth="1" strokeDasharray="2,2" />
              <rect x="-6" y="-6" width="12" height="12" rx="2" fill="none" stroke="#c084fc" strokeWidth="1" strokeDasharray="2,2" />
              <rect x="7" y="-6" width="12" height="12" rx="2" fill="none" stroke="#c084fc" strokeWidth="1" strokeDasharray="2,2" />
            </g>

            {/* Bottom Stack Blocks */}
            {/* Solar Gold Cube (2x2) */}
            <rect x="36" y="68" width="12" height="12" rx="2" className="fill-amber-500 stroke-amber-200" strokeWidth="1" />
            <rect x="49" y="68" width="12" height="12" rx="2" className="fill-amber-500 stroke-amber-200" strokeWidth="1" />
            <rect x="36" y="81" width="12" height="12" rx="2" className="fill-amber-500 stroke-amber-200" strokeWidth="1" />
            <rect x="49" y="81" width="12" height="12" rx="2" className="fill-amber-500 stroke-amber-200" strokeWidth="1" />

            {/* Emerald Serpent */}
            <rect x="62" y="81" width="12" height="12" rx="2" className="fill-emerald-500 stroke-emerald-200" strokeWidth="1" />
            <rect x="75" y="81" width="12" height="12" rx="2" className="fill-emerald-500 stroke-emerald-200" strokeWidth="1" />

            {/* Cyan Long Beam */}
            <rect x="114" y="81" width="12" height="12" rx="2" className="fill-cyan-500 stroke-cyan-200" strokeWidth="1" />
            <rect x="127" y="81" width="12" height="12" rx="2" className="fill-cyan-500 stroke-cyan-200" strokeWidth="1" />
            <rect x="140" y="81" width="12" height="12" rx="2" className="fill-cyan-500 stroke-cyan-200" strokeWidth="1" />

            {/* Tangerine Angle */}
            <rect x="140" y="68" width="12" height="12" rx="2" className="fill-orange-500 stroke-orange-200" strokeWidth="1" />
            <rect x="140" y="55" width="12" height="12" rx="2" className="fill-orange-500 stroke-orange-200" strokeWidth="1" />
          </svg>
        </div>
      )}

      {/* ── Dino Egg Pop (Classic Bubble Shooter) ── */}
      {id === 'eggpop' && (
        <div className="relative flex h-full w-full items-center justify-center p-3 select-none">
          <svg viewBox="0 0 192 112" className="w-full h-full max-h-28 drop-shadow-md" fill="none">
            <defs>
              <radialGradient id="ep-shell" cx="35%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="50%" stopColor="#f7f5ee" />
                <stop offset="85%" stopColor="#e2dfd6" />
                <stop offset="100%" stopColor="#a8a29e" />
              </radialGradient>
              <radialGradient id="ep-shade" cx="35%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
                <stop offset="40%" stopColor="#ffffff" stopOpacity="0.05" />
                <stop offset="65%" stopColor="#000000" stopOpacity="0" />
                <stop offset="85%" stopColor="#000000" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.65" />
              </radialGradient>
              <clipPath id="ep-clip">
                <circle cx="0" cy="0" r="8" />
              </clipPath>
              <g id="ep-egg-red">
                <g clipPath="url(#ep-clip)">
                  <circle cx="0" cy="0" r="8" fill="url(#ep-shell)" />
                  <circle cx="0" cy="0" r="2.5" fill="#ef4444" stroke="#991b1b" strokeWidth="0.3" />
                  <circle cx="3.8" cy="-0.8" r="2.0" fill="#ef4444" stroke="#991b1b" strokeWidth="0.3" />
                  <circle cx="1.9" cy="3.4" r="2.0" fill="#ef4444" stroke="#991b1b" strokeWidth="0.3" />
                  <circle cx="-1.9" cy="3.4" r="2.0" fill="#ef4444" stroke="#991b1b" strokeWidth="0.3" />
                  <circle cx="-3.8" cy="-0.8" r="2.0" fill="#ef4444" stroke="#991b1b" strokeWidth="0.3" />
                  <circle cx="-1.9" cy="-3.5" r="2.0" fill="#ef4444" stroke="#991b1b" strokeWidth="0.3" />
                  <circle cx="1.9" cy="-3.5" r="2.0" fill="#ef4444" stroke="#991b1b" strokeWidth="0.3" />
                  <circle cx="6.5" cy="2.5" r="2.0" fill="#ef4444" />
                  <circle cx="4.8" cy="6.2" r="2.0" fill="#ef4444" />
                  <circle cx="0" cy="7.2" r="2.0" fill="#ef4444" />
                  <circle cx="-4.8" cy="6.2" r="2.0" fill="#ef4444" />
                  <circle cx="-6.5" cy="2.5" r="2.0" fill="#ef4444" />
                  <circle cx="-6.5" cy="-3.5" r="2.0" fill="#ef4444" />
                  <circle cx="0" cy="-7.2" r="2.0" fill="#ef4444" />
                  <circle cx="6.5" cy="-3.5" r="2.0" fill="#ef4444" />
                  <circle cx="0" cy="0" r="8" fill="url(#ep-shade)" />
                  <ellipse cx="-2.6" cy="-2.6" rx="2.1" ry="1.2" transform="rotate(-45 -2.6 -2.6)" fill="white" opacity="0.75" />
                </g>
                <circle cx="0" cy="0" r="8" stroke="#1e293b" strokeWidth="0.8" />
              </g>
              <g id="ep-egg-blue">
                <g clipPath="url(#ep-clip)">
                  <circle cx="0" cy="0" r="8" fill="url(#ep-shell)" />
                  <circle cx="0" cy="0" r="2.5" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="0.3" />
                  <circle cx="3.8" cy="-0.8" r="2.0" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="0.3" />
                  <circle cx="1.9" cy="3.4" r="2.0" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="0.3" />
                  <circle cx="-1.9" cy="3.4" r="2.0" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="0.3" />
                  <circle cx="-3.8" cy="-0.8" r="2.0" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="0.3" />
                  <circle cx="-1.9" cy="-3.5" r="2.0" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="0.3" />
                  <circle cx="1.9" cy="-3.5" r="2.0" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="0.3" />
                  <circle cx="6.5" cy="2.5" r="2.0" fill="#3b82f6" />
                  <circle cx="4.8" cy="6.2" r="2.0" fill="#3b82f6" />
                  <circle cx="0" cy="7.2" r="2.0" fill="#3b82f6" />
                  <circle cx="-4.8" cy="6.2" r="2.0" fill="#3b82f6" />
                  <circle cx="-6.5" cy="2.5" r="2.0" fill="#3b82f6" />
                  <circle cx="-6.5" cy="-3.5" r="2.0" fill="#3b82f6" />
                  <circle cx="0" cy="-7.2" r="2.0" fill="#3b82f6" />
                  <circle cx="6.5" cy="-3.5" r="2.0" fill="#3b82f6" />
                  <circle cx="0" cy="0" r="8" fill="url(#ep-shade)" />
                  <ellipse cx="-2.6" cy="-2.6" rx="2.1" ry="1.2" transform="rotate(-45 -2.6 -2.6)" fill="white" opacity="0.75" />
                </g>
                <circle cx="0" cy="0" r="8" stroke="#1e293b" strokeWidth="0.8" />
              </g>
              <g id="ep-egg-green">
                <g clipPath="url(#ep-clip)">
                  <circle cx="0" cy="0" r="8" fill="url(#ep-shell)" />
                  <circle cx="0" cy="0" r="2.5" fill="#22c55e" stroke="#15803d" strokeWidth="0.3" />
                  <circle cx="3.8" cy="-0.8" r="2.0" fill="#22c55e" stroke="#15803d" strokeWidth="0.3" />
                  <circle cx="1.9" cy="3.4" r="2.0" fill="#22c55e" stroke="#15803d" strokeWidth="0.3" />
                  <circle cx="-1.9" cy="3.4" r="2.0" fill="#22c55e" stroke="#15803d" strokeWidth="0.3" />
                  <circle cx="-3.8" cy="-0.8" r="2.0" fill="#22c55e" stroke="#15803d" strokeWidth="0.3" />
                  <circle cx="-1.9" cy="-3.5" r="2.0" fill="#22c55e" stroke="#15803d" strokeWidth="0.3" />
                  <circle cx="1.9" cy="-3.5" r="2.0" fill="#22c55e" stroke="#15803d" strokeWidth="0.3" />
                  <circle cx="6.5" cy="2.5" r="2.0" fill="#22c55e" />
                  <circle cx="4.8" cy="6.2" r="2.0" fill="#22c55e" />
                  <circle cx="0" cy="7.2" r="2.0" fill="#22c55e" />
                  <circle cx="-4.8" cy="6.2" r="2.0" fill="#22c55e" />
                  <circle cx="-6.5" cy="2.5" r="2.0" fill="#22c55e" />
                  <circle cx="-6.5" cy="-3.5" r="2.0" fill="#22c55e" />
                  <circle cx="0" cy="-7.2" r="2.0" fill="#22c55e" />
                  <circle cx="6.5" cy="-3.5" r="2.0" fill="#22c55e" />
                  <circle cx="0" cy="0" r="8" fill="url(#ep-shade)" />
                  <ellipse cx="-2.6" cy="-2.6" rx="2.1" ry="1.2" transform="rotate(-45 -2.6 -2.6)" fill="white" opacity="0.75" />
                </g>
                <circle cx="0" cy="0" r="8" stroke="#1e293b" strokeWidth="0.8" />
              </g>
              <g id="ep-egg-yellow">
                <g clipPath="url(#ep-clip)">
                  <circle cx="0" cy="0" r="8" fill="url(#ep-shell)" />
                  <circle cx="0" cy="0" r="2.5" fill="#facc15" stroke="#a16207" strokeWidth="0.3" />
                  <circle cx="3.8" cy="-0.8" r="2.0" fill="#facc15" stroke="#a16207" strokeWidth="0.3" />
                  <circle cx="1.9" cy="3.4" r="2.0" fill="#facc15" stroke="#a16207" strokeWidth="0.3" />
                  <circle cx="-1.9" cy="3.4" r="2.0" fill="#facc15" stroke="#a16207" strokeWidth="0.3" />
                  <circle cx="-3.8" cy="-0.8" r="2.0" fill="#facc15" stroke="#a16207" strokeWidth="0.3" />
                  <circle cx="-1.9" cy="-3.5" r="2.0" fill="#facc15" stroke="#a16207" strokeWidth="0.3" />
                  <circle cx="1.9" cy="-3.5" r="2.0" fill="#facc15" stroke="#a16207" strokeWidth="0.3" />
                  <circle cx="6.5" cy="2.5" r="2.0" fill="#facc15" />
                  <circle cx="4.8" cy="6.2" r="2.0" fill="#facc15" />
                  <circle cx="0" cy="7.2" r="2.0" fill="#facc15" />
                  <circle cx="-4.8" cy="6.2" r="2.0" fill="#facc15" />
                  <circle cx="-6.5" cy="2.5" r="2.0" fill="#facc15" />
                  <circle cx="-6.5" cy="-3.5" r="2.0" fill="#facc15" />
                  <circle cx="0" cy="-7.2" r="2.0" fill="#facc15" />
                  <circle cx="6.5" cy="-3.5" r="2.0" fill="#facc15" />
                  <circle cx="0" cy="0" r="8" fill="url(#ep-shade)" />
                  <ellipse cx="-2.6" cy="-2.6" rx="2.1" ry="1.2" transform="rotate(-45 -2.6 -2.6)" fill="white" opacity="0.75" />
                </g>
                <circle cx="0" cy="0" r="8" stroke="#1e293b" strokeWidth="0.8" />
              </g>
              <g id="ep-egg-purple">
                <g clipPath="url(#ep-clip)">
                  <circle cx="0" cy="0" r="8" fill="url(#ep-shell)" />
                  <circle cx="0" cy="0" r="2.5" fill="#a855f7" stroke="#6b21a8" strokeWidth="0.3" />
                  <circle cx="3.8" cy="-0.8" r="2.0" fill="#a855f7" stroke="#6b21a8" strokeWidth="0.3" />
                  <circle cx="1.9" cy="3.4" r="2.0" fill="#a855f7" stroke="#6b21a8" strokeWidth="0.3" />
                  <circle cx="-1.9" cy="3.4" r="2.0" fill="#a855f7" stroke="#6b21a8" strokeWidth="0.3" />
                  <circle cx="-3.8" cy="-0.8" r="2.0" fill="#a855f7" stroke="#6b21a8" strokeWidth="0.3" />
                  <circle cx="-1.9" cy="-3.5" r="2.0" fill="#a855f7" stroke="#6b21a8" strokeWidth="0.3" />
                  <circle cx="1.9" cy="-3.5" r="2.0" fill="#a855f7" stroke="#6b21a8" strokeWidth="0.3" />
                  <circle cx="6.5" cy="2.5" r="2.0" fill="#a855f7" />
                  <circle cx="4.8" cy="6.2" r="2.0" fill="#a855f7" />
                  <circle cx="0" cy="7.2" r="2.0" fill="#a855f7" />
                  <circle cx="-4.8" cy="6.2" r="2.0" fill="#a855f7" />
                  <circle cx="-6.5" cy="2.5" r="2.0" fill="#a855f7" />
                  <circle cx="-6.5" cy="-3.5" r="2.0" fill="#a855f7" />
                  <circle cx="0" cy="-7.2" r="2.0" fill="#a855f7" />
                  <circle cx="6.5" cy="-3.5" r="2.0" fill="#a855f7" />
                  <circle cx="0" cy="0" r="8" fill="url(#ep-shade)" />
                  <ellipse cx="-2.6" cy="-2.6" rx="2.1" ry="1.2" transform="rotate(-45 -2.6 -2.6)" fill="white" opacity="0.75" />
                </g>
                <circle cx="0" cy="0" r="8" stroke="#1e293b" strokeWidth="0.8" />
              </g>
            </defs>

            {/* Background container */}
            <rect x="22" y="6" width="148" height="100" rx="8" fill="#0f172a" stroke="#0d9488" strokeWidth="1" strokeOpacity="0.4" />

            {/* Row 0 eggs */}
            <g transform="translate(42, 18)"><use href="#ep-egg-red" /></g>
            <g transform="translate(60, 18)"><use href="#ep-egg-blue" /></g>
            <g transform="translate(78, 18)"><use href="#ep-egg-green" /></g>
            <g transform="translate(96, 18)"><use href="#ep-egg-yellow" /></g>
            <g transform="translate(114, 18)"><use href="#ep-egg-purple" /></g>
            <g transform="translate(132, 18)"><use href="#ep-egg-red" /></g>
            <g transform="translate(150, 18)"><use href="#ep-egg-blue" /></g>

            {/* Row 1 eggs (Hex Offset) */}
            <g transform="translate(51, 33)"><use href="#ep-egg-green" /></g>
            <g transform="translate(69, 33)"><use href="#ep-egg-yellow" /></g>
            <g transform="translate(87, 33)"><use href="#ep-egg-yellow" /></g>
            <g transform="translate(105, 33)"><use href="#ep-egg-yellow" /></g>
            <g transform="translate(123, 33)"><use href="#ep-egg-purple" /></g>
            <g transform="translate(141, 33)"><use href="#ep-egg-green" /></g>

            {/* Row 2 eggs */}
            <g transform="translate(42, 48)"><use href="#ep-egg-blue" /></g>
            <g transform="translate(60, 48)"><use href="#ep-egg-red" /></g>
            <g transform="translate(78, 48)"><use href="#ep-egg-yellow" /></g>
            <g transform="translate(114, 48)"><use href="#ep-egg-blue" /></g>
            <g transform="translate(132, 48)"><use href="#ep-egg-red" /></g>

            {/* Flying Egg & Aim Trajectory */}
            <line x1="96" y1="92" x2="78" y2="58" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.8" />
            <g transform="translate(84, 68) scale(0.9)">
              <use href="#ep-egg-yellow" />
            </g>

            {/* Cannon Platform & Barrel */}
            <ellipse cx="96" cy="98" rx="22" ry="7" fill="#1e293b" stroke="#0ea5e9" strokeWidth="1" />
            <g transform="translate(96, 94) rotate(-120)">
              <rect x="-4" y="-5" width="16" height="10" rx="2" fill="#0284c7" stroke="#38bdf8" strokeWidth="1" />
              <polygon points="12,-7 20,0 12,7" fill="#7dd3fc" />
            </g>
            <g transform="translate(96, 94) scale(0.85)"><use href="#ep-egg-yellow" /></g>
          </svg>
        </div>
      )}
      {/* -- 19. NEON NONOGRAM ----------------------------------- */}
      {id === 'nonogram' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg
            viewBox="0 0 192 112"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="Neon Nonogram"
          >
            <defs>
              <filter id="nono-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>
            {/* Board Frame */}
            <rect x="44" y="16" width="104" height="80" rx="8" fill="#0f172a" fillOpacity="0.85" stroke="#334155" strokeWidth="1.5" />
            {/* Row Clues */}
            <g fill="#94a3b8" fontSize="7" fontFamily="monospace" fontWeight="bold">
              <text x="26" y="35">1 1</text>
              <text x="32" y="51">3</text>
              <text x="32" y="67">3</text>
              <text x="32" y="83">1</text>
            </g>
            {/* Col Clues */}
            <g fill="#94a3b8" fontSize="7" fontFamily="monospace" fontWeight="bold">
              <text x="56" y="11">1</text>
              <text x="74" y="11">3</text>
              <text x="92" y="11">3</text>
              <text x="110" y="11">1</text>
            </g>
            {/* Glowing Neon Heart Pixels */}
            <g fill="#38bdf8" filter="url(#nono-glow)">
              <rect x="68" y="24" width="14" height="14" rx="2" />
              <rect x="104" y="24" width="14" height="14" rx="2" />
              <rect x="68" y="40" width="14" height="14" rx="2" />
              <rect x="86" y="40" width="14" height="14" rx="2" />
              <rect x="104" y="40" width="14" height="14" rx="2" />
              <rect x="86" y="56" width="14" height="14" rx="2" />
              <rect x="104" y="56" width="14" height="14" rx="2" />
              <rect x="86" y="72" width="14" height="14" rx="2" />
            </g>
            {/* X Crosses */}
            <g stroke="#64748b" strokeWidth="1.2" strokeLinecap="round">
              <path d="M54 28l6 6M60 28l-6 6" />
              <path d="M90 28l6 6M96 28l-6 6" />
              <path d="M122 28l6 6M128 28l-6 6" />
              <path d="M54 76l6 6M60 76l-6 6" />
              <path d="M122 76l6 6M128 76l-6 6" />
            </g>
          </svg>
        </div>
      )}
      {/* ── 20. NEON BRICK BREAKER ────────────────────────────── */}
      {id === 'brickbreaker' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg
            viewBox="0 0 192 112"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="Neon Brick Breaker"
          >
            <defs>
              <filter id="bb-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Ambient stardust */}
            <g fill="#e0f2fe" opacity="0.35">
              <circle cx="18" cy="22" r="0.8" />
              <circle cx="55" cy="85" r="1.0" />
              <circle cx="110" cy="18" r="0.7" />
              <circle cx="170" cy="65" r="0.9" />
              <circle cx="145" cy="98" r="0.8" />
            </g>

            {/* Subtle faint grid lines */}
            <g stroke="#94a3b8" strokeWidth="0.5" opacity="0.08">
              <line x1="24" y1="0" x2="24" y2="112" />
              <line x1="64" y1="0" x2="64" y2="112" />
              <line x1="104" y1="0" x2="104" y2="112" />
              <line x1="144" y1="0" x2="144" y2="112" />
              <line x1="0" y1="28" x2="192" y2="28" />
              <line x1="0" y1="56" x2="192" y2="56" />
              <line x1="0" y1="84" x2="192" y2="84" />
            </g>

            {/* Row 1: Soft Blush & Lavender Glass Bricks */}
            <g filter="url(#bb-glow)">
              <rect x="26" y="14" width="20" height="8" rx="2" fill="rgba(244,114,182,0.3)" stroke="rgba(249,168,212,0.85)" strokeWidth="0.8" />
              <rect x="50" y="14" width="20" height="8" rx="2" fill="rgba(56,189,248,0.3)" stroke="rgba(125,211,252,0.85)" strokeWidth="0.8" />
              <rect x="74" y="14" width="20" height="8" rx="2" fill="rgba(167,139,250,0.3)" stroke="rgba(196,181,253,0.85)" strokeWidth="0.8" />
              <rect x="98" y="14" width="20" height="8" rx="2" fill="rgba(244,114,182,0.3)" stroke="rgba(249,168,212,0.85)" strokeWidth="0.8" />
              <rect x="122" y="14" width="20" height="8" rx="2" fill="rgba(56,189,248,0.3)" stroke="rgba(125,211,252,0.85)" strokeWidth="0.8" />
              <rect x="146" y="14" width="20" height="8" rx="2" fill="rgba(167,139,250,0.3)" stroke="rgba(196,181,253,0.85)" strokeWidth="0.8" />
            </g>

            {/* Row 2: Soft Mint & Sky Glass Bricks */}
            <g filter="url(#bb-glow)">
              <rect x="26" y="26" width="20" height="8" rx="2" fill="rgba(52,211,153,0.3)" stroke="rgba(110,231,183,0.85)" strokeWidth="0.8" />
              <rect x="50" y="26" width="20" height="8" rx="2" fill="rgba(56,189,248,0.3)" stroke="rgba(125,211,252,0.85)" strokeWidth="0.8" />
              {/* Broken brick replaced with soft particles */}
              <circle cx="84" cy="30" r="1.2" fill="#bae6fd" />
              <circle cx="81" cy="27" r="1.0" fill="#fbcfe8" />
              <circle cx="87" cy="33" r="1.2" fill="#ddd6fe" />
              <rect x="98" y="26" width="20" height="8" rx="2" fill="rgba(56,189,248,0.3)" stroke="rgba(125,211,252,0.85)" strokeWidth="0.8" />
              <rect x="122" y="26" width="20" height="8" rx="2" fill="rgba(52,211,153,0.3)" stroke="rgba(110,231,183,0.85)" strokeWidth="0.8" />
              <rect x="146" y="26" width="20" height="8" rx="2" fill="rgba(251,146,60,0.3)" stroke="rgba(253,186,116,0.85)" strokeWidth="0.8" />
            </g>

            {/* Row 3: Soft Peach & Lavender */}
            <g filter="url(#bb-glow)">
              <rect x="38" y="38" width="20" height="8" rx="2" fill="rgba(251,146,60,0.3)" stroke="rgba(253,186,116,0.85)" strokeWidth="0.8" />
              <rect x="62" y="38" width="20" height="8" rx="2" fill="rgba(167,139,250,0.3)" stroke="rgba(196,181,253,0.85)" strokeWidth="0.8" />
              <rect x="110" y="38" width="20" height="8" rx="2" fill="rgba(167,139,250,0.3)" stroke="rgba(196,181,253,0.85)" strokeWidth="0.8" />
              <rect x="134" y="38" width="20" height="8" rx="2" fill="rgba(251,146,60,0.3)" stroke="rgba(253,186,116,0.85)" strokeWidth="0.8" />
            </g>

            {/* Falling Soft Capsule */}
            <g filter="url(#bb-glow)">
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 0; 0 35; 0 70"
                dur="3s"
                repeatCount="indefinite"
              />
              <rect x="76" y="44" width="16" height="8" rx="4" fill="rgba(15,23,42,0.85)" stroke="#f472b6" strokeWidth="0.8" />
              <text x="84" y="50" fill="#fbcfe8" fontSize="5.5" fontFamily="monospace" fontWeight="bold" textAnchor="middle">✦</text>
            </g>

            {/* Animated Frosted Glass Paddle */}
            <g filter="url(#bb-glow)">
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 0; 12 0; -12 0; 0 0"
                dur="4s"
                repeatCount="indefinite"
              />
              <rect x="66" y="92" width="60" height="7" rx="3.5" fill="#bae6fd" stroke="rgba(186,230,253,0.9)" strokeWidth="0.7" />
              <rect x="94" y="93.5" width="4" height="4" rx="1" fill="rgba(15,23,42,0.3)" />
            </g>

            {/* Animated Luminous Pearl Ball */}
            <g filter="url(#bb-glow)">
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 0; 10 30; 25 58; 15 28; -5 0; 0 0"
                dur="2.5s"
                repeatCount="indefinite"
              />
              <circle cx="82" cy="34" r="3.5" fill="#ffffff" stroke="#38bdf8" strokeWidth="1.2" />
            </g>
          </svg>
        </div>
      )}
      {/* ── 21. CYBER SPACE INVADERS ──────────────────────────── */}
      {id === 'spaceinvaders' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg
            viewBox="0 0 192 112"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="Cyber Space Invaders"
          >
            <defs>
              <filter id="si-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Stars */}
            <g fill="#ffffff" opacity="0.6">
              <circle cx="16" cy="18" r="0.8" />
              <circle cx="48" cy="42" r="1.2" />
              <circle cx="85" cy="14" r="0.8" />
              <circle cx="130" cy="30" r="1" />
              <circle cx="170" cy="20" r="0.8" />
              <circle cx="28" cy="80" r="1" />
              <circle cx="160" cy="88" r="1.2" />
            </g>

            {/* Fleet Oscillation */}
            <g filter="url(#si-glow)">
              <animateTransform
                attributeName="transform"
                type="translate"
                values="-8 0; 8 0; -8 0"
                dur="3s"
                repeatCount="indefinite"
              />

              {/* Row 1: Scouts (Cyan) */}
              <g stroke="#38bdf8" strokeWidth="1.2" fill="#0284c7" fillOpacity="0.3">
                <path d="M50 20 L44 12 L47 13 L50 9 L53 13 L56 12 Z" />
                <path d="M74 20 L68 12 L71 13 L74 9 L77 13 L80 12 Z" />
                <path d="M98 20 L92 12 L95 13 L98 9 L101 13 L104 12 Z" />
                <path d="M122 20 L116 12 L119 13 L122 9 L125 13 L128 12 Z" />
                <path d="M146 20 L140 12 L143 13 L146 9 L149 13 L152 12 Z" />
              </g>

              {/* Row 2: Cruisers (Amber) */}
              <g stroke="#fbbf24" strokeWidth="1.2" fill="#b45309" fillOpacity="0.3">
                <polygon points="45,34 48,28 56,28 59,34 55,40 49,40" />
                <polygon points="69,34 72,28 80,28 83,34 79,40 73,40" />
                <polygon points="93,34 96,28 104,28 107,34 103,40 97,40" />
                <polygon points="117,34 120,28 128,28 131,34 127,40 121,40" />
                <polygon points="141,34 144,28 152,28 155,34 151,40 145,40" />
              </g>

              {/* Row 3: Dreadnoughts (Rose) */}
              <g stroke="#f43f5e" strokeWidth="1.2" fill="#9f1239" fillOpacity="0.3">
                <path d="M44 48 L60 48 L58 58 L52 56 L46 58 Z" />
                <path d="M68 48 L84 48 L82 58 L76 56 L70 58 Z" />
                <path d="M92 48 L108 48 L106 58 L100 56 L94 58 Z" />
                <path d="M116 48 L132 48 L130 58 L124 56 L118 58 Z" />
                <path d="M140 48 L156 48 L154 58 L148 56 L142 58 Z" />
              </g>
            </g>

            {/* Swooping Galaga Invader */}
            <g filter="url(#si-glow)">
              <animateTransform
                attributeName="transform"
                type="translate"
                values="135 48; 110 70; 80 85; 135 48"
                dur="4s"
                repeatCount="indefinite"
              />
              <path d="M0 10 L-8 -6 L-3 -4 L0 -9 L3 -4 L8 -6 Z" stroke="#38bdf8" strokeWidth="1.2" fill="#0284c7" fillOpacity="0.4" />
            </g>

            {/* Animated Laser Beams */}
            <g filter="url(#si-glow)">
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 0; 0 -45; 0 -90"
                dur="0.8s"
                repeatCount="indefinite"
              />
              <line x1="93" y1="92" x2="93" y2="76" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
              <line x1="99" y1="92" x2="99" y2="76" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
            </g>

            {/* Player Starfighter */}
            <g transform="translate(96, 96)" filter="url(#si-glow)">
              {/* Thruster Plume */}
              <polygon points="-3,8 3,8 0,14" fill="#38bdf8" />
              {/* Main Ship */}
              <polygon points="0,-12 12,8 6,5 0,7 -6,5 -12,8" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
              <circle cx="0" cy="-2" r="2.5" fill="#38bdf8" />
            </g>
          </svg>
        </div>
      )}
      {/* ── 22. CYBER TANK ────────────────────────────────────── */}
      {id === 'tankbattle' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg
            viewBox="0 0 192 112"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="Cyber Tank"
          >
            <defs>
              <pattern id="tankbattle-grid" width="16" height="16" patternUnits="userSpaceOnUse">
                <path d="M16 0H0V16" fill="none" stroke="#0f1b30" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="192" height="112" fill="url(#tankbattle-grid)" />

            {/* Slow-field */}
            <rect x="0" y="80" width="32" height="32" fill="#0a1222" />
            <g stroke="#60a5fa" strokeOpacity="0.15" strokeWidth="1">
              <path d="M0 88l8-8M0 96l16-16M0 104l24-24M0 112l32-32M8 112l24-24M16 112l16-16M24 112l8-8" />
            </g>

            {/* Data-blocks */}
            <g fill="#1e293b" stroke="#334155" strokeWidth="1">
              <rect x="16.5" y="16.5" width="15" height="15" />
              <rect x="32.5" y="16.5" width="15" height="15" />
              <rect x="16.5" y="32.5" width="15" height="15" />
              <rect x="128.5" y="80.5" width="15" height="15" />
              <rect x="144.5" y="80.5" width="15" height="15" />
              <rect x="144.5" y="96.5" width="15" height="15" />
            </g>

            {/* Steel pylons */}
            <g>
              <rect x="96" y="8" width="16" height="16" fill="#475569" />
              <rect x="99" y="11" width="10" height="10" fill="#64748b" />
              <rect x="64" y="80" width="16" height="16" fill="#475569" />
              <rect x="67" y="83" width="10" height="10" fill="#64748b" />
            </g>

            {/* Uplink node: capture ring fills, then resets */}
            <circle cx="172" cy="28" r="8" fill="#0a1222" stroke="#334155" strokeWidth="1.5" strokeDasharray="3 3" />
            <circle
              cx="172"
              cy="28"
              r="11"
              fill="none"
              stroke="#60a5fa"
              strokeWidth="2.5"
              strokeDasharray="69.1"
              transform="rotate(-90 172 28)"
            >
              <animate attributeName="stroke-dashoffset" values="69.1;0;0" keyTimes="0;0.8;1" dur="3s" repeatCount="indefinite" />
            </circle>
            <path d="M172 32v-7M168 23a5 5 0 0 1 8 0" stroke="#94a3b8" strokeWidth="1.5" fill="none" strokeLinecap="round" />

            {/* Mortar target telegraph */}
            <circle cx="104" cy="96" r="9" fill="none" stroke="#f87171" strokeWidth="1.2" strokeDasharray="3 2">
              <animate attributeName="opacity" values="0.2;1;0.2" dur="1.2s" repeatCount="indefinite" />
            </circle>

            {/* Hunter unit */}
            <g transform="translate(160 62) rotate(180)">
              <path d="M10 0L-7 8L-4 0L-7 -8Z" fill="#64748b" />
              <circle r="2.5" fill="#f87171" />
            </g>
            <circle cx="160" cy="62" r="2" fill="none" stroke="#e2e8f0" strokeWidth="1.5">
              <animate attributeName="r" values="2;2;14" keyTimes="0;0.92;1" dur="1.6s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;0;1" keyTimes="0;0.92;1" dur="1.6s" repeatCount="indefinite" />
            </circle>

            {/* Shell ricochets off the pylon into the Hunter */}
            <circle r="2.2" fill="#dbeafe">
              <animateMotion path="M54 57 L104 24 L158 60" dur="1.6s" repeatCount="indefinite" />
            </circle>

            {/* Player hover tank */}
            <g transform="translate(44 64)">
              <ellipse cx="1.5" cy="3" rx="12" ry="10" fill="#000000" fillOpacity="0.35" />
              <rect x="-11" y="-9" width="22" height="18" rx="4" fill="#2563eb" stroke="#60a5fa" strokeWidth="1.2" />
              <rect x="-10" y="-11" width="20" height="2.5" fill="#1e3a8a" />
              <rect x="-10" y="8.5" width="20" height="2.5" fill="#1e3a8a" />
              <rect x="2" y="-2" width="14" height="4" fill="#dbeafe" transform="rotate(-33)" />
              <circle r="5" fill="#93c5fd" />
            </g>

            {/* Boss core HP bar with a phase tick (drains, then resets) + phase pips */}
            <rect x="8" y="4.5" width="72" height="5" rx="2.5" fill="#0f172a" stroke="#1e293b" strokeWidth="1" />
            <rect x="8.5" y="5" width="71" height="4" rx="2" fill="#f87171">
              <animate attributeName="width" values="71;36;36;12;71" keyTimes="0;0.4;0.55;0.9;1" dur="4s" repeatCount="indefinite" />
            </rect>
            <rect x="43.5" y="4.5" width="1" height="5" fill="#111827" />
            <circle cx="86" cy="7" r="1.6" fill="#94a3b8" />
            <circle cx="91" cy="7" r="1.6" fill="none" stroke="#475569" strokeWidth="1" />
          </svg>
        </div>
      )}
      {/* ── 23. NEON MAZE MUNCHER ─────────────────────────────── */}
      {id === 'mazemuncher' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg
            viewBox="0 0 192 112"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="Neon Maze Muncher"
          >
            <defs>
              {/* Flat wall blocks: slate fill, faint accent-tinted edge */}
              <g id="mazemuncher-blocks">
                <rect x="-4" y="-4" width="200" height="12" rx="3" />
                <rect x="-4" y="104" width="200" height="12" rx="3" />
                <rect x="-4" y="-4" width="12" height="120" rx="3" />
                <rect x="184" y="-4" width="12" height="120" rx="3" />
                <rect x="20" y="20" width="32" height="18" rx="3" />
                <rect x="64" y="20" width="28" height="18" rx="3" />
                <rect x="104" y="20" width="24" height="18" rx="3" />
                <rect x="140" y="20" width="32" height="18" rx="3" />
                <rect x="20" y="50" width="24" height="18" rx="3" />
                <rect x="56" y="50" width="32" height="18" rx="3" />
                <rect x="100" y="50" width="36" height="18" rx="3" />
                <rect x="148" y="50" width="24" height="18" rx="3" />
                <rect x="20" y="80" width="40" height="12" rx="3" />
                <rect x="72" y="80" width="48" height="12" rx="3" />
                <rect x="132" y="80" width="40" height="12" rx="3" />
              </g>
              <g id="mazemuncher-node">
                <rect x="-4.5" y="-4.5" width="9" height="9" rx="2" fill="#0d1320" stroke="#334155" strokeWidth="0.8" />
                <path d="M-2.5 -1.2V-2.5H-1.2M2.5 -1.2V-2.5H1.2M2.5 1.2V2.5H1.2M-2.5 1.2V2.5H-1.2" fill="none" stroke="#334155" strokeWidth="0.8" strokeLinecap="round" />
              </g>
            </defs>
            <use href="#mazemuncher-blocks" fill="#161e2c" stroke="#2a3a56" strokeWidth="1" />

            {/* Charging nodes (one forming a sentinel) */}
            <use href="#mazemuncher-node" x="14" y="98" />
            <use href="#mazemuncher-node" x="178" y="14" />
            <g transform="translate(14 98)">
              <path d="M0 -7A7 7 0 1 1 -6.06 3.5" fill="none" stroke="#e2e8f0" strokeOpacity="0.7" strokeWidth="1" strokeLinecap="round">
                <animateTransform attributeName="transform" type="rotate" values="0;360" dur="3s" repeatCount="indefinite" />
              </path>
              <rect x="-3.5" y="-3.5" width="7" height="7" rx="1.2" fill="none" stroke="#e2e8f0" strokeOpacity="0.45" strokeWidth="0.9" />
            </g>

            {/* Data bits: the chase row empties as the drone passes */}
            {[36, 48, 60, 72, 84, 96, 108, 120, 132, 144, 156, 168].map((x) => {
              const t = Math.round(((x - 24) / 146) * 1000) / 1000;
              return (
                <rect key={x} x={x - 1.25} y="42.75" width="2.5" height="2.5" fill="#cbd5e1" fillOpacity="0.85">
                  <animate
                    attributeName="opacity"
                    values="1;1;0;0"
                    keyTimes={`0;${t};${Math.min(0.999, t + 0.01)};1`}
                    dur="4s"
                    repeatCount="indefinite"
                  />
                </rect>
              );
            })}
            {[30, 42, 54, 66, 126, 138, 150, 162].map((x) => (
              <rect key={x} x={x - 1.25} y="72.75" width="2.5" height="2.5" fill="#cbd5e1" fillOpacity="0.55" />
            ))}
            {[30, 42, 98, 110, 122, 158].map((x) => (
              <rect key={x} x={x - 1.25} y="12.75" width="2.5" height="2.5" fill="#cbd5e1" fillOpacity="0.55" />
            ))}

            {/* Overcharge core */}
            <circle cx="98" cy="98" r="3" fill="#60a5fa" />
            <circle cx="98" cy="98" r="5.2" fill="none" stroke="#60a5fa" strokeOpacity="0.45" strokeWidth="0.9" />

            {/* Weaver (octagon) patrolling the top corridor, static field fading behind it */}
            <g>
              <animateTransform attributeName="transform" type="translate" values="150 14;70 14;150 14" dur="7s" repeatCount="indefinite" />
              <path d="M8 -2L13 2L18 -2L23 2" fill="none" stroke="#cbd5e1" strokeOpacity="0.35" strokeWidth="0.8" />
              <polygon points="2.3,-5.5 5.5,-2.3 5.5,2.3 2.3,5.5 -2.3,5.5 -5.5,2.3 -5.5,-2.3 -2.3,-5.5" fill="#94a3b8" />
              <rect x="-2.6" y="-1.5" width="5.2" height="3" rx="1.5" fill="#0b1222" />
            </g>

            {/* Warden (square) holding its post on the lower row */}
            <g transform="translate(150 74)">
              <rect x="-5" y="-5" width="10" height="10" rx="1.8" fill="#94a3b8" />
              <rect x="-2.6" y="-1.5" width="5.2" height="3" rx="1.5" fill="#0b1222" />
            </g>

            {/* Pincer (triangle) cutting along the bottom corridor */}
            <g>
              <animateTransform attributeName="transform" type="translate" values="60 98;140 98;60 98" dur="5s" repeatCount="indefinite" />
              <polygon points="6,0 -4.5,-5.5 -4.5,5.5" fill="#94a3b8" strokeLinejoin="round" />
              <rect x="-3" y="-1.5" width="4.6" height="3" rx="1.5" fill="#0b1222" />
            </g>

            {/* Hunter (diamond, alert) tailing the drone */}
            <g>
              <animateTransform attributeName="transform" type="translate" values="-14 44;132 44" dur="4s" repeatCount="indefinite" />
              <polygon points="0,-6 6,0 0,6 -6,0" fill="#e2e8f0" />
              <rect x="-2.8" y="-1.6" width="5.6" height="3.2" rx="1.6" fill="#0b1222" />
              <circle cx="1.2" cy="0" r="1" fill="#f8fafc" />
            </g>

            {/* Drone: hex body + clamping mandibles, streak multiplier riding above it */}
            <g>
              <animateTransform attributeName="transform" type="translate" values="24 44;170 44" dur="4s" repeatCount="indefinite" />
              <text x="0" y="-9" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="6.5" fontWeight="700" fill="#93c5fd">
                ×2
              </text>
              <rect x="3.5" y="-4.2" width="5" height="2" rx="1" fill="#93c5fd">
                <animate attributeName="y" values="-4.2;-2.2;-4.2" dur="0.3s" repeatCount="indefinite" />
              </rect>
              <rect x="3.5" y="2.2" width="5" height="2" rx="1" fill="#93c5fd">
                <animate attributeName="y" values="2.2;0.2;2.2" dur="0.3s" repeatCount="indefinite" />
              </rect>
              <path d="M5.2 -3L5.2 3L0 6L-5.2 3L-5.2 -3L0 -6Z" fill="#60a5fa" stroke="#60a5fa" strokeWidth="1.6" strokeLinejoin="round" />
              <circle cx="1.2" cy="0" r="2" fill="#0b1222" />
              <circle cx="1.8" cy="-0.6" r="0.7" fill="#f8fafc" />
            </g>
          </svg>
        </div>
      )}

      {/* ── 24. KEYSTROKE COMET ───────────────────────────────── */}
      {id === 'typecomet' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg
            viewBox="0 0 192 112"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="Keystroke Comet"
          >
            {/* Star field */}
            <g fill="#94a3b8">
              <circle cx="14" cy="12" r="0.7" opacity="0.5" />
              <circle cx="44" cy="30" r="0.6" opacity="0.35" />
              <circle cx="78" cy="9" r="0.8" opacity="0.55" />
              <circle cx="120" cy="22" r="0.6" opacity="0.4" />
              <circle cx="166" cy="10" r="0.7" opacity="0.5" />
              <circle cx="182" cy="46" r="0.6" opacity="0.35" />
              <circle cx="22" cy="66" r="0.6" opacity="0.3" />
              <circle cx="150" cy="70" r="0.7" opacity="0.4" />
            </g>

            {/* Orbit ring + station shields */}
            <ellipse cx="96" cy="101" rx="44" ry="7" fill="none" stroke="#1e293b" strokeWidth="1" />
            <g fill="none" strokeWidth="2" strokeLinecap="round">
              <path d="M81.1 95.4A15 15 0 0 1 87.2 84.9" stroke="#60a5fa" strokeOpacity="0.85" />
              <path d="M89.9 83.3A15 15 0 0 1 102.1 83.3" stroke="#60a5fa" strokeOpacity="0.85" />
              <path d="M104.8 84.9A15 15 0 0 1 110.9 95.4" stroke="#334155" />
            </g>
            <polygon points="96,89 103,93 103,101 96,105 89,101 89,93" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.2" />
            <circle cx="96" cy="97" r="2.6" fill="#60a5fa" />

            {/* Locked comet: drifting toward the station, word half typed */}
            <g>
              <animateTransform attributeName="transform" type="translate" values="0 -4;6 6;0 -4" dur="5s" repeatCount="indefinite" />
              <line x1="96" y1="97" x2="52" y2="48" stroke="#60a5fa" strokeOpacity="0.35" strokeWidth="0.8" strokeDasharray="2 3" />
              <circle cx="46" cy="41" r="6" fill="#60a5fa" fillOpacity="0.12" />
              <circle cx="52" cy="48" r="7" fill="#334155" stroke="#60a5fa" strokeWidth="1.2" />
              <circle cx="49.5" cy="46" r="1.6" fill="#1e293b" />
              <circle cx="54.5" cy="50.5" r="1.3" fill="#1e293b" />
              <circle cx="52" cy="48" r="10.5" fill="none" stroke="#60a5fa" strokeWidth="0.8" strokeDasharray="2 2">
                <animateTransform attributeName="transform" type="rotate" from="0 52 48" to="360 52 48" dur="6s" repeatCount="indefinite" />
              </circle>
              <rect x="30" y="25" width="44" height="13" rx="3.5" fill="#0f1a33" stroke="#60a5fa" strokeWidth="0.9" />
              <text x="52" y="34.6" textAnchor="middle" fontSize="9" fontWeight="700" className="font-mono">
                <tspan fill="#60a5fa">orb</tspan>
                <tspan fill="#e2e8f0">ital</tspan>
              </text>
            </g>

            {/* Shots from the station */}
            <g fill="#60a5fa">
              <circle r="1.4">
                <animateMotion path="M96 95 L54 50" dur="0.9s" repeatCount="indefinite" />
              </circle>
              <circle r="1.4">
                <animateMotion path="M96 95 L54 50" dur="0.9s" begin="0.45s" repeatCount="indefinite" />
              </circle>
            </g>

            {/* Second comet with a native-script word over its romaji */}
            <g>
              <animateTransform attributeName="transform" type="translate" values="0 -10;-8 8;0 -10" dur="7s" repeatCount="indefinite" />
              <circle cx="146" cy="38" r="5.5" fill="#334155" stroke="#64748b" strokeWidth="1" />
              <circle cx="144.5" cy="36.5" r="1.2" fill="#1e293b" />
              <text x="146" y="20" textAnchor="middle" fontSize="10" fontWeight="700" fill="#e2e8f0" className="font-sans">彗星</text>
              <rect x="128" y="22.5" width="36" height="10" rx="3" fill="#111827" stroke="#1e293b" strokeWidth="0.8" />
              <text x="146" y="30" textAnchor="middle" fontSize="7" fontWeight="700" fill="#e2e8f0" className="font-mono">suisei</text>
            </g>

            {/* Burst where a finished word was shot down */}
            <g fill="none" stroke="#60a5fa">
              <circle cx="132" cy="74" r="2" strokeWidth="1.2">
                <animate attributeName="r" values="1;12;12" keyTimes="0;0.35;1" dur="2.4s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="1;0;0" keyTimes="0;0.35;1" dur="2.4s" repeatCount="indefinite" />
              </circle>
            </g>
            <text x="132" y="66" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#60a5fa" className="font-mono">
              +105
              <animate attributeName="opacity" values="1;0;0" keyTimes="0;0.45;1" dur="2.4s" repeatCount="indefinite" />
              <animateTransform attributeName="transform" type="translate" values="0 0;0 -8;0 -8" keyTimes="0;0.45;1" dur="2.4s" repeatCount="indefinite" />
            </text>

            {/* Mini HUD */}
            <text x="8" y="12" fontSize="6.5" fontWeight="700" fill="#94a3b8" className="font-mono">WAVE 5</text>
            <text x="184" y="12" textAnchor="end" fontSize="6.5" fontWeight="700" fill="#60a5fa" className="font-mono">x3</text>
          </svg>
        </div>
      )}
      {/* ── 25. LATTICE BURST ─────────────────────────────────── */}
      {id === 'latticeburst' && (
        <div className="relative h-full w-full overflow-hidden bg-[#050a18]">
          <svg
            viewBox="0 0 192 112"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="Lattice Burst"
          >
            {/* 8×8 lattice frame */}
            <rect x="16" y="8" width="96" height="96" rx="5" fill="#0c1425" stroke="#1e293b" strokeWidth="1" />
            {Array.from({ length: 64 }, (_, i) => {
              const r = Math.floor(i / 8);
              const c = i % 8;
              return <rect key={i} x={20 + c * 11.25} y={12 + r * 11.25} width="9.5" height="9.5" rx="2" fill="#1e293b" fillOpacity="0.6" />;
            })}

            {/* Settled blocks (muted palette, flat) */}
            {[
              [2, 1, '#4f8a8b'], [3, 1, '#4f8a8b'], [3, 2, '#4f8a8b'],
              [1, 5, '#b59a62'], [1, 6, '#b59a62'], [2, 6, '#b59a62'],
              [4, 0, '#6b7fa3'], [4, 1, '#6b7fa3'], [6, 2, '#9a6b86'], [7, 2, '#9a6b86'], [7, 3, '#9a6b86'],
              [6, 6, '#5070b8'], [6, 7, '#5070b8'], [7, 6, '#5070b8'], [7, 7, '#5070b8'],
            ].map(([r, c, fill]) => (
              <rect key={`${r}-${c}`} x={20 + Number(c) * 11.25} y={12 + Number(r) * 11.25} width="9.5" height="9.5" rx="2" fill={String(fill)} />
            ))}

            {/* Row 5: six blocks waiting for the last two; they burst once the piece lands */}
            <g>
              <animate attributeName="opacity" values="1;1;0;0;1" keyTimes="0;0.55;0.7;0.95;1" dur="4s" repeatCount="indefinite" />
              {[0, 1, 2, 3, 4, 7].map((c) => (
                <rect key={c} x={20 + c * 11.25} y={12 + 5 * 11.25} width="9.5" height="9.5" rx="2" fill={c < 3 ? '#7a9a5f' : '#6b7fa3'} />
              ))}
            </g>
            <rect x="18.5" y={10.5 + 5 * 11.25} width="91" height="12.5" rx="3" fill="none" stroke="#60a5fa" strokeWidth="1.2" opacity="0">
              <animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;0.45;0.52;0.7;1" dur="4s" repeatCount="indefinite" />
            </rect>

            {/* Tray */}
            <rect x="124" y="14" width="56" height="84" rx="6" fill="#0c1425" stroke="#1e293b" strokeWidth="1" />
            {/* Hook piece (static) */}
            <g fill="#9a6b86">
              <rect x="138" y="70" width="8" height="8" rx="1.8" />
              <rect x="138" y="79" width="8" height="8" rx="1.8" />
              <rect x="147" y="79" width="8" height="8" rx="1.8" />
              <rect x="156" y="79" width="8" height="8" rx="1.8" />
            </g>

            {/* Duo piece lifted from the tray into the gap */}
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="141 30;141 30;76.25 68.25;76.25 68.25"
                keyTimes="0;0.15;0.45;1"
                dur="4s"
                repeatCount="indefinite"
              />
              <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.55;0.7;1" dur="4s" repeatCount="indefinite" />
              <rect x="0" y="0" width="9.5" height="9.5" rx="2" fill="#5070b8" />
              <rect x="11.25" y="0" width="9.5" height="9.5" rx="2" fill="#5070b8" />
            </g>

            {/* Score pop */}
            <text x="64" y="64" textAnchor="middle" fontSize="7" fontWeight="700" fill="#60a5fa" className="font-mono" opacity="0">
              +28
              <animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;0.5;0.58;0.85;1" dur="4s" repeatCount="indefinite" />
              <animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -8;0 -8" keyTimes="0;0.5;0.85;1" dur="4s" repeatCount="indefinite" />
            </text>
          </svg>
        </div>
      )}
    </div>
  );
}


export default GameVisualGraphic;
