// Stage-resolution illustrations for the /games launcher. The card previews in
// GameVisualGraphic are drawn for a 272×174 plate; these are authored at 1600×1000 so the
// stage never upscales small art. Subjects sit right of centre: the stage mask fades the
// left side into the ground behind the copy. Coordinates are rounded so server and client
// markup match.

import type { ReactElement, ReactNode } from 'react';

const VB_W = 1600;
const VB_H = 1000;
const r2 = (v: number) => Math.round(v * 100) / 100;

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const STARS = (() => {
  const rand = seeded(11);
  return Array.from({ length: 90 }, () => ({
    x: r2(rand() * VB_W),
    y: r2(rand() * VB_H * 0.8),
    r: r2(0.8 + rand() * 1.8),
    o: r2(0.15 + rand() * 0.5),
  }));
})();

function Stars() {
  return (
    <g fill="#e2e8f0">
      {STARS.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} opacity={s.o} />
      ))}
    </g>
  );
}

function Frame({ label, children, bg }: { label: string; children: ReactNode; bg: string }) {
  return (
    <svg
      viewBox={`0 0 ${VB_W} ${VB_H}`}
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full"
      role="img"
      aria-label={label}
    >
      <rect width={VB_W} height={VB_H} fill={bg} />
      {children}
    </svg>
  );
}

/* ── Chess ───────────────────────────────────────────────────────── */

const CHESS_C = { x: 1060, y: 560 };
const SQ = 70;

function iso(bx: number, by: number) {
  return { x: r2(CHESS_C.x + (bx - by) * 0.7071), y: r2(CHESS_C.y + (bx + by) * 0.3536) };
}

function squarePoints(i: number, j: number) {
  const x0 = -280 + i * SQ;
  const y0 = -280 + j * SQ;
  return [iso(x0, y0), iso(x0 + SQ, y0), iso(x0 + SQ, y0 + SQ), iso(x0, y0 + SQ)].map((p) => `${p.x},${p.y}`).join(' ');
}

function squareCenter(i: number, j: number) {
  return iso(-280 + SQ / 2 + i * SQ, -280 + SQ / 2 + j * SQ);
}

const PIECE_BASE = 'M-50 0 L-50 -20 Q-50 -34 -36 -36 L36 -36 Q50 -34 50 -20 L50 0 Z';

function Piece({ kind, side, at }: { kind: 'king' | 'knight' | 'pawn' | 'rook'; side: 'ivory' | 'ebony'; at: { x: number; y: number } }) {
  const fill = side === 'ivory' ? 'url(#ha-ivory)' : 'url(#ha-ebony)';
  const rim = side === 'ivory' ? '#8a7650' : '#55607a';
  const scale = kind === 'pawn' ? 0.72 : 0.86;
  return (
    <g transform={`translate(${at.x} ${at.y}) scale(${scale})`}>
      <ellipse cx="0" cy="4" rx="62" ry="20" fill="#000" opacity="0.45" />
      <g fill={fill} stroke={rim} strokeWidth="2" strokeLinejoin="round">
        <path d={PIECE_BASE} />
        <ellipse cx="0" cy="-36" rx="38" ry="9" />
        {kind === 'king' && (
          <>
            <path d="M-30 -38 C-26 -84 -16 -124 -14 -152 L14 -152 C16 -124 26 -84 30 -38 Z" />
            <ellipse cx="0" cy="-152" rx="32" ry="8" />
            <path d="M-24 -160 C-32 -194 -14 -210 0 -214 C14 -210 32 -194 24 -160 Z" />
            <rect x="-6" y="-252" width="12" height="42" rx="2" />
            <rect x="-18" y="-240" width="36" height="11" rx="2" />
          </>
        )}
        {kind === 'pawn' && (
          <>
            <path d="M-26 -38 C-22 -64 -12 -82 -10 -94 L10 -94 C12 -82 22 -64 26 -38 Z" />
            <ellipse cx="0" cy="-94" rx="24" ry="7" />
            <circle cx="0" cy="-122" r="26" />
          </>
        )}
        {kind === 'rook' && (
          <>
            <path d="M-30 -38 L-26 -136 L26 -136 L30 -38 Z" />
            <path d="M-38 -136 L38 -136 L38 -178 L24 -178 L24 -162 L9 -162 L9 -178 L-9 -178 L-9 -162 L-24 -162 L-24 -178 L-38 -178 Z" />
          </>
        )}
        {kind === 'knight' && (
          <path d="M-34 -38 C-38 -74 -22 -98 -8 -114 C-24 -114 -42 -120 -48 -134 C-54 -150 -42 -164 -26 -168 C-14 -190 6 -208 30 -210 L36 -228 L48 -208 C70 -198 82 -172 80 -140 C78 -102 56 -80 46 -38 Z" />
        )}
      </g>
      {kind === 'knight' && (
        <>
          <circle cx="-4" cy="-172" r="4" fill={side === 'ivory' ? '#3b2f1d' : '#cbd5e1'} />
          <path d="M40 -196 C56 -170 60 -140 52 -110" fill="none" stroke={rim} strokeWidth="2" opacity="0.7" />
        </>
      )}
      {/* Light from the upper left: a soft highlight down the lit side */}
      <path
        d={kind === 'rook' ? 'M-22 -44 L-19 -130' : kind === 'pawn' ? 'M-16 -44 C-12 -66 -6 -80 -5 -90' : 'M-20 -46 C-16 -86 -9 -120 -8 -146'}
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        opacity={side === 'ivory' ? 0.35 : 0.12}
        fill="none"
      />
    </g>
  );
}

function ChessArt() {
  const A = iso(-280, -280);
  const B = iso(280, -280);
  const C = iso(280, 280);
  const D = iso(-280, 280);
  const depth = 30;
  const pieces: { kind: 'king' | 'knight' | 'pawn' | 'rook'; side: 'ivory' | 'ebony'; i: number; j: number }[] = [
    { kind: 'rook', side: 'ebony', i: 6, j: 0 },
    { kind: 'pawn', side: 'ebony', i: 4, j: 2 },
    { kind: 'knight', side: 'ebony', i: 2, j: 3 },
    { kind: 'pawn', side: 'ivory', i: 4, j: 5 },
    { kind: 'king', side: 'ivory', i: 6, j: 5 },
  ];
  const sorted = [...pieces].sort((a, b) => squareCenter(a.i, a.j).y - squareCenter(b.i, b.j).y);
  return (
    <Frame label="Chess board with pieces mid-game" bg="#05070d">
      <defs>
        <radialGradient id="ha-chess-amb" cx="66%" cy="56%" r="55%">
          <stop offset="0" stopColor="#3a2a17" stopOpacity="0.75" />
          <stop offset="1" stopColor="#05070d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ha-ivory" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f6ecd6" />
          <stop offset="0.55" stopColor="#d9c7a0" />
          <stop offset="1" stopColor="#9c865c" />
        </linearGradient>
        <linearGradient id="ha-ebony" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#4a5468" />
          <stop offset="0.5" stopColor="#262d3b" />
          <stop offset="1" stopColor="#11151d" />
        </linearGradient>
      </defs>
      <rect width={VB_W} height={VB_H} fill="url(#ha-chess-amb)" />
      {/* Board thickness */}
      <polygon points={`${D.x},${D.y} ${C.x},${C.y} ${C.x},${C.y + depth} ${D.x},${D.y + depth}`} fill="#2a1c12" />
      <polygon points={`${C.x},${C.y} ${B.x},${B.y} ${B.x},${B.y + depth} ${C.x},${C.y + depth}`} fill="#1c130c" />
      {/* Frame */}
      <polygon
        points={[iso(-300, -300), iso(300, -300), iso(300, 300), iso(-300, 300)].map((p) => `${p.x},${p.y}`).join(' ')}
        fill="#3b2919"
      />
      <polygon points={`${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y} ${D.x},${D.y}`} fill="#000" />
      {Array.from({ length: 64 }, (_, k) => {
        const i = k % 8;
        const j = Math.floor(k / 8);
        return <polygon key={k} points={squarePoints(i, j)} fill={(i + j) % 2 === 0 ? '#c9b48c' : '#5a3d27'} />;
      })}
      {/* Last move trace */}
      <polygon points={squarePoints(2, 3)} fill="#93c5fd" opacity="0.22" />
      <polygon points={squarePoints(1, 1)} fill="#93c5fd" opacity="0.14" />
      {sorted.map((p) => (
        <Piece key={`${p.kind}-${p.i}-${p.j}`} kind={p.kind} side={p.side} at={squareCenter(p.i, p.j)} />
      ))}
    </Frame>
  );
}

/* ── 8 Ball Pool ─────────────────────────────────────────────────── */

const BALLS: { x: number; y: number; color: string; stripe?: boolean; n: number }[] = [
  { x: 840, y: 470, color: '#facc15', n: 1 },
  { x: 802, y: 448, color: '#2563eb', stripe: true, n: 10 },
  { x: 802, y: 492, color: '#dc2626', n: 3 },
  { x: 764, y: 426, color: '#7c3aed', n: 4 },
  { x: 764, y: 470, color: '#111827', n: 8 },
  { x: 764, y: 514, color: '#ea580c', stripe: true, n: 13 },
  { x: 726, y: 404, color: '#16a34a', n: 6 },
  { x: 726, y: 448, color: '#991b1b', stripe: true, n: 15 },
  { x: 726, y: 492, color: '#f59e0b', stripe: true, n: 9 },
  { x: 726, y: 536, color: '#be185d', n: 5 },
  { x: 688, y: 382, color: '#1d4ed8', n: 2 },
  { x: 688, y: 426, color: '#16a34a', stripe: true, n: 14 },
  { x: 688, y: 470, color: '#7f1d1d', n: 7 },
  { x: 688, y: 514, color: '#dc2626', stripe: true, n: 11 },
  { x: 688, y: 558, color: '#7c3aed', stripe: true, n: 12 },
];

function Ball({ x, y, color, stripe, n, id }: { x: number; y: number; color: string; stripe?: boolean; n: number; id: string }) {
  const R = 21;
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="6" cy="10" rx={R} ry={R * 0.7} fill="#000" opacity="0.35" />
      <clipPath id={id}>
        <circle r={R} />
      </clipPath>
      {stripe ? (
        <g clipPath={`url(#${id})`}>
          <circle r={R} fill="#f8fafc" />
          <rect x={-R} y={-R * 0.5} width={R * 2} height={R} fill={color} />
        </g>
      ) : (
        <circle r={R} fill={color} />
      )}
      <circle r="8.5" fill="#f8fafc" />
      <text y="3.6" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="ui-sans-serif, system-ui" fill="#0f172a">
        {n}
      </text>
      <circle r={R} fill="url(#ha-ball-shade)" />
    </g>
  );
}

function BilliardsArt() {
  return (
    <Frame label="Pool table with a racked set and the cue lined up" bg="#05070d">
      <defs>
        <linearGradient id="ha-felt" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#13684f" />
          <stop offset="1" stopColor="#0a3b2e" />
        </linearGradient>
        <linearGradient id="ha-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6b4226" />
          <stop offset="1" stopColor="#3b2314" />
        </linearGradient>
        <radialGradient id="ha-ball-shade" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.25" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.8" stopColor="#000" stopOpacity="0.1" />
          <stop offset="1" stopColor="#000" stopOpacity="0.45" />
        </radialGradient>
        <linearGradient id="ha-cue" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e7d3ad" />
          <stop offset="0.7" stopColor="#b98a52" />
          <stop offset="1" stopColor="#2b1a0e" />
        </linearGradient>
      </defs>
      <g transform="rotate(-8 1040 500)">
        <rect x="470" y="150" width="1180" height="700" rx="70" fill="url(#ha-wood)" />
        <rect x="530" y="210" width="1060" height="580" rx="26" fill="#0c4a39" />
        <rect x="548" y="228" width="1024" height="544" rx="18" fill="url(#ha-felt)" />
        {[
          [548, 228],
          [1060, 218],
          [1572, 228],
          [548, 772],
          [1060, 782],
          [1572, 772],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="30" fill="#020304" />
        ))}
        {[700, 880, 1240, 1420].map((x) => (
          <g key={x} fill="#e8d6b0" opacity="0.8">
            <circle cx={x} cy="180" r="5" />
            <circle cx={x} cy="820" r="5" />
          </g>
        ))}
        <line x1="1260" y1="228" x2="1260" y2="772" stroke="#fff" strokeOpacity="0.12" strokeWidth="2" />
        {/* Aim line */}
        <path d="M1290 470 L866 470" stroke="#f8fafc" strokeOpacity="0.55" strokeWidth="3" strokeDasharray="10 12" />
        {BALLS.map((b) => (
          <Ball key={b.n} {...b} id={`ha-ball-${b.n}`} />
        ))}
        <Ball x={1312} y={470} color="#f8fafc" n={0} id="ha-ball-cue" />
        {/* Cue stick */}
        <g>
          <animateTransform attributeName="transform" type="translate" values="0 0; 26 0; 0 0" dur="2.4s" repeatCount="indefinite" />
          <rect x="1352" y="462" width="560" height="16" rx="8" fill="url(#ha-cue)" />
          <rect x="1346" y="463" width="12" height="14" rx="3" fill="#60a5fa" />
        </g>
      </g>
    </Frame>
  );
}

/* ── Cyber Space Invaders ────────────────────────────────────────── */

function Invader({ x, y, shape }: { x: number; y: number; shape: 'chevron' | 'hex' | 'wedge' }) {
  const style = {
    chevron: { d: 'M-46 -26 L0 20 L46 -26 L28 -26 L0 0 L-28 -26 Z', c: '#38bdf8' },
    hex: { d: 'M-36 0 L-18 -32 L18 -32 L36 0 L18 32 L-18 32 Z', c: '#fbbf24' },
    wedge: { d: 'M-44 -22 L44 -22 L34 20 L0 6 L-34 20 Z', c: '#fb7185' },
  }[shape];
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={style.d} fill={style.c} fillOpacity="0.18" stroke={style.c} strokeWidth="6" strokeLinejoin="round" />
      <circle cx="-10" cy={shape === 'chevron' ? -14 : -2} r="4" fill={style.c} />
      <circle cx="10" cy={shape === 'chevron' ? -14 : -2} r="4" fill={style.c} />
    </g>
  );
}

function SpaceInvadersArt() {
  const cols = [780, 900, 1020, 1140, 1260, 1380];
  return (
    <Frame label="Alien formation above a defending starship" bg="#04060d">
      <defs>
        <radialGradient id="ha-si-planet" cx="30%" cy="25%" r="80%">
          <stop offset="0" stopColor="#334a7a" />
          <stop offset="0.6" stopColor="#141d36" />
          <stop offset="1" stopColor="#070a14" />
        </radialGradient>
      </defs>
      <Stars />
      <circle cx="1440" cy="1120" r="430" fill="url(#ha-si-planet)" />
      <ellipse cx="1440" cy="1120" rx="600" ry="110" fill="none" stroke="#93c5fd" strokeOpacity="0.25" strokeWidth="3" transform="rotate(-12 1440 1120)" />
      <g>
        <animateTransform attributeName="transform" type="translate" values="-30 0; 30 0; -30 0" dur="6s" repeatCount="indefinite" />
        {cols.map((x) => (
          <Invader key={`a${x}`} x={x} y={150} shape="chevron" />
        ))}
        {cols.map((x) => (
          <Invader key={`b${x}`} x={x} y={250} shape="hex" />
        ))}
        {cols.map((x, i) => (i === 3 ? null : <Invader key={`c${x}`} x={x} y={350} shape="wedge" />))}
      </g>
      {/* Laser pair */}
      <rect x="1092" y="400" width="8" height="170" rx="4" fill="#7dd3fc" opacity="0.85" />
      <rect x="1120" y="400" width="8" height="170" rx="4" fill="#7dd3fc" opacity="0.85" />
      <rect x="868" y="470" width="6" height="40" rx="3" fill="#fb7185" />
      {/* Player ship */}
      <g transform="translate(1110 650)">
        <path d="M0 -84 L62 40 L22 28 L0 52 L-22 28 L-62 40 Z" fill="#0b1324" stroke="#7dd3fc" strokeWidth="6" strokeLinejoin="round" />
        <path d="M0 -40 L16 4 L0 14 L-16 4 Z" fill="#7dd3fc" />
        <path d="M-10 54 L0 86 L10 54 Z" fill="#fbbf24" opacity="0.9" />
      </g>
    </Frame>
  );
}

/* ── Cyber Tank ──────────────────────────────────────────────────── */

const TANK_WALLS = [
  [640, 160],
  [720, 160],
  [1360, 240],
  [1360, 320],
  [880, 720],
  [960, 720],
  [1440, 640],
  [560, 560],
];

function TankArt() {
  return (
    <Frame label="Hover tank on a cyber grid arena" bg="#060a13">
      <defs>
        <pattern id="ha-grid" width="80" height="80" patternUnits="userSpaceOnUse">
          <path d="M80 0 L0 0 0 80" fill="none" stroke="#1e293b" strokeWidth="2" />
        </pattern>
        <linearGradient id="ha-hull" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b82f6" />
          <stop offset="1" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>
      <rect width={VB_W} height={VB_H} fill="url(#ha-grid)" />
      {TANK_WALLS.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width="80" height="80" fill="#1f2a3d" />
          <rect x={x + 8} y={y + 8} width="64" height="64" fill="#334155" />
          <rect x={x + 8} y={y + 8} width="64" height="10" fill="#475569" />
        </g>
      ))}
      {/* Uplink */}
      <g transform="translate(1280 760)">
        <circle r="78" fill="none" stroke="#fbbf24" strokeOpacity="0.7" strokeWidth="5" strokeDasharray="18 14">
          <animateTransform attributeName="transform" type="rotate" values="0;360" dur="14s" repeatCount="indefinite" />
        </circle>
        <circle r="14" fill="#fbbf24" />
      </g>
      {/* Shell trail toward the drone */}
      <path d="M1158 462 L1330 352" stroke="#93c5fd" strokeOpacity="0.5" strokeWidth="4" strokeDasharray="14 12" />
      <circle cx="1330" cy="352" r="9" fill="#e0f2fe" />
      {/* Enemy drone */}
      <g transform="translate(1420 300) rotate(150)">
        <path d="M-50 0 L30 -34 L14 0 L30 34 Z" fill="#1f0b12" stroke="#fb7185" strokeWidth="6" strokeLinejoin="round" />
        <circle cx="-6" cy="0" r="10" fill="#fb7185" />
      </g>
      {/* Player tank */}
      <g transform="translate(1040 540) rotate(-33)">
        <ellipse cx="10" cy="14" rx="130" ry="96" fill="#000" opacity="0.4" />
        {[-74, 52].map((ty) => (
          <g key={ty}>
            <rect x="-112" y={ty} width="224" height="34" rx="12" fill="#0f172a" stroke="#334155" strokeWidth="3" />
            {Array.from({ length: 9 }, (_, k) => (
              <rect key={k} x={-100 + k * 24} y={ty + 6} width="10" height="22" rx="2" fill="#475569" />
            ))}
          </g>
        ))}
        <rect x="-96" y="-44" width="192" height="88" rx="18" fill="url(#ha-hull)" stroke="#93c5fd" strokeWidth="3" />
        <rect x="-80" y="-34" width="70" height="14" rx="4" fill="#bfdbfe" opacity="0.35" />
        <rect x="10" y="-11" width="150" height="22" rx="6" fill="#cbd5e1" stroke="#64748b" strokeWidth="2" />
        <circle r="44" fill="#1e40af" stroke="#93c5fd" strokeWidth="3" />
        <circle r="18" fill="#93c5fd" />
      </g>
    </Frame>
  );
}

/* ── 2048 ────────────────────────────────────────────────────────── */

const GRID_2048 = [
  [2, 4, 2, 8],
  [16, 32, 64, 4],
  [128, 256, 512, 16],
  [2048, 1024, 8, 2],
];

const TILE_2048: Record<number, { bg: string; fg: string }> = {
  2: { bg: '#334155', fg: '#e2e8f0' },
  4: { bg: '#3f4d63', fg: '#e2e8f0' },
  8: { bg: '#f97316', fg: '#fff7ed' },
  16: { bg: '#ea580c', fg: '#fff7ed' },
  32: { bg: '#ef4444', fg: '#fff1f2' },
  64: { bg: '#dc2626', fg: '#fff1f2' },
  128: { bg: '#eab308', fg: '#1c1917' },
  256: { bg: '#a855f7', fg: '#faf5ff' },
  512: { bg: '#ec4899', fg: '#fdf2f8' },
  1024: { bg: '#f59e0b', fg: '#1c1917' },
  2048: { bg: '#fbbf24', fg: '#1c1917' },
};

function Art2048() {
  const size = 132;
  const gap = 16;
  const board = size * 4 + gap * 5;
  return (
    <Frame label="2048 board one merge from the winning tile" bg="#05070d">
      <defs>
        <radialGradient id="ha-2048-amb" cx="68%" cy="50%" r="45%">
          <stop offset="0" stopColor="#3b2a10" stopOpacity="0.6" />
          <stop offset="1" stopColor="#05070d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={VB_W} height={VB_H} fill="url(#ha-2048-amb)" />
      <g transform={`translate(1090 500) rotate(-7) translate(${-board / 2} ${-board / 2})`}>
        <rect x="18" y="34" width={board} height={board} rx="34" fill="#000" opacity="0.45" />
        <rect width={board} height={board} rx="34" fill="#111827" stroke="#334155" strokeWidth="3" />
        {GRID_2048.flatMap((row, j) =>
          row.map((v, i) => {
            const t = TILE_2048[v];
            const x = gap + i * (size + gap);
            const y = gap + j * (size + gap);
            const big = v >= 1024;
            return (
              <g key={`${i}-${j}`}>
                <rect x={x} y={y} width={size} height={size} rx="18" fill={t.bg} />
                <rect x={x} y={y} width={size} height={size / 2} rx="18" fill="#fff" opacity="0.07" />
                {v === 2048 && (
                  <rect x={x - 6} y={y - 6} width={size + 12} height={size + 12} rx="22" fill="none" stroke="#fde68a" strokeWidth="4" />
                )}
                <text
                  x={x + size / 2}
                  y={y + size / 2 + (big ? 14 : 18)}
                  textAnchor="middle"
                  fontFamily="ui-sans-serif, system-ui"
                  fontWeight="800"
                  fontSize={big ? 40 : v >= 100 ? 48 : 56}
                  fill={t.fg}
                >
                  {v}
                </text>
              </g>
            );
          })
        )}
      </g>
    </Frame>
  );
}

/* ── Wordle ──────────────────────────────────────────────────────── */

// Guesses toward PIXEL, graded honestly: G = right spot, Y = in the word, N = not in it.
const WORDLE_ROWS: { word: string; marks: string }[] = [
  { word: 'ROUTE', marks: 'NNNNY' },
  { word: 'PLANT', marks: 'GYNNN' },
  { word: 'PIXEL', marks: 'GGGGG' },
];

const MARK_FILL: Record<string, string> = { G: '#15803d', Y: '#b45309', N: '#334155' };

function WordleArt() {
  const size = 100;
  const gap = 12;
  const left = 1100 - (size * 5 + gap * 4) / 2;
  // The rail covers the stage floor: keep the played rows in the upper part of the frame.
  const top = 90;
  return (
    <Frame label="Word grid solved on the third guess" bg="#05070d">
      <defs>
        <radialGradient id="ha-wordle-amb" cx="68%" cy="50%" r="45%">
          <stop offset="0" stopColor="#0f3b24" stopOpacity="0.55" />
          <stop offset="1" stopColor="#05070d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={VB_W} height={VB_H} fill="url(#ha-wordle-amb)" />
      {Array.from({ length: 6 }, (_, j) =>
        Array.from({ length: 5 }, (_, i) => {
          const row = WORDLE_ROWS[j];
          const x = left + i * (size + gap);
          const y = top + j * (size + gap);
          if (!row) {
            return <rect key={`${i}-${j}`} x={x} y={y} width={size} height={size} rx="12" fill="none" stroke="#334155" strokeWidth="4" />;
          }
          return (
            <g key={`${i}-${j}`}>
              <rect x={x} y={y} width={size} height={size} rx="12" fill={MARK_FILL[row.marks[i]]} />
              <rect x={x} y={y} width={size} height={size / 2} rx="12" fill="#fff" opacity="0.06" />
              <text
                x={x + size / 2}
                y={y + size / 2 + 20}
                textAnchor="middle"
                fontFamily="ui-sans-serif, system-ui"
                fontWeight="800"
                fontSize="56"
                fill="#f8fafc"
              >
                {row.word[i]}
              </text>
            </g>
          );
        })
      )}
      {/* Caret on the next row */}
      <rect x={left + 36} y={top + 3 * (size + gap) + 22} width="6" height="56" rx="3" fill="#93c5fd">
        <animate attributeName="opacity" values="1;0;1" dur="1.2s" repeatCount="indefinite" />
      </rect>
    </Frame>
  );
}

/* ── Flappy Bird ─────────────────────────────────────────────────── */

function Pipe({ x, gapY }: { x: number; gapY: number }) {
  const w = 150;
  const gap = 300;
  return (
    <g>
      <rect x={x} y="-10" width={w} height={gapY - gap / 2 + 10} fill="url(#ha-pipe)" />
      <rect x={x - 14} y={gapY - gap / 2 - 60} width={w + 28} height="60" rx="8" fill="url(#ha-pipe)" stroke="#0b3d20" strokeWidth="4" />
      <rect x={x} y={gapY + gap / 2 + 60} width={w} height={VB_H} fill="url(#ha-pipe)" />
      <rect x={x - 14} y={gapY + gap / 2} width={w + 28} height="60" rx="8" fill="url(#ha-pipe)" stroke="#0b3d20" strokeWidth="4" />
    </g>
  );
}

function FlappyArt() {
  return (
    <Frame label="Bird flapping through a gap between pipes at dusk" bg="#0a2340">
      <defs>
        <linearGradient id="ha-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#081a33" />
          <stop offset="0.7" stopColor="#14496a" />
          <stop offset="1" stopColor="#1f6b7d" />
        </linearGradient>
        <linearGradient id="ha-pipe" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#14532d" />
          <stop offset="0.3" stopColor="#22c55e" />
          <stop offset="0.7" stopColor="#16a34a" />
          <stop offset="1" stopColor="#0f3d22" />
        </linearGradient>
        <linearGradient id="ha-bird" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fde047" />
          <stop offset="1" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <rect width={VB_W} height={VB_H} fill="url(#ha-sky)" />
      <Stars />
      <g fill="#ffffff" opacity="0.08">
        <ellipse cx="760" cy="300" rx="190" ry="40" />
        <ellipse cx="1380" cy="190" rx="150" ry="32" />
      </g>
      <path d="M0 880 Q200 800 420 860 T860 840 T1300 850 T1600 820 L1600 1000 L0 1000 Z" fill="#0d3343" />
      <Pipe x={860} gapY={420} />
      <Pipe x={1340} gapY={560} />
      <rect y="900" width={VB_W} height="100" fill="#3f2d1c" />
      <rect y="900" width={VB_W} height="18" fill="#65a30d" />
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -26; 0 0" dur="1.4s" repeatCount="indefinite" />
        <g transform="translate(1150 470) rotate(-12)">
          <path d="M-120 -20 L-80 -20 M-130 10 L-86 10" stroke="#e0f2fe" strokeOpacity="0.4" strokeWidth="6" strokeLinecap="round" />
          <ellipse rx="64" ry="50" fill="url(#ha-bird)" stroke="#7c2d12" strokeWidth="5" />
          <ellipse cx="6" cy="22" rx="38" ry="20" fill="#fef3c7" />
          <ellipse cx="-24" cy="4" rx="30" ry="18" fill="#fbbf24" stroke="#7c2d12" strokeWidth="4" />
          <circle cx="26" cy="-18" r="20" fill="#fff" stroke="#7c2d12" strokeWidth="4" />
          <circle cx="33" cy="-18" r="8" fill="#0f172a" />
          <path d="M50 2 L96 10 L50 24 Z" fill="#f97316" stroke="#7c2d12" strokeWidth="4" strokeLinejoin="round" />
        </g>
      </g>
    </Frame>
  );
}

/* ── Retro Block Drop ────────────────────────────────────────────── */

const BLOCK_COLORS: Record<string, string> = {
  c: '#06b6d4',
  a: '#f59e0b',
  p: '#a855f7',
  e: '#10b981',
  r: '#f43f5e',
  b: '#3b82f6',
};

// Bottom row last; '.' is empty.
const STACK = ['....bb....', 'r..bbe...a', 'rr.ccee.aa', 'rpcccepaab', 'ppprreeabb', 'cpprrbbabb'];

function Block({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  const k = s * 0.16;
  return (
    <g>
      <rect x={x} y={y} width={s} height={s} fill={color} />
      <polygon points={`${x},${y} ${x + s},${y} ${x + s - k},${y + k} ${x + k},${y + k} ${x + k},${y + s - k} ${x},${y + s}`} fill="#fff" opacity="0.28" />
      <polygon points={`${x + s},${y} ${x + s},${y + s} ${x},${y + s} ${x + k},${y + s - k} ${x + s - k},${y + s - k} ${x + s - k},${y + k}`} fill="#000" opacity="0.28" />
    </g>
  );
}

function BlockDropArt() {
  const s = 56;
  const cols = 10;
  const rows = 10;
  const left = 1100 - (cols * s) / 2;
  // Clear of the rail that covers the stage floor.
  const top = 100;
  const landRow = rows - STACK.length + 1;
  return (
    <Frame label="Falling-block well with a piece about to lock" bg="#05070d">
      <defs>
        <pattern id="ha-well" x={left} y={top} width={s} height={s} patternUnits="userSpaceOnUse">
          <path d={`M${s} 0 L0 0 0 ${s}`} fill="none" stroke="#1e293b" strokeWidth="2" />
        </pattern>
      </defs>
      <rect x={left - 18} y={top - 18} width={cols * s + 36} height={rows * s + 36} rx="22" fill="#0b1120" stroke="#334155" strokeWidth="3" />
      <rect x={left} y={top} width={cols * s} height={rows * s} fill="url(#ha-well)" />
      {STACK.flatMap((row, j) =>
        row.split('').map((ch, i) =>
          ch === '.' ? null : (
            <Block key={`${i}-${j}`} x={left + i * s} y={top + (rows - STACK.length + j) * s} s={s} color={BLOCK_COLORS[ch]} />
          )
        )
      )}
      {/* Ghost of the falling T where it will land */}
      <g fill="none" stroke="#c4b5fd" strokeOpacity="0.6" strokeWidth="3" strokeDasharray="10 8">
        <rect x={left + 6 * s + 4} y={top + landRow * s + 4} width={s * 3 - 8} height={s - 8} rx="4" />
        <rect x={left + 7 * s + 4} y={top + (landRow + 1) * s + 4} width={s - 8} height={s - 8} rx="4" />
      </g>
      {/* Falling T piece */}
      <g>
        <animateTransform attributeName="transform" type="translate" values={`0 0; 0 ${s}; 0 ${s}; 0 0`} keyTimes="0;0.4;0.9;1" dur="2.6s" repeatCount="indefinite" />
        <Block x={left + 6 * s} y={top} s={s} color={BLOCK_COLORS.p} />
        <Block x={left + 7 * s} y={top} s={s} color={BLOCK_COLORS.p} />
        <Block x={left + 8 * s} y={top} s={s} color={BLOCK_COLORS.p} />
        <Block x={left + 7 * s} y={top + s} s={s} color={BLOCK_COLORS.p} />
      </g>
    </Frame>
  );
}

const HERO_ART: Record<string, () => ReactElement> = {
  chess: ChessArt,
  billiards: BilliardsArt,
  spaceinvaders: SpaceInvadersArt,
  tankbattle: TankArt,
  '2048': Art2048,
  wordle: WordleArt,
  flappybird: FlappyArt,
  blockdrop: BlockDropArt,
};

export function hasHeroArt(id: string) {
  return id in HERO_ART;
}

/** Full-bleed stage illustration for a featured game; render inside a sized, positioned box. */
export function HeroArt({ id }: { id: string }) {
  const Art = HERO_ART[id];
  return Art ? <Art /> : null;
}
