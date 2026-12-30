'use client';

import { Goat, Citrus, Coconut, Lotus, Packet } from '@/components/tet/Art';
import type { ReactNode } from 'react';

interface GameVisualGraphicProps {
  id: string;
  className?: string;
}

/* ── Notebook doodles ─────────────────────────────────────────────────
   Every preview is drawn like a doodle in the back of a school notebook: ballpoint-ink
   outlines, the teacher's red pen for scores and hits, graphite for the quiet parts and
   colored pencils for fills. The ground is transparent, so a doodle sits on whatever sheet
   or sticky note holds it. Colors are literal values of the globals.css tokens (SVG
   presentation attributes cannot read CSS variables). All art is authored on a 192×112
   plate and keeps its subject inside x 12–180 so a `slice` crop never cuts it. */

const INK = '#26379a';
const PEN = '#cf2f46';
const LEAD = '#5d5c66';
const SOFT = '#aeacb9';
const RULE = '#bcb3df';
const PAPER = '#fffef9';
const SHADE = '#e7e3d7';
const HL = '#ffe066';
const PINK = '#ffc4d1';
const SKY = '#c4dcf7';
const ORANGE = '#e0653a';
const ORANGE_L = '#fccfb8';
const GREEN = '#3a9659';
const GREEN_L = '#bde3c6';
const BLUE = '#2d79b8';
const BLUE_L = '#c3daf1';
const PURPLE = '#a04ab3';
const PURPLE_L = '#e8cdef';
const GOLD = '#c9890f';
const GOLD_L = '#f4dc9c';

const LOOP = 'indefinite';

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Pencil shading: parallel "/" strokes filling a box. */
function hatch(x: number, y: number, w: number, h: number, gap = 3.5): string {
  let d = '';
  for (let k = gap; k < w + h; k += gap) {
    const u0 = Math.max(0, k - h);
    const u1 = Math.min(w, k);
    d += `M${r1(x + u0)} ${r1(y + k - u0)}L${r1(x + u1)} ${r1(y + k - u1)}`;
  }
  return d;
}

/** A box drawn freehand: the corners sit a hair off square. */
function box(x: number, y: number, w: number, h: number, j = 0.6): string {
  return `M${r1(x + j)} ${r1(y)}L${r1(x + w)} ${r1(y + j)}L${r1(x + w - j)} ${r1(y + h)}L${r1(x)} ${r1(y + h - j)}Z`;
}

/** Grid lines for a cols × rows table of square cells. */
function gridLines(x: number, y: number, cols: number, rows: number, cell: number): string {
  let d = '';
  for (let c = 1; c < cols; c++) d += `M${r1(x + c * cell)} ${y}V${r1(y + rows * cell)}`;
  for (let r = 1; r < rows; r++) d += `M${x} ${r1(y + r * cell)}H${r1(x + cols * cell)}`;
  return d;
}

/** An n-point star or burst centred on (cx, cy). */
function burst(cx: number, cy: number, outer: number, inner: number, points = 8): string {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const a = (Math.PI * i) / points - Math.PI / 2;
    const rad = i % 2 === 0 ? outer : inner;
    d += `${i === 0 ? 'M' : 'L'}${r1(cx + rad * Math.cos(a))} ${r1(cy + rad * Math.sin(a))}`;
  }
  return `${d}Z`;
}

/** Handwritten label (Mali, from the root svg style). */
function T({
  x,
  y,
  size = 10,
  fill = INK,
  anchor = 'middle',
  children,
}: {
  x: number;
  y: number;
  size?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  children: ReactNode;
}) {
  return (
    <text x={x} y={y} fontSize={size} fill={fill} stroke="none" textAnchor={anchor}>
      {children}
    </text>
  );
}

function Cloud({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 8c-4 0-5-6 0-6 1-5 8-6 11-2 3-3 9-1 9 3 4 0 5 5 0 5z"
      stroke={SOFT}
      strokeWidth={1.3 / s}
      fill={PAPER}
      fillOpacity={0.75}
    />
  );
}

/** A yellow pencil lying on the page, pointing along `angle`. */
function Pencil({ x, y, angle = -30, len = 38 }: { x: number; y: number; angle?: number; len?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`} strokeWidth={1.2}>
      <path d={`M-7 -3.5H0V3.5H-7Q-9 3.5-9 0Q-9-3.5-7-3.5Z`} fill={PINK} />
      <path d={`M0 -3.5H${len}V3.5H0Z`} fill={HL} />
      <path d={`M2 0H${len - 2}`} stroke={GOLD} strokeWidth={0.8} />
      <path d={`M${len} -3.5L${len + 9} 0L${len} 3.5Z`} fill={GOLD_L} />
      <path d={`M${len + 6} -1.2L${len + 9} 0L${len + 6} 1.2Z`} fill={LEAD} stroke="none" />
    </g>
  );
}

/** A small heart centred on (0, 0), about 10 wide. */
const HEART = 'M0 5C-7 0-6-6-2.5-5.5C-1-5.2 0-4 0-3C0-4 1-5.2 2.5-5.5C6-6 7 0 0 5Z';

/* ── 1. Flappy Bird ───────────────────────────────────────────────── */

const FLAPPY_PIPE_SHADE = hatch(136, -4, 8, 30, 3) + hatch(136, 82, 8, 18, 3);
const FLAPPY_GRASS = Array.from({ length: 30 }, (_, i) => `M${-7 + i * 7} 106l3-3`).join('');

function FlappyArt() {
  return (
    <>
      <Cloud x={16} y={20} />
      <Cloud x={52} y={8} s={0.7} />
      <Cloud x={158} y={46} s={0.7} />
      <g fill={GREEN_L}>
        <path d={box(122, -4, 22, 32)} />
        <path d={box(118, 26, 30, 10)} />
        <path d={box(118, 72, 30, 10)} />
        <path d={box(122, 82, 22, 18)} />
      </g>
      <path d={FLAPPY_PIPE_SHADE} stroke={GREEN} strokeWidth={0.9} />
      <path d="M8 76Q22 50 36 63T56 60" stroke={SOFT} strokeWidth={1.2} strokeDasharray="3 4" />
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 -5;0 0;0 3;0 0" dur="1.3s" repeatCount={LOOP} />
        <g transform="rotate(-8 66 54)">
          <ellipse cx={66} cy={54} rx={13} ry={10.5} fill={HL} strokeWidth={1.7} />
          <path d="M57 59c4 4 11 4.5 16 1" stroke={GOLD} strokeWidth={1} />
          <ellipse cx={59} cy={55} rx={6.5} ry={4} fill={PAPER} strokeWidth={1.4}>
            <animateTransform attributeName="transform" type="rotate" values="-20 64 54;18 64 54;-20 64 54" dur="0.42s" repeatCount={LOOP} />
          </ellipse>
          <circle cx={71.5} cy={50} r={4} fill={PAPER} strokeWidth={1.3} />
          <circle cx={73} cy={50.5} r={1.6} fill={INK} stroke="none" />
          <path d="M77.5 53.5l9 2.4-9 3.4z" fill={ORANGE} strokeWidth={1.3} />
          <ellipse cx={70} cy={57.5} rx={2.4} ry={1.4} fill={PINK} stroke="none" />
        </g>
      </g>
      <rect x={-2} y={100} width={196} height={14} fill={GREEN_L} stroke="none" />
      <path d="M-2 100H194" strokeWidth={1.6} />
      <path d={FLAPPY_GRASS} stroke={GREEN} strokeWidth={1}>
        <animateTransform attributeName="transform" type="translate" values="0 0;-7 0" dur="0.35s" repeatCount={LOOP} />
      </path>
      <T x={96} y={21} size={15} fill={PEN}>
        12
      </T>
    </>
  );
}

/* ── 2. T-Rex Runner ──────────────────────────────────────────────── */

const TREX_BODY =
  'M14 70Q30 63 40 56Q47 47 52 40Q56 32 66 32L78 34Q82 35 82 40V44L71 45V47H80Q80 52 74 52H64Q60 54 62 60Q64 72 54 76H44Q38 76 34 72Q24 72 14 70Z';
const SUN_RAYS = Array.from({ length: 8 }, (_, i) => {
  const a = (Math.PI / 4) * i;
  return `M${r1(164 + 10.5 * Math.cos(a))} ${r1(22 + 10.5 * Math.sin(a))}L${r1(164 + 14 * Math.cos(a))} ${r1(22 + 14 * Math.sin(a))}`;
}).join('');

function TrexArt() {
  return (
    <>
      <circle cx={164} cy={22} r={7.5} fill={HL} stroke={GOLD} strokeWidth={1.3} />
      <path d={SUN_RAYS} stroke={GOLD} strokeWidth={1.3} />
      <Cloud x={96} y={16} s={0.9} />
      <path d="M6 91H186" strokeWidth={1.6} />
      <path d="M6 97H186" stroke={LEAD} strokeWidth={1.3} strokeDasharray="2 9 5 12">
        <animate attributeName="stroke-dashoffset" values="0;28" dur="0.6s" repeatCount={LOOP} />
      </path>
      <path d="M14 104H180" stroke={SOFT} strokeWidth={1.2} strokeDasharray="7 13">
        <animate attributeName="stroke-dashoffset" values="0;20" dur="0.45s" repeatCount={LOOP} />
      </path>
      <g fill={GREEN_L}>
        <path d="M132 91V74H127Q124 74 124 71V64Q124 61 126.5 61Q129 61 129 64V69H132V60Q132 55 137 55Q142 55 142 60V71H146V66Q146 63 148.5 63Q151 63 151 66V73Q151 76 148 76H142V91Z" />
        <path d="M162 91V80Q162 76 165.5 76Q169 76 169 80V91Z" />
      </g>
      <path d="M169 85h3v-4" />
      <path d="M135 62h2M138 68h2M135 77h2M138 85h2M126 66h1.5M148 69h1.5M164 82h1.5" stroke={GREEN} strokeWidth={1} />
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 -1.2;0 0" dur="0.34s" repeatCount={LOOP} />
        <g strokeWidth={2.2}>
          <path d="M42 75L40 89H46">
            <animateTransform attributeName="transform" type="rotate" values="12 42 75;-12 42 75;12 42 75" dur="0.34s" repeatCount={LOOP} />
          </path>
          <path d="M54 75L56 89H62">
            <animateTransform attributeName="transform" type="rotate" values="-12 54 75;12 54 75;-12 54 75" dur="0.34s" repeatCount={LOOP} />
          </path>
        </g>
        <path d={TREX_BODY} fill="#e7e4f0" strokeWidth={1.7} />
        <path d="M38 66l4-5M44 67l4-6M50 69l4-6" stroke={SOFT} strokeWidth={1} />
        <circle cx={72.5} cy={38.5} r={1.8} fill={INK} stroke="none" />
        <path d="M69.5 35.2l5.5-1.2" strokeWidth={1.2} />
        <path d="M73 45l1 1.6 1-1.6 1 1.6 1-1.6" strokeWidth={0.9} />
        <path d="M61 61q5 0 7 4m0 0l2 .5" strokeWidth={1.4} />
      </g>
      <T x={18} y={20} size={11} fill={PEN} anchor="start">
        00412
      </T>
      <T x={18} y={30} size={7} fill={LEAD} anchor="start">
        HI 01280
      </T>
    </>
  );
}

/* ── 3. 2048 ──────────────────────────────────────────────────────── */

const TILES_2048 = [
  [2, 0, 4, 0],
  [0, 8, 16, 4],
  [2, 32, 128, 8],
  [4, 64, 256, 2048],
];
const TILE_FILL_2048: Record<number, string> = {
  2: PAPER,
  4: '#fff3c4',
  8: ORANGE_L,
  16: '#f9b596',
  32: PINK,
  64: '#f59aab',
  128: HL,
  256: '#ffd23f',
  2048: HL,
};

function Art2048() {
  return (
    <>
      <rect x={49} y={9} width={94} height={94} rx={7} fill={SHADE} strokeWidth={1.7} />
      {TILES_2048.flatMap((row, r) =>
        row.map((v, c) => {
          const x = 53 + 22.5 * c;
          const y = 13 + 22.5 * r;
          if (!v) {
            return <rect key={`${r}-${c}`} x={x} y={y} width={18.5} height={18.5} rx={3} stroke={SOFT} strokeWidth={0.8} strokeDasharray="2 2" />;
          }
          if (v === 2048) return null;
          const digits = String(v).length;
          return (
            <g key={`${r}-${c}`}>
              <path d={box(x, y, 18.5, 18.5, 0.5)} fill={TILE_FILL_2048[v]} strokeWidth={1.2} />
              <T x={x + 9.25} y={y + (digits > 2 ? 12 : 13)} size={digits > 2 ? 8 : digits > 1 ? 10 : 11}>
                {v}
              </T>
            </g>
          );
        })
      )}
      <g transform="translate(129.75 89.75)">
        <g>
          <animateTransform attributeName="transform" type="scale" values="1;1.12;1" dur="1.6s" repeatCount={LOOP} />
          <path d={box(-9.25, -9.25, 18.5, 18.5, 0.5)} fill={HL} strokeWidth={1.4} />
          <T x={0} y={2.4} size={6.6} fill={PEN}>
            2048
          </T>
        </g>
        <path d="M-12-6C-10-14 10-15 13-5C16 6 4 14-6 12C-14 10-15 0-10-8" stroke={PEN} strokeWidth={1.5} />
      </g>
      <path d="M16 70C24 58 34 58 40 64M35.5 59.5l5 4.6-6.5 1.6" stroke={LEAD} strokeWidth={1.4} />
      <T x={27} y={82} size={8} fill={LEAD}>
        swipe
      </T>
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 6;0 -3" dur="1.6s" repeatCount={LOOP} />
        <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.2;0.7;1" dur="1.6s" repeatCount={LOOP} />
        <T x={165} y={44} size={11} fill={PEN}>
          +256
        </T>
      </g>
    </>
  );
}

/* ── 4. Chess ─────────────────────────────────────────────────────── */

const CHESS_T = [0, 0.21, 0.45, 0.71, 1];
function chessPoint(col: number, row: number): [number, number] {
  const t = CHESS_T[row];
  const top = 58 + 15.2 * col;
  const bottom = 30 + 26.4 * col;
  return [r1(top + (bottom - top) * t), r1(30 + 70 * t)];
}
const CHESS_CELLS = Array.from({ length: 20 }, (_, i) => {
  const r = Math.floor(i / 5);
  const c = i % 5;
  const pts = [chessPoint(c, r), chessPoint(c + 1, r), chessPoint(c + 1, r + 1), chessPoint(c, r + 1)];
  return { d: `M${pts.map((p) => p.join(' ')).join('L')}Z`, dark: (r + c) % 2 === 1 };
});

const PAWN = 'M-6.5 0H6.5Q6.5-3 4-3.5Q2.5-6 2.5-9.5H3.8V-11H2.2A3.8 3.8 0 1 0-2.2-11H-3.8V-9.5H-2.5Q-2.5-6-4-3.5Q-6.5-3-6.5 0Z';
const KING = 'M-8 0H8Q8-3.5 5-4L3.5-14H5V-16.5H-5V-14H-3.5L-5-4Q-8-3.5-8 0Z';
const KNIGHT =
  'M-7 0H7Q7-3 4.5-3.5Q6-10 4-15Q1-20-3-20L-4-23L-6-19Q-9-16-9-12L-8-9Q-6-8-4-10Q-3-8-5-6Q-6-4.5-6-3.5Q-7-3-7 0Z';
const ROOK = 'M-6 0H6Q6-2.5 4-3V-11H5.5V-15H3V-13H1V-15H-1V-13H-3V-15H-5.5V-11H-4V-3Q-6-2.5-6 0Z';

function Piece({ d, x, y, s, dark = false, children }: { d: string; x: number; y: number; s: number; dark?: boolean; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} strokeWidth={1.3 / s}>
      <ellipse cx={0} cy={0.5} rx={8} ry={2} fill={INK} fillOpacity={0.14} stroke="none" />
      <path d={d} fill={dark ? INK : PAPER} />
      {children}
    </g>
  );
}

function ChessArt() {
  return (
    <>
      <path d="M30 100H162V105H30Z" fill={SHADE} strokeWidth={1.4} />
      {CHESS_CELLS.map((cell, i) => (
        <path key={i} d={cell.d} fill={cell.dark ? BLUE_L : PAPER} strokeWidth={0.9} />
      ))}
      <path d="M58 30H134L162 100H30Z" strokeWidth={1.6} />
      <Piece d={ROOK} x={129} y={40} s={0.85} dark />
      <Piece d={KING} x={96} y={58} s={1.3}>
        <path d="M0-17V-24M-3-21H3" />
      </Piece>
      <Piece d={PAWN} x={118} y={75} s={1.15} />
      <Piece d={KNIGHT} x={71} y={95} s={1.25} dark>
        <circle cx={-3} cy={-15} r={1} fill={PAPER} stroke="none" />
      </Piece>
      <path d="M71 80L76.5 57L88 56" stroke={PEN} strokeWidth={2} pathLength={1} strokeDasharray="1">
        <animate attributeName="stroke-dashoffset" values="1;0;0;1" keyTimes="0;0.4;0.85;1" dur="2.6s" repeatCount={LOOP} />
      </path>
      <path d="M84 52.5l4.5 3.5-4.5 3.2" stroke={PEN} strokeWidth={2}>
        <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.38;0.42;0.85;1" dur="2.6s" repeatCount={LOOP} />
      </path>
      <T x={34} y={24} size={11} fill={PEN}>
        check!
      </T>
      <path d="M20 27q14 3 28-1" stroke={PEN} strokeWidth={1.2} />
    </>
  );
}

/* ── 5. Monopoly ──────────────────────────────────────────────────── */

const MONO_TOP = [PURPLE, PURPLE, '', ORANGE, ORANGE, '', PEN, PEN];
const MONO_BOTTOM = [GREEN, GREEN, '', BLUE, BLUE, '', GOLD, GOLD];
const MONO_TICKS =
  Array.from({ length: 7 }, (_, k) => `M${48 + 12 * (k + 1)} 8V24M${48 + 12 * (k + 1)} 88V104`).join('') +
  Array.from({ length: 4 }, (_, k) => `M30 ${r1(24 + 12.8 * (k + 1))}H48M144 ${r1(24 + 12.8 * (k + 1))}H162`).join('');

function Die({ x, y, rot, pips }: { x: number; y: number; rot: number; pips: [number, number][] }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g>
        <animateTransform attributeName="transform" type="rotate" values={`${rot};${rot + 22};${rot}`} dur="1.8s" repeatCount={LOOP} />
        <rect x={-8} y={-8} width={16} height={16} rx={3.5} fill={PAPER} strokeWidth={1.4} />
        {pips.map(([px, py], i) => (
          <circle key={i} cx={px} cy={py} r={1.5} fill={INK} stroke="none" />
        ))}
      </g>
    </g>
  );
}

function MonopolyArt() {
  return (
    <>
      <rect x={30} y={8} width={132} height={96} rx={3} fill={PAPER} strokeWidth={1.6} />
      <rect x={48} y={24} width={96} height={64} fill="#e8f3de" strokeWidth={1.2} />
      <path d={MONO_TICKS} strokeWidth={0.9} />
      {MONO_TOP.map((c, k) =>
        c ? <rect key={`t${k}`} x={48 + 12 * k + 1} y={20} width={10} height={3.4} fill={c} stroke="none" /> : null
      )}
      {MONO_BOTTOM.map((c, k) =>
        c ? <rect key={`b${k}`} x={48 + 12 * k + 1} y={88.6} width={10} height={3.4} fill={c} stroke="none" /> : null
      )}
      <path d="M34 11V21M38 11V21M42 11V21M46 11V21" stroke={LEAD} strokeWidth={0.9} />
      <T x={153} y={21} size={10} fill={PEN}>
        ?
      </T>
      <T x={153} y={100} size={7.5} fill={PEN}>
        GO
      </T>
      <path d="M160 93h-12m3-2.5l-3 2.5 3 2.5" stroke={PEN} strokeWidth={1.1} />
      <path d="M36 98l4-4 4 4-1 3h-6z" fill={HL} strokeWidth={1} />
      <Die x={84} y={52} rot={-12} pips={[[-3.5, -3.5], [3.5, -3.5], [0, 0], [-3.5, 3.5], [3.5, 3.5]]} />
      <Die x={106} y={60} rot={14} pips={[[-3.5, -3.5], [0, 0], [3.5, 3.5]]} />
      <path d="M118 44l5-5 5 5v6h-10z" fill={GREEN_L} strokeWidth={1.2} />
      <path d="M58 70h12l2-4h-16z M58 70v9h14v-9" fill={PINK} strokeWidth={1.2} />
      <path d="M62 79v-4h4v4" strokeWidth={1} />
      <T x={127} y={78} size={9} fill={PEN}>
        $200
      </T>
    </>
  );
}

/* ── 6. Caro ──────────────────────────────────────────────────────── */

const CARO_GRID = gridLines(36, 14, 10, 7, 12);
const CARO_X: [number, number][] = [[2, 5], [3, 4], [4, 3], [5, 2], [6, 1], [5, 5], [1, 2], [8, 4]];
const CARO_O: [number, number][] = [[3, 5], [5, 4], [4, 2], [6, 3], [7, 2], [2, 3], [7, 5]];
const cc = (c: number, r: number): [number, number] => [36 + 12 * c + 6, 14 + 12 * r + 6];

function CaroArt() {
  return (
    <>
      <path d={CARO_GRID} stroke={RULE} strokeWidth={0.8} />
      <rect x={36} y={14} width={120} height={84} stroke={RULE} strokeWidth={0.8} />
      {CARO_X.map(([c, r]) => {
        const [x, y] = cc(c, r);
        return <path key={`x${c}${r}`} d={`M${x - 3.5} ${y - 3.5}L${x + 3.5} ${y + 3.5}M${x + 3.5} ${y - 3.5}L${x - 3.5} ${y + 3.5}`} strokeWidth={1.9} />;
      })}
      {CARO_O.map(([c, r]) => {
        const [x, y] = cc(c, r);
        return <circle key={`o${c}${r}`} cx={x} cy={y} r={3.8} stroke={PEN} strokeWidth={1.8} />;
      })}
      <path d="M61 85L119 27" stroke={PEN} strokeWidth={2.2} pathLength={1} strokeDasharray="1">
        <animate attributeName="stroke-dashoffset" values="1;0;0;1" keyTimes="0;0.35;0.9;1" dur="3s" repeatCount={LOOP} />
      </path>
      <T x={166} y={30} size={10} fill={PEN}>
        5!
      </T>
    </>
  );
}

/* ── 7. Battleship ────────────────────────────────────────────────── */

const SEA_GRID = gridLines(44, 22, 9, 6, 11);
const SHIP_HATCH = hatch(56.5, 34.5, 41, 8, 3) + hatch(122.5, 45.5, 8, 30, 3) + hatch(67.5, 67.5, 19, 8, 3);
const sea = (c: number, r: number): [number, number] => [44 + 11 * c + 5.5, 22 + 11 * r + 5.5];

function BattleshipArt() {
  const hits: [number, number][] = [[2, 1], [3, 1], [7, 3]];
  const misses: [number, number][] = [[5, 0], [0, 3], [6, 5], [8, 1], [4, 4]];
  return (
    <>
      {'ABCDEFGHI'.split('').map((ch, c) => (
        <T key={ch} x={44 + 11 * c + 5.5} y={18} size={6.5} fill={LEAD}>
          {ch}
        </T>
      ))}
      {[1, 2, 3, 4, 5, 6].map((n, r) => (
        <T key={n} x={39} y={22 + 11 * r + 8} size={6.5} fill={LEAD} anchor="end">
          {n}
        </T>
      ))}
      <path d={SEA_GRID} stroke={RULE} strokeWidth={0.8} />
      <rect x={44} y={22} width={99} height={66} strokeWidth={1.3} />
      <g fill={BLUE_L} strokeWidth={1.3}>
        <rect x={56.5} y={34.5} width={41} height={8} rx={4} />
        <rect x={122.5} y={45.5} width={8} height={30} rx={4} />
        <rect x={67.5} y={67.5} width={19} height={8} rx={4} />
      </g>
      <path d={SHIP_HATCH} stroke={BLUE} strokeWidth={0.7} />
      <path d="M64 71.5H90" stroke={PEN} strokeWidth={1.6} />
      {hits.map(([c, r]) => {
        const [x, y] = sea(c, r);
        return <path key={`h${c}${r}`} d={`M${x - 3} ${y - 3}L${x + 3} ${y + 3}M${x + 3} ${y - 3}L${x - 3} ${y + 3}`} stroke={PEN} strokeWidth={1.9} />;
      })}
      {misses.map(([c, r]) => {
        const [x, y] = sea(c, r);
        return <circle key={`m${c}${r}`} cx={x} cy={y} r={1.8} stroke={LEAD} strokeWidth={1.1} />;
      })}
      <g stroke={PEN} strokeWidth={1.3}>
        <circle cx={104.5} cy={60.5} r={4}>
          <animate attributeName="r" values="3.4;5.2;3.4" dur="1.2s" repeatCount={LOOP} />
        </circle>
        <path d="M104.5 53v3M104.5 65v3M97 60.5h3M109 60.5h3" />
      </g>
      <path d="M152 30q6-6 12 0t12 0M152 38q6-6 12 0t12 0" stroke={SOFT} strokeWidth={1.2} />
      <T x={164} y={60} size={9} fill={PEN}>
        3 hits
      </T>
    </>
  );
}

/* ── 8. Wordle ────────────────────────────────────────────────────── */

const WORDLE_ROWS: { word: string; marks: string }[] = [
  { word: 'CRANE', marks: '-yy-y' },
  { word: 'PEARS', marks: 'gyyy-' },
  { word: 'PAPER', marks: 'ggggg' },
];
const WORDLE_FILL: Record<string, string> = { '-': '#dcdae2', y: HL, g: '#a3d9a0' };

function WordleArt() {
  return (
    <>
      {WORDLE_ROWS.map((row, r) =>
        row.word.split('').map((ch, i) => {
          const x = 47.5 + 20 * i;
          const y = 16 + 21 * r;
          return (
            <g key={`${r}-${i}`}>
              <path d={box(x, y, 17, 17, 0.5)} fill={WORDLE_FILL[row.marks[i]]} strokeWidth={1.2} />
              <T x={x + 8.5} y={y + 12.6} size={11}>
                {ch}
              </T>
            </g>
          );
        })
      )}
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={47.5 + 20 * i} y={79} width={17} height={17} rx={1} stroke={SOFT} strokeWidth={0.9} strokeDasharray="2.5 2" />
      ))}
      <path d="M56 82.5V92.5" stroke={PEN} strokeWidth={1.4}>
        <animate attributeName="opacity" values="1;0;1" dur="1s" calcMode="discrete" repeatCount={LOOP} />
      </path>
      <path d="M152 66l4 4.5 9-11" stroke={PEN} strokeWidth={2} />
      <T x={166} y={84} size={9} fill={PEN}>
        3/6
      </T>
    </>
  );
}

/* ── 9. Minesweeper ───────────────────────────────────────────────── */

const MINE_BOARD = ['cc1..1ccc', 'c21..1Fcc', 'c1...12cc', 'F1.1111cc', 'c1.1F1.1c'];
const MINE_COVERED = MINE_BOARD.flatMap((row, r) =>
  row.split('').flatMap((ch, c) => (ch === 'c' || ch === 'F' ? [[c, r] as [number, number]] : []))
);
const MINE_SHADE = MINE_COVERED.map(([c, r]) => hatch(42 + 12 * c + 1, 28 + 12 * r + 1, 10, 10, 3)).join('');
const MINE_DIGIT: Record<string, string> = { '1': BLUE, '2': GREEN, '3': PEN };

function MinesweeperArt() {
  return (
    <>
      {MINE_COVERED.map(([c, r]) => (
        <rect key={`c${c}${r}`} x={42 + 12 * c} y={28 + 12 * r} width={12} height={12} fill={SHADE} stroke="none" />
      ))}
      <path d={MINE_SHADE} stroke={LEAD} strokeWidth={0.6} strokeOpacity={0.45} />
      <path d={gridLines(42, 28, 9, 5, 12)} stroke={RULE} strokeWidth={0.8} />
      <rect x={42} y={28} width={108} height={60} strokeWidth={1.4} />
      {MINE_BOARD.flatMap((row, r) =>
        row.split('').map((ch, c) => {
          const x = 42 + 12 * c + 6;
          const y = 28 + 12 * r + 6;
          if (MINE_DIGIT[ch]) {
            return (
              <T key={`${r}-${c}`} x={x} y={y + 3.2} size={9} fill={MINE_DIGIT[ch]}>
                {ch}
              </T>
            );
          }
          if (ch === 'F') {
            return (
              <g key={`${r}-${c}`} strokeWidth={1.1}>
                <path d={`M${x - 1.5} ${y + 4}V${y - 4.5}M${x - 4} ${y + 4}H${x + 2}`} />
                <path d={`M${x - 1.5} ${y - 4.5}L${x + 4} ${y - 2.3}L${x - 1.5} ${y}Z`} fill={PEN} stroke={PEN} strokeWidth={0.8}>
                  <animate
                    attributeName="d"
                    values={`M${x - 1.5} ${y - 4.5}L${x + 4} ${y - 2.3}L${x - 1.5} ${y}Z;M${x - 1.5} ${y - 4.5}L${x + 3.4} ${y - 1.6}L${x - 1.5} ${y}Z;M${x - 1.5} ${y - 4.5}L${x + 4} ${y - 2.3}L${x - 1.5} ${y}Z`}
                    dur="0.9s"
                    repeatCount={LOOP}
                  />
                </path>
              </g>
            );
          }
          return null;
        })
      )}
      <T x={46} y={20} size={9} fill={PEN} anchor="start">
        007
      </T>
      <T x={146} y={20} size={9} fill={PEN} anchor="end">
        041
      </T>
      <circle cx={96} cy={15} r={6.5} fill={HL} strokeWidth={1.3} />
      <circle cx={93.8} cy={13.6} r={0.9} fill={INK} stroke="none" />
      <circle cx={98.2} cy={13.6} r={0.9} fill={INK} stroke="none" />
      <path d="M93 16.8q3 2.6 6 0" strokeWidth={1.1} />
      <g transform="translate(166 66)">
        <circle cx={0} cy={0} r={5} fill={INK} />
        <path d="M0-8V8M-8 0H8M-5.6-5.6L5.6 5.6M5.6-5.6L-5.6 5.6" strokeWidth={1.4} />
        <circle cx={-1.6} cy={-1.6} r={1.2} fill={PAPER} stroke="none" />
        <circle cx={0} cy={0} r={10.5} stroke={PEN} strokeWidth={1.4} strokeDasharray="3 2.5" />
      </g>
    </>
  );
}

/* ── 10. Sudoku ───────────────────────────────────────────────────── */

const SUDOKU_GIVEN = [
  '53..7....',
  '6..195...',
  '.98....6.',
  '8...6...3',
  '4..8.3..1',
  '7...2...6',
  '.6....28.',
  '...419..5',
  '....8..79',
];
const SUDOKU_PEN: [number, number, string][] = [
  [0, 2, '4'],
  [1, 1, '7'],
  [1, 2, '2'],
  [2, 0, '1'],
  [3, 1, '5'],
  [4, 1, '2'],
  [5, 1, '1'],
  [6, 0, '9'],
];
const SUDOKU_X = 52.8;
const SUDOKU_Y = 12.8;
const SUDOKU_CELL = 9.6;
const SUDOKU_BOXES = `M${r1(SUDOKU_X + 3 * SUDOKU_CELL)} ${SUDOKU_Y}V${r1(SUDOKU_Y + 9 * SUDOKU_CELL)}M${r1(SUDOKU_X + 6 * SUDOKU_CELL)} ${SUDOKU_Y}V${r1(
  SUDOKU_Y + 9 * SUDOKU_CELL
)}M${SUDOKU_X} ${r1(SUDOKU_Y + 3 * SUDOKU_CELL)}H${r1(SUDOKU_X + 9 * SUDOKU_CELL)}M${SUDOKU_X} ${r1(SUDOKU_Y + 6 * SUDOKU_CELL)}H${r1(SUDOKU_X + 9 * SUDOKU_CELL)}`;

function SudokuArt() {
  const at = (r: number, c: number): [number, number] => [SUDOKU_X + c * SUDOKU_CELL + SUDOKU_CELL / 2, SUDOKU_Y + r * SUDOKU_CELL + SUDOKU_CELL / 2];
  return (
    <>
      <rect x={SUDOKU_X} y={SUDOKU_Y} width={9 * SUDOKU_CELL} height={9 * SUDOKU_CELL} fill={PAPER} stroke="none" />
      <rect x={SUDOKU_X + 3 * SUDOKU_CELL} y={SUDOKU_Y + 2 * SUDOKU_CELL} width={SUDOKU_CELL} height={SUDOKU_CELL} fill={HL} stroke="none" />
      <path d={gridLines(SUDOKU_X, SUDOKU_Y, 9, 9, SUDOKU_CELL)} stroke={RULE} strokeWidth={0.7} />
      <path d={SUDOKU_BOXES} strokeWidth={1.4} />
      <rect x={SUDOKU_X} y={SUDOKU_Y} width={9 * SUDOKU_CELL} height={9 * SUDOKU_CELL} strokeWidth={1.7} />
      {SUDOKU_GIVEN.flatMap((row, r) =>
        row.split('').map((ch, c) => {
          if (ch === '.') return null;
          const [x, y] = at(r, c);
          return (
            <T key={`${r}-${c}`} x={x} y={y + 2.6} size={7.2}>
              {ch}
            </T>
          );
        })
      )}
      {SUDOKU_PEN.map(([r, c, ch]) => {
        const [x, y] = at(r, c);
        return (
          <T key={`p${r}-${c}`} x={x} y={y + 2.6} size={7.2} fill={PEN}>
            {ch}
          </T>
        );
      })}
      <g>
        <animate attributeName="opacity" values="0;0;1;1" keyTimes="0;0.45;0.55;1" dur="2.4s" repeatCount={LOOP} />
        <T x={at(2, 3)[0]} y={at(2, 3)[1] + 2.6} size={7.2} fill={PEN}>
          3
        </T>
      </g>
      <Pencil x={150} y={96} angle={-62} len={30} />
      <T x={26} y={30} size={9} fill={PEN}>
        04:12
      </T>
      <T x={26} y={40} size={6.5} fill={LEAD}>
        no mistakes
      </T>
    </>
  );
}

/* ── 11. Aim Trainer ──────────────────────────────────────────────── */

function Target({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g strokeWidth={1.3}>
      <circle cx={x} cy={y} r={r} fill={PAPER} />
      <circle cx={x} cy={y} r={r * 0.72} fill={PINK} />
      <circle cx={x} cy={y} r={r * 0.45} fill={PAPER} />
      <circle cx={x} cy={y} r={r * 0.2} fill={PEN} />
    </g>
  );
}

function AimArt() {
  return (
    <>
      <Target x={118} y={58} r={26} />
      <Target x={44} y={84} r={8} />
      <Target x={168} y={22} r={6} />
      <path d="M112 52l2.5 2.5M114.5 52L112 54.5M122 61l2.5 2.5M124.5 61L122 63.5" strokeWidth={1.2} />
      <g>
        <animateTransform
          attributeName="transform"
          type="translate"
          values="0 0;48 18;48 18;-26 44;-26 44;0 0"
          keyTimes="0;0.25;0.45;0.65;0.85;1"
          dur="3.2s"
          repeatCount={LOOP}
        />
        <circle cx={70} cy={40} r={8} stroke={INK} strokeWidth={1.4} />
        <path d="M70 29v6M70 45v6M59 40h6M75 40h6" strokeWidth={1.4} />
        <circle cx={70} cy={40} r={1} fill={PEN} stroke="none" />
      </g>
      <g>
        <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.24;0.27;0.43;0.46;1" dur="3.2s" repeatCount={LOOP} />
        <T x={150} y={40} size={11} fill={PEN}>
          +100
        </T>
      </g>
      <T x={16} y={26} size={14} fill={PEN} anchor="start">
        98%
      </T>
      <T x={17} y={36} size={6.5} fill={LEAD} anchor="start">
        accuracy
      </T>
    </>
  );
}

/* ── 12. Word Chain ───────────────────────────────────────────────── */

const CHAIN: { word: string; x: number; y: number; hlFirst?: boolean; hlLast?: boolean }[] = [
  { word: 'WORD', x: 12, y: 16, hlLast: true },
  { word: 'DRAW', x: 70, y: 44, hlFirst: true, hlLast: true },
  { word: 'WAVE', x: 132, y: 16, hlFirst: true, hlLast: true },
];

function WordBubble({ word, x, y, hlFirst, hlLast }: { word: string; x: number; y: number; hlFirst?: boolean; hlLast?: boolean }) {
  const cx = (i: number) => x + 9.5 + 9 * i;
  return (
    <g>
      <path d={box(x, y, 46, 18, 0.7)} fill={PAPER} strokeWidth={1.3} />
      {hlFirst && <rect x={cx(0) - 4.5} y={y + 3.5} width={9} height={11} fill={HL} stroke="none" />}
      {hlLast && <rect x={cx(word.length - 1) - 4.5} y={y + 3.5} width={9} height={11} fill={HL} stroke="none" />}
      {word.split('').map((ch, i) => (
        <T key={i} x={cx(i)} y={y + 13} size={10}>
          {ch}
        </T>
      ))}
    </g>
  );
}

function WordChainArt() {
  return (
    <>
      <g strokeWidth={1.4}>
        <path d="M58 28Q66 34 69.5 46M65.5 43.5l4 3 1-4.8" />
        <path d="M116 50Q126 46 131 31M127 33.5l4-2.8 1.4 4.6" />
      </g>
      {CHAIN.map((b) => (
        <WordBubble key={b.word} {...b} />
      ))}
      <path d="M156 34Q164 62 146 82" strokeWidth={1.4} pathLength={1} strokeDasharray="1">
        <animate attributeName="stroke-dashoffset" values="1;0;0" keyTimes="0;0.3;1" dur="3s" repeatCount={LOOP} />
      </path>
      <g>
        <animate attributeName="opacity" values="0;0;1;1" keyTimes="0;0.3;0.36;1" dur="3s" repeatCount={LOOP} />
        <path d="M147.5 77.5l-1.7 4.6 4.8.6" strokeWidth={1.4} />
        <WordBubble word="EASY" x={102} y={84} hlFirst />
      </g>
      <circle cx={30} cy={84} r={9} stroke={PEN} strokeWidth={1.4} />
      <path d="M28 73.5h4" stroke={PEN} strokeWidth={1.4} />
      <path d="M30 84V78" stroke={PEN} strokeWidth={1.4}>
        <animateTransform attributeName="transform" type="rotate" values="0 30 84;360 30 84" dur="3s" repeatCount={LOOP} />
      </path>
      <T x={46} y={88} size={10} fill={PEN} anchor="start">
        7s
      </T>
    </>
  );
}

/* ── 13. Pikachu (pair matching) ──────────────────────────────────── */

const ICONS: Record<string, { d: string; fill: string }> = {
  bolt: { d: 'M1.5-6L-4 1H-.5L-1.5 6L4-1H.5Z', fill: HL },
  star: { d: burst(0, 0, 6.2, 2.7, 5), fill: GOLD_L },
  heart: { d: HEART, fill: PINK },
  drop: { d: 'M0-6C3-2 5 .5 5 2.5A5 5 0 0 1-5 2.5C-5 .5-3-2 0-6Z', fill: SKY },
  leaf: { d: 'M-5 4C-5-3 0-6 5-5C5 1 1 5-5 4ZM-5 4L2-2', fill: GREEN_L },
  flame: { d: 'M0-6C3-3 5-1 4 2.5C3.5 5 1.5 6 0 6C-2.5 6-4.5 4-4 1C-3.5-1.5-1.5-2-1-4C0-3 .5-2 0-6Z', fill: ORANGE_L },
};
const PAIR_GRID = [
  ['bolt', 'star', 'heart', 'drop', 'bolt', 'leaf'],
  ['flame', 'drop', 'leaf', 'star', 'heart', 'flame'],
  ['heart', 'star', '', '', 'drop', 'leaf'],
];

function PairArt() {
  return (
    <>
      {PAIR_GRID.flatMap((row, r) =>
        row.map((icon, c) => {
          const x = 26 + 24 * c;
          const y = 22 + 26 * r;
          if (!icon) {
            return <rect key={`${r}-${c}`} x={x} y={y} width={20} height={22} rx={3} stroke={SOFT} strokeWidth={0.9} strokeDasharray="2.5 2" />;
          }
          const picked = r === 0 && (c === 0 || c === 4);
          return (
            <g key={`${r}-${c}`}>
              <rect x={x + 2} y={y + 2.5} width={20} height={22} rx={3} fill={SHADE} strokeWidth={0.9} />
              <rect x={x} y={y} width={20} height={22} rx={3} fill={picked ? HL : PAPER} strokeWidth={1.2} />
              <path d={ICONS[icon].d} transform={`translate(${x + 10} ${y + 11}) scale(0.9)`} fill={ICONS[icon].fill} strokeWidth={1.1} />
            </g>
          );
        })
      )}
      <path d="M36 22V13H132V22" stroke={PEN} strokeWidth={1.9} pathLength={1} strokeDasharray="1">
        <animate attributeName="stroke-dashoffset" values="1;0;0;1" keyTimes="0;0.4;0.85;1" dur="2.8s" repeatCount={LOOP} />
      </path>
    </>
  );
}

/* ── 14. 8 Ball Pool ──────────────────────────────────────────────── */

const POOL_BALLS: [number, number, string][] = [
  [120, 56, HL],
  [128.6, 51, BLUE],
  [128.6, 61, PEN],
  [137.2, 46, PURPLE],
  [137.2, 56, INK],
  [137.2, 66, ORANGE],
  [145.8, 41, GREEN],
  [145.8, 51, GOLD],
  [145.8, 61, '#8b3a2a'],
  [145.8, 71, PINK],
];
const POOL_POCKETS: [number, number][] = [[28, 22], [96, 20.5], [164, 22], [28, 90], [96, 91.5], [164, 90]];
const POOL_DOTS = [45, 62, 79, 113, 130, 147].map((x) => `M${x} 17h.01M${x} 95h.01`).join('') + [39, 56, 73].map((y) => `M22 ${y}h.01M170 ${y}h.01`).join('');

function PoolArt() {
  return (
    <>
      <rect x={16} y={12} width={160} height={88} rx={12} fill={GOLD_L} strokeWidth={1.6} />
      <rect x={28} y={22} width={136} height={68} rx={4} fill="#c4e8c9" strokeWidth={1.2} />
      <path d={hatch(28, 22, 136, 68, 7)} stroke={GREEN} strokeWidth={0.5} strokeOpacity={0.35} />
      <path d={POOL_DOTS} stroke={INK} strokeWidth={1.8} />
      {POOL_POCKETS.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={4.6} fill={INK} />
      ))}
      <path d="M71 56H112" stroke={PEN} strokeWidth={1.3} strokeDasharray="3 3" />
      {POOL_BALLS.map(([x, y, c]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={4.6} fill={c} strokeWidth={1.1} />
          {c === INK ? (
            <circle cx={x} cy={y} r={1.9} fill={PAPER} stroke="none" />
          ) : (
            <circle cx={x - 1.4} cy={y - 1.5} r={1.2} fill={PAPER} fillOpacity={0.85} stroke="none" />
          )}
        </g>
      ))}
      <circle cx={64} cy={56} r={4.6} fill={PAPER} strokeWidth={1.2} />
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0;-7 0;0 0" keyTimes="0;0.7;1" dur="1.6s" repeatCount={LOOP} />
        <path d="M10 54.2L57 55.2V56.8L10 57.8Z" fill={GOLD_L} strokeWidth={1} />
        <path d="M10 54.2L21 54.4V57.6L10 57.8Z" fill={LEAD} strokeWidth={1} />
        <path d="M57 55.2H59.4V56.8H57Z" fill={BLUE} stroke={BLUE} strokeWidth={0.6} />
      </g>
    </>
  );
}

/* ── 15. Line 98 ──────────────────────────────────────────────────── */

const LINE_BALLS: [number, number, string][] = [
  [0, 0, PEN],
  [3, 0, GOLD],
  [7, 0, GREEN],
  [1, 1, PURPLE],
  [5, 1, ORANGE],
  [8, 1, PEN],
  [0, 3, GREEN],
  [4, 3, PEN],
  [7, 3, GOLD],
  [2, 4, ORANGE],
  [6, 4, PURPLE],
  [8, 4, BLUE],
];

function Ball({ x, y, r, c }: { x: number; y: number; r: number; c: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={c} strokeWidth={1.1} />
      <circle cx={x - r * 0.32} cy={y - r * 0.34} r={r * 0.28} fill={PAPER} fillOpacity={0.85} stroke="none" />
    </g>
  );
}

const LINE_SPARKS = burst(134, 52, 4.5, 1.6, 4) + burst(60, 66, 3.2, 1.1, 4);

function Line98Art() {
  const at = (c: number, r: number): [number, number] => [42 + 12 * c + 6, 30 + 12 * r + 6];
  return (
    <>
      <rect x={66} y={55} width={60} height={10} rx={5} fill={HL} stroke="none">
        <animate attributeName="opacity" values="0.35;1;0.35" dur="1.4s" repeatCount={LOOP} />
      </rect>
      <path d={gridLines(42, 30, 9, 5, 12)} stroke={RULE} strokeWidth={0.8} />
      <rect x={42} y={30} width={108} height={60} strokeWidth={1.3} />
      {LINE_BALLS.map(([c, r, color]) => {
        const [x, y] = at(c, r);
        return <Ball key={`${c}-${r}`} x={x} y={y} r={4.2} c={color} />;
      })}
      {[2, 3, 4, 5, 6].map((c) => {
        const [x, y] = at(c, 2);
        return <Ball key={`b${c}`} x={x} y={y} r={4.2} c={BLUE} />;
      })}
      <path d={LINE_SPARKS} fill={HL} stroke={PEN} strokeWidth={1}>
        <animate attributeName="opacity" values="0;1;0" dur="1.4s" repeatCount={LOOP} />
      </path>
      <T x={82} y={21} size={7} fill={LEAD} anchor="end">
        next
      </T>
      <Ball x={90} y={18} r={3} c={PEN} />
      <Ball x={98.5} y={18} r={3} c={GREEN} />
      <Ball x={107} y={18} r={3} c={PURPLE} />
      <T x={150} y={22} size={10} fill={PEN} anchor="end">
        +50
      </T>
    </>
  );
}

/* ── 16. Neon Snake ───────────────────────────────────────────────── */

const SNAKE_DOTS = (() => {
  let d = '';
  for (let x = 18; x <= 176; x += 12) for (let y = 14; y <= 100; y += 12) d += `M${x} ${y}h.01`;
  return d;
})();
const SNAKE_PATH = 'M30 86H66Q72 86 72 80V50Q72 44 78 44H118Q124 44 124 50V58';

function SnakeArt() {
  return (
    <>
      <path d={SNAKE_DOTS} stroke={RULE} strokeWidth={1.6} />
      <path d={SNAKE_PATH} strokeWidth={11} />
      <path d={SNAKE_PATH} stroke={GREEN_L} strokeWidth={8.2} />
      <path d={SNAKE_PATH} stroke={GREEN} strokeWidth={2.6} strokeDasharray="0.1 7">
        <animate attributeName="stroke-dashoffset" values="0;-7.1" dur="0.6s" repeatCount={LOOP} />
      </path>
      <ellipse cx={124} cy={63} rx={6.5} ry={7.5} fill={GREEN_L} strokeWidth={1.5} />
      <circle cx={121.4} cy={64} r={1.9} fill={PAPER} strokeWidth={0.8} />
      <circle cx={126.6} cy={64} r={1.9} fill={PAPER} strokeWidth={0.8} />
      <circle cx={121.6} cy={64.6} r={0.9} fill={INK} stroke="none" />
      <circle cx={126.8} cy={64.6} r={0.9} fill={INK} stroke="none" />
      <path d="M124 70.5v3.5m0 0l-1.6 2m1.6-2l1.6 2" stroke={PEN} strokeWidth={1.2}>
        <animate attributeName="opacity" values="1;0;1" dur="0.5s" calcMode="discrete" repeatCount={LOOP} />
      </path>
      <circle cx={124} cy={91} r={5.2} fill={PEN} strokeWidth={1.3} />
      <path d="M124 86v-3" strokeWidth={1.2} />
      <path d="M124 84.5q3-3 5.5-1.2q-2.5 2.8-5.5 1.2z" fill={GREEN} stroke={GREEN} strokeWidth={0.8} />
      <circle cx={122.4} cy={89.4} r={1.1} fill={PAPER} fillOpacity={0.8} stroke="none" />
      <T x={172} y={26} size={13} fill={PEN} anchor="end">
        12
      </T>
      <T x={172} y={35} size={6.5} fill={LEAD} anchor="end">
        length
      </T>
    </>
  );
}

/* ── 17. Retro Block Drop ─────────────────────────────────────────── */

const DROP_CELL = 8.5;
const DROP_STACK: [number, number, string][] = [
  [0, 0, BLUE_L], [0, 1, BLUE_L], [0, 2, GOLD_L], [0, 3, GOLD_L], [0, 4, PURPLE_L], [0, 5, GREEN_L], [0, 6, GREEN_L],
  [1, 0, BLUE_L], [1, 1, ORANGE_L], [1, 2, GOLD_L], [1, 4, PURPLE_L], [1, 5, PURPLE_L], [1, 6, GREEN_L], [1, 7, PINK],
  [2, 0, ORANGE_L], [2, 1, ORANGE_L], [2, 5, PINK], [2, 6, PINK],
  [3, 0, ORANGE_L], [3, 6, PINK],
];
const dropXY = (row: number, col: number): [number, number] => [62 + DROP_CELL * col, 100 - DROP_CELL * (row + 1)];

function Block({ x, y, s, c }: { x: number; y: number; s: number; c: string }) {
  return (
    <g>
      <rect x={x} y={y} width={s} height={s} rx={1} fill={c} strokeWidth={1} />
      <path d={`M${x + 1.6} ${y + s - 2}V${y + 1.6}H${x + s - 2}`} stroke={PAPER} strokeWidth={1} />
    </g>
  );
}

function BlockDropArt() {
  const ghost: [number, number][] = [[3, 3], [3, 4], [3, 5], [2, 4]];
  const falling: [number, number][] = [[9, 3], [9, 4], [9, 5], [8, 4]];
  return (
    <>
      {DROP_STACK.map(([r, c, color]) => {
        const [x, y] = dropXY(r, c);
        return <Block key={`${r}-${c}`} x={x} y={y} s={DROP_CELL} c={color} />;
      })}
      {ghost.map(([r, c]) => {
        const [x, y] = dropXY(r, c);
        return <rect key={`g${r}-${c}`} x={x + 0.8} y={y + 0.8} width={DROP_CELL - 1.6} height={DROP_CELL - 1.6} stroke={PURPLE} strokeWidth={0.9} strokeDasharray="1.6 1.4" />;
      })}
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 8.5;0 17;0 25.5;0 34" calcMode="discrete" dur="2.5s" repeatCount={LOOP} />
        {falling.map(([r, c]) => {
          const [x, y] = dropXY(r, c);
          return <Block key={`f${r}-${c}`} x={x} y={y} s={DROP_CELL} c={PURPLE_L} />;
        })}
      </g>
      <path d="M62 12V100H130V12" strokeWidth={1.8} />
      <path d="M58 100H134" strokeWidth={2.4} />
      <T x={36} y={26} size={7} fill={LEAD}>
        LINES
      </T>
      <T x={36} y={42} size={15} fill={PEN}>
        12
      </T>
      <T x={36} y={62} size={7} fill={LEAD}>
        LEVEL
      </T>
      <T x={36} y={78} size={15} fill={PEN}>
        3
      </T>
      <T x={157} y={26} size={7} fill={LEAD}>
        NEXT
      </T>
      <Block x={151} y={33} s={7.5} c={GREEN_L} />
      <Block x={158.5} y={33} s={7.5} c={GREEN_L} />
      <Block x={143.5} y={40.5} s={7.5} c={GREEN_L} />
      <Block x={151} y={40.5} s={7.5} c={GREEN_L} />
    </>
  );
}

/* ── 18. Dino Egg Pop ─────────────────────────────────────────────── */

const EGG_COLORS = [PINK, SKY, GREEN_L, HL, PURPLE_L, ORANGE_L];
const EGGS: [number, number, string][] = [
  ...Array.from({ length: 12 }, (_, i) => [22 + 13.5 * i, 13, EGG_COLORS[(i * 5) % 6]] as [number, number, string]),
  ...Array.from({ length: 11 }, (_, i) => [28.75 + 13.5 * i, 25, EGG_COLORS[(i * 5 + 2) % 6]] as [number, number, string]),
  ...[2, 3, 4, 5, 6, 8, 9].map((i) => [22 + 13.5 * i, 37, EGG_COLORS[(i * 5 + 4) % 6]] as [number, number, string]),
  ...[5, 8].map((i) => [28.75 + 13.5 * i, 49, EGG_COLORS[(i * 5 + 1) % 6]] as [number, number, string]),
];
const POP_BURST = burst(80, 50, 9, 4.5, 8);

function EggArt() {
  return (
    <>
      {EGGS.map(([x, y, c], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y} rx={6.2} ry={7.2} fill={c} strokeWidth={1.1} />
          {i % 3 === 0 && <path d={`M${x - 1.8} ${y - 1.5}h.01M${x + 2} ${y + 1.5}h.01M${x - 0.5} ${y + 3}h.01`} stroke={INK} strokeOpacity={0.4} strokeWidth={1.4} />}
        </g>
      ))}
      <path d="M96 84L80 58" stroke={PEN} strokeWidth={1.3} strokeDasharray="3 3" />
      <g>
        <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.6;0.7;1" dur="1.6s" repeatCount={LOOP} />
        <path d={POP_BURST} fill={HL} stroke={PEN} strokeWidth={1.2} />
        <T x={80} y={53} size={6.5} fill={PEN}>
          pop!
        </T>
      </g>
      <g>
        <animateMotion path="M0 0L-16 -27" dur="1.6s" keyPoints="0;1;1" keyTimes="0;0.6;1" calcMode="linear" repeatCount={LOOP} />
        <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.6;0.62;1" dur="1.6s" repeatCount={LOOP} />
        <ellipse cx={96} cy={86} rx={5.6} ry={6.6} fill={PINK} strokeWidth={1.1} />
      </g>
      <path d="M96 112V97M96 97L87 84M96 97L105 84" strokeWidth={2.4} />
      <path d="M87 84Q96 94 105 84" stroke={PEN} strokeWidth={1.4} />
      <T x={162} y={98} size={10} fill={PEN}>
        x3
      </T>
    </>
  );
}

/* ── 19. Neon Nonogram ────────────────────────────────────────────── */

const HEART_PIC = ['01010', '11111', '11111', '01110', '00100'];
const NONO_X = 92;
const NONO_Y = 34;
const NONO_CELL = 12;

function NonogramArt() {
  return (
    <>
      {HEART_PIC.flatMap((row, r) =>
        row.split('').map((v, c) => {
          const x = NONO_X + c * NONO_CELL;
          const y = NONO_Y + r * NONO_CELL;
          if (v === '0') {
            return <path key={`${r}-${c}`} d={`M${x + 4} ${y + 4}L${x + 8} ${y + 8}M${x + 8} ${y + 4}L${x + 4} ${y + 8}`} stroke={SOFT} strokeWidth={1} />;
          }
          if (r === 4) {
            return (
              <rect key={`${r}-${c}`} x={x + 0.8} y={y + 0.8} width={NONO_CELL - 1.6} height={NONO_CELL - 1.6} fill={PEN} stroke="none">
                <animate attributeName="opacity" values="0;0;1;1" keyTimes="0;0.4;0.5;1" dur="2.6s" repeatCount={LOOP} />
              </rect>
            );
          }
          return <rect key={`${r}-${c}`} x={x + 0.8} y={y + 0.8} width={NONO_CELL - 1.6} height={NONO_CELL - 1.6} fill={PEN} stroke="none" />;
        })
      )}
      <path d={gridLines(NONO_X, NONO_Y, 5, 5, NONO_CELL)} stroke={RULE} strokeWidth={0.8} />
      <rect x={NONO_X} y={NONO_Y} width={5 * NONO_CELL} height={5 * NONO_CELL} strokeWidth={1.5} />
      {['1 1', '5', '5', '3', '1'].map((clue, r) => (
        <T key={`r${r}`} x={NONO_X - 6} y={NONO_Y + r * NONO_CELL + 8.6} size={8} anchor="end">
          {clue}
        </T>
      ))}
      {['2', '4', '4', '4', '2'].map((clue, c) => (
        <T key={`c${c}`} x={NONO_X + c * NONO_CELL + 6} y={NONO_Y - 5} size={8}>
          {clue}
        </T>
      ))}
      <Pencil x={22} y={96} angle={-24} len={34} />
      <T x={40} y={32} size={9} fill={PEN}>
        5 × 5
      </T>
    </>
  );
}

/* ── 20. Neon Brick Breaker ───────────────────────────────────────── */

const BRICK_ROWS = [PINK, ORANGE_L, HL];
const BRICK_MISSING = new Set(['2-3', '2-4', '1-5']);
const BALL_LOOP = 'M96 94L128 44L176 78L104 94Z';

function BrickArt() {
  return (
    <>
      {BRICK_ROWS.flatMap((color, r) =>
        Array.from({ length: 8 }, (_, c) => {
          if (BRICK_MISSING.has(`${r}-${c}`)) return null;
          const x = 15.25 + 20.5 * c;
          const y = 12 + 10.5 * r;
          return (
            <g key={`${r}-${c}`}>
              <path d={box(x, y, 18, 8, 0.4)} fill={color} strokeWidth={1.1} />
              {r === 1 && c === 2 && <path d={`M${x + 6} ${y}l2 3-2 2 3 3`} strokeWidth={0.9} />}
            </g>
          );
        })
      )}
      <path d={BALL_LOOP} stroke={SOFT} strokeWidth={1} strokeDasharray="2 4" />
      <rect x={74} y={96} width={40} height={7} rx={3.5} fill={BLUE_L} strokeWidth={1.4} />
      <circle cx={0} cy={0} r={3.4} fill={PEN} strokeWidth={1}>
        <animateMotion path={BALL_LOOP} dur="2.6s" repeatCount={LOOP} />
      </circle>
      <path d={HEART} transform="translate(20 100) scale(0.75)" fill={PEN} stroke={PEN} strokeWidth={1} />
      <path d={HEART} transform="translate(30 100) scale(0.75)" fill={PEN} stroke={PEN} strokeWidth={1} />
      <T x={178} y={104} size={9} fill={PEN} anchor="end">
        3,420
      </T>
    </>
  );
}

/* ── 21. Cyber Space Invaders ─────────────────────────────────────── */

function Alien({ x, y, fill }: { x: number; y: number; fill: string }) {
  return (
    <g strokeWidth={1.1}>
      <path d={`M${x - 2} ${y - 3}L${x - 4} ${y - 6.5}M${x + 2} ${y - 3}L${x + 4} ${y - 6.5}`} />
      <circle cx={x - 4} cy={y - 6.8} r={1.1} fill={PEN} stroke="none" />
      <circle cx={x + 4} cy={y - 6.8} r={1.1} fill={PEN} stroke="none" />
      <path d={`M${x - 3} ${y + 3}l-1 2.5M${x + 3} ${y + 3}l1 2.5`} />
      <ellipse cx={x} cy={y} rx={5.6} ry={4.2} fill={fill} />
      <circle cx={x - 2} cy={y - 0.4} r={1.05} fill={INK} stroke="none" />
      <circle cx={x + 2} cy={y - 0.4} r={1.05} fill={INK} stroke="none" />
    </g>
  );
}

function InvadersArt() {
  const rows = [PURPLE_L, GREEN_L, SKY];
  return (
    <>
      <g>
        <animateTransform attributeName="transform" type="translate" values="-8 0;8 0;-8 0" dur="3s" repeatCount={LOOP} />
        {rows.flatMap((fill, r) => Array.from({ length: 6 }, (_, c) => <Alien key={`${r}-${c}`} x={46 + 20 * c} y={22 + 16 * r} fill={fill} />))}
      </g>
      <path d="M66 62l2 3-2 3 2 3" stroke={PEN} strokeWidth={1.2}>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 26" dur="1.4s" repeatCount={LOOP} />
      </path>
      <g fill={SHADE} strokeWidth={1.2}>
        <path d="M38 86V80Q50 70 62 80V86Z" />
        <path d="M130 86V80Q142 70 154 80V86Z" />
      </g>
      <path d="M96 80V72" stroke={PEN} strokeWidth={1.8}>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 -44" dur="0.9s" repeatCount={LOOP} />
        <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.8;1" dur="0.9s" repeatCount={LOOP} />
      </path>
      <path d="M93 99L96 105L99 99" fill={ORANGE} stroke={ORANGE} strokeWidth={0.8}>
        <animate attributeName="opacity" values="1;0.4;1" dur="0.3s" repeatCount={LOOP} />
      </path>
      <path d="M96 84L104 99H88Z" fill={SKY} strokeWidth={1.4} />
      <path d="M88 99L84 102V95M104 99L108 102V95" strokeWidth={1.2} />
      <circle cx={96} cy={93} r={2} fill={HL} strokeWidth={1} />
      <T x={16} y={106} size={7} fill={LEAD} anchor="start">
        SCORE
      </T>
      <T x={42} y={106} size={9} fill={PEN} anchor="start">
        1,200
      </T>
    </>
  );
}

/* ── 22. Cyber Tank ───────────────────────────────────────────────── */

function Tank({ x, y, angle, fill }: { x: number; y: number; angle: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(1.3)`} strokeWidth={0.95}>
      <rect x={-9} y={-9.5} width={18} height={4.5} rx={1} fill={SHADE} />
      <rect x={-9} y={5} width={18} height={4.5} rx={1} fill={SHADE} />
      <path d="M-6-9.5v4.5M-2-9.5v4.5M2-9.5v4.5M6-9.5v4.5M-6 5v4.5M-2 5v4.5M2 5v4.5M6 5v4.5" strokeWidth={0.7} />
      <rect x={-7} y={-5} width={14} height={10} rx={2} fill={fill} strokeWidth={1.2} />
      <rect x={3} y={-1.3} width={10} height={2.6} fill={PAPER} />
      <circle cx={0} cy={0} r={4} fill={fill} strokeWidth={1.2} />
    </g>
  );
}

function Bricks({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width={12} height={12} fill={ORANGE_L} strokeWidth={1.1} />
      <path d={`M${x} ${y + 6}H${x + 12}M${x + 6} ${y}V${y + 6}M${x + 3} ${y + 6}V${y + 12}M${x + 9} ${y + 6}V${y + 12}`} stroke={ORANGE} strokeWidth={0.8} />
    </g>
  );
}

function Steel({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width={12} height={12} fill={SHADE} strokeWidth={1.1} />
      <path d={`M${x + 2.5} ${y + 2.5}h.01M${x + 9.5} ${y + 2.5}h.01M${x + 2.5} ${y + 9.5}h.01M${x + 9.5} ${y + 9.5}h.01`} stroke={LEAD} strokeWidth={1.6} />
      <rect x={x + 4} y={y + 4} width={4} height={4} stroke={LEAD} strokeWidth={0.8} />
    </g>
  );
}

const TANK_GRID = gridLines(12, 4, 14, 9, 12);
const TANK_BURST = burst(132, 64, 9, 4, 8);

function TankArt() {
  return (
    <>
      <path d={TANK_GRID} stroke={RULE} strokeWidth={0.6} />
      <Bricks x={90} y={32} />
      <Bricks x={102} y={32} />
      <Bricks x={90} y={44} />
      <Steel x={102} y={76} />
      <Steel x={90} y={76} />
      <Bricks x={90} y={88} />
      <path d="M20 96q4-8 9-3 5-7 9 0 5-2 4 5H20z" fill={GREEN_L} stroke={GREEN} strokeWidth={1.1} />
      <Tank x={40} y={64} angle={0} fill={BLUE_L} />
      <Tank x={152} y={64} angle={180} fill={ORANGE_L} />
      <Tank x={150} y={24} angle={90} fill={PURPLE_L} />
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0;64 0" dur="1.2s" repeatCount={LOOP} />
        <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.85;1" dur="1.2s" repeatCount={LOOP} />
        <rect x={58} y={62.6} width={6} height={2.8} rx={1.4} fill={PEN} stroke={PEN} strokeWidth={0.6} />
      </g>
      <g>
        <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.8;0.9;1" dur="1.2s" repeatCount={LOOP} />
        <path d={TANK_BURST} fill={HL} stroke={PEN} strokeWidth={1.2} />
      </g>
    </>
  );
}

/* ── 23. Neon Maze Muncher ────────────────────────────────────────── */

const MAZE_WALLS =
  'M54 26V50M54 38H78M102 14V38M78 62H114V86M138 26V62H126M42 74H66V86M90 38V50H126M150 86V74';
const MAZE_BITS = (() => {
  const cells: [number, number][] = [
    [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [0, 1], [0, 2], [0, 3], [0, 4],
    [5, 6], [6, 6], [7, 6], [8, 6], [9, 6], [10, 6], [10, 1], [10, 2], [10, 3], [10, 4], [7, 0], [8, 0], [9, 0],
  ];
  return cells.map(([c, r]) => `M${36 + 12 * c} ${20 + 12 * r}h.01`).join('');
})();

function MazeArt() {
  return (
    <>
      <rect x={30} y={14} width={132} height={84} rx={5} strokeWidth={5} />
      <rect x={30} y={14} width={132} height={84} rx={5} stroke={SKY} strokeWidth={2.4} />
      <path d={MAZE_WALLS} strokeWidth={5} />
      <path d={MAZE_WALLS} stroke={SKY} strokeWidth={2.4} />
      <path d={MAZE_BITS} stroke={LEAD} strokeWidth={2.6} strokeLinecap="square" />
      <circle cx={156} cy={20} r={3.6} fill={HL} stroke={GOLD} strokeWidth={1.2}>
        <animate attributeName="r" values="3;4.2;3" dur="1s" repeatCount={LOOP} />
      </circle>
      <path d="M38 56H62" stroke={SOFT} strokeWidth={1.2} strokeDasharray="2 3" />
      <g>
        <ellipse cx={72} cy={47.5} rx={6} ry={1.2} strokeWidth={1}>
          <animate attributeName="rx" values="6;1.5;6" dur="0.25s" repeatCount={LOOP} />
        </ellipse>
        <path d="M72 48.5V50" strokeWidth={1.1} />
        <circle cx={72} cy={56} r={6.2} fill={PAPER} strokeWidth={1.4} />
        <path d="M67.5 55.5Q72 51.5 76.5 55.5Q72 58.5 67.5 55.5Z" fill={HL} strokeWidth={1} />
      </g>
      <g>
        <animateTransform attributeName="transform" type="translate" values="-8 0;8 0;-8 0" dur="2.4s" repeatCount={LOOP} />
        <path d="M120 26L126 37H114Z" fill={PINK} stroke={PEN} strokeWidth={1.2} />
        <path d="M118.4 33h.01M121.6 33h.01" stroke={INK} strokeWidth={1.8} />
      </g>
      <g>
        <animateTransform attributeName="transform" type="translate" values="-10 0;10 0;-10 0" dur="3s" repeatCount={LOOP} />
        <rect x={91} y={75} width={10} height={10} rx={1.5} fill={PURPLE_L} strokeWidth={1.2} />
        <path d="M94.2 79.5h.01M97.8 79.5h.01" stroke={INK} strokeWidth={1.8} />
      </g>
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 -6;0 6;0 -6" dur="2.6s" repeatCount={LOOP} />
        <path d="M144 74L150 80L144 86L138 80Z" fill={GREEN_L} strokeWidth={1.2} />
        <path d="M142.4 79.5h.01M145.6 79.5h.01" stroke={INK} strokeWidth={1.8} />
      </g>
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 -8;0 8;0 -8" dur="2.2s" repeatCount={LOOP} />
        <circle cx={42} cy={44} r={5} fill={ORANGE_L} strokeWidth={1.2} />
        <path d="M40.4 43.5h.01M43.6 43.5h.01" stroke={INK} strokeWidth={1.8} />
      </g>
    </>
  );
}

/* ── 24. Keystroke Comet ──────────────────────────────────────────── */

function Comet({ x, y, word, typed = 0, fill }: { x: number; y: number; word: string; typed?: number; fill: string }) {
  const w = word.length * 5.6 + 8;
  return (
    <g>
      <path d={`M${x - 3} ${y - 4}L${x - 12} ${y - 22}`} stroke={ORANGE} strokeWidth={3} strokeOpacity={0.55} />
      <path d={`M${x + 1} ${y - 5}L${x - 4} ${y - 24}M${x - 6} ${y - 2}L${x - 18} ${y - 16}`} stroke={GOLD} strokeWidth={1.3} strokeOpacity={0.7} />
      <circle cx={x} cy={y} r={5.5} fill={fill} strokeWidth={1.3} />
      <path d={`M${x - 1.8} ${y - 1}h.01M${x + 1.8} ${y + 1.5}h.01`} stroke={INK} strokeOpacity={0.45} strokeWidth={1.6} />
      <path d={box(x + 8, y - 5, w, 11, 0.4)} fill={PAPER} strokeWidth={1} />
      {typed > 0 && <rect x={x + 11.2} y={y - 3} width={typed * 5.6} height={7.5} fill={HL} stroke="none" />}
      <T x={x + 12} y={y + 3.2} size={8} anchor="start">
        {word}
      </T>
    </g>
  );
}

function CometArt() {
  return (
    <>
      <path d="M30 22h4M32 20v4M150 50h4M152 48v4M84 16h3M85.5 14.5v3M170 86h3M171.5 84.5v3" stroke={SOFT} strokeWidth={1.1} />
      <path d="M-4 112Q96 72 196 112Z" fill={SKY} strokeWidth={1.5} />
      <path d="M30 108Q96 88 162 108M60 111Q96 99 132 111" stroke={BLUE} strokeWidth={0.8} strokeOpacity={0.55} />
      <path d="M96 88L110 54" stroke={PEN} strokeWidth={1.6}>
        <animate attributeName="opacity" values="0;1;0;0" keyTimes="0;0.1;0.25;1" dur="0.9s" repeatCount={LOOP} />
      </path>
      <path d="M88 94Q96 82 104 94Z" fill={PAPER} strokeWidth={1.3} />
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 -4;0 4;0 -4" dur="3s" repeatCount={LOOP} />
        <Comet x={44} y={30} word="orbit" fill={SKY} />
        <Comet x={112} y={50} word="comet" typed={2} fill={HL} />
        <Comet x={150} y={20} word="nova" fill={ORANGE_L} />
      </g>
      <T x={16} y={86} size={10} fill={PEN} anchor="start">
        62 wpm
      </T>
    </>
  );
}

/* ── 25. Lattice Burst ────────────────────────────────────────────── */

const LAT_X = 24;
const LAT_Y = 20;
const LAT_CELL = 10;
const LATTICE: [number, number, string][] = [
  [7, 0, BLUE_L], [7, 1, BLUE_L], [7, 2, BLUE_L], [7, 3, BLUE_L], [7, 5, GREEN_L], [7, 6, GREEN_L], [7, 7, GREEN_L],
  [6, 0, BLUE_L], [6, 1, BLUE_L], [6, 4, PURPLE_L], [6, 6, GREEN_L], [6, 7, GREEN_L],
  [5, 0, GOLD_L], [5, 1, GOLD_L], [5, 2, PINK], [5, 3, PINK], [5, 4, PURPLE_L], [5, 5, PURPLE_L], [5, 6, ORANGE_L], [5, 7, ORANGE_L],
  [4, 2, PINK], [4, 3, PINK], [4, 7, ORANGE_L],
  [3, 3, PINK],
];

function LatticeArt() {
  const at = (r: number, c: number): [number, number] => [LAT_X + c * LAT_CELL, LAT_Y + r * LAT_CELL];
  return (
    <>
      {LATTICE.map(([r, c, color]) => {
        const [x, y] = at(r, c);
        return <Block key={`${r}-${c}`} x={x + 0.6} y={y + 0.6} s={LAT_CELL - 1.2} c={color} />;
      })}
      <rect x={LAT_X} y={LAT_Y + 5 * LAT_CELL} width={8 * LAT_CELL} height={LAT_CELL} fill={HL} stroke="none">
        <animate attributeName="opacity" values="0;0.85;0" dur="1.6s" repeatCount={LOOP} />
      </rect>
      <path d={gridLines(LAT_X, LAT_Y, 8, 8, LAT_CELL)} stroke={RULE} strokeWidth={0.7} />
      <rect x={LAT_X} y={LAT_Y} width={8 * LAT_CELL} height={8 * LAT_CELL} strokeWidth={1.6} />
      <path d={`${burst(110, 74, 4.5, 1.6, 4)}${burst(16, 68, 3.5, 1.2, 4)}`} fill={HL} stroke={PEN} strokeWidth={1}>
        <animate attributeName="opacity" values="0;1;0" dur="1.6s" repeatCount={LOOP} />
      </path>
      <rect x={118} y={14} width={62} height={86} rx={6} stroke={SOFT} strokeWidth={1.1} strokeDasharray="3 3" />
      <Block x={130} y={22} s={9} c={BLUE_L} />
      <Block x={130} y={31} s={9} c={BLUE_L} />
      <Block x={139} y={31} s={9} c={BLUE_L} />
      <Block x={150} y={50} s={9} c={GREEN_L} />
      <Block x={159} y={50} s={9} c={GREEN_L} />
      <Block x={150} y={59} s={9} c={GREEN_L} />
      <Block x={159} y={59} s={9} c={GREEN_L} />
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0;-66 -34;-66 -34" keyTimes="0;0.5;1" dur="3.4s" repeatCount={LOOP} />
        <animate attributeName="opacity" values="1;1;1;0" keyTimes="0;0.5;0.9;1" dur="3.4s" repeatCount={LOOP} />
        <Block x={131} y={81} s={9} c={PURPLE_L} />
        <Block x={140} y={81} s={9} c={PURPLE_L} />
        <Block x={149} y={81} s={9} c={PURPLE_L} />
      </g>
      <T x={LAT_X} y={14} size={8} fill={PEN} anchor="start">
        streak x3
      </T>
    </>
  );
}

/* ── Registry ─────────────────────────────────────────────────────── */

const LABELS: Record<string, string> = {
  flappybird: 'Flappy Bird',
  trex: 'T-Rex Runner',
  '2048': '2048',
  chess: 'Chess',
  monopoly: 'Monopoly',
  caro: 'Caro',
  battleship: 'Battleship',
  wordle: 'Wordle',
  minesweeper: 'Minesweeper',
  sudoku: 'Sudoku',
  aimtrainer: 'Aim Trainer',
  tettreats: 'Tet Treats',
  goattrails: 'Goat Trails',
  wordchain: 'Word Chain',
  pikachu: 'Pikachu',
  billiards: '8 Ball Pool',
  line98: 'Line 98',
  neonsnake: 'Neon Snake',
  blockdrop: 'Retro Block Drop',
  eggpop: 'Dino Egg Pop',
  nonogram: 'Neon Nonogram',
  brickbreaker: 'Neon Brick Breaker',
  spaceinvaders: 'Cyber Space Invaders',
  tankbattle: 'Cyber Tank',
  mazemuncher: 'Neon Maze Muncher',
  typecomet: 'Keystroke Comet',
  latticeburst: 'Lattice Burst',
};

/** The doodle for one game, drawn to fill its box. */
export function GameVisualGraphic({ id, className = '' }: GameVisualGraphicProps) {
  return (
    <div className={`relative flex h-full w-full items-center justify-center overflow-hidden select-none ${className}`}>
      <svg
        viewBox="0 0 192 112"
        className="absolute inset-0 h-full w-full"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label={LABELS[id] ?? id}
        fill="none"
        stroke={INK}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ fontFamily: 'var(--font-mali), "Comic Sans MS", cursive', fontWeight: 700 }}
      >
        {id === 'flappybird' && <FlappyArt />}
        {id === 'trex' && <TrexArt />}
        {id === '2048' && <Art2048 />}
        {id === 'chess' && <ChessArt />}
        {id === 'monopoly' && <MonopolyArt />}
        {id === 'caro' && <CaroArt />}
        {id === 'battleship' && <BattleshipArt />}
        {id === 'wordle' && <WordleArt />}
        {id === 'minesweeper' && <MinesweeperArt />}
        {id === 'sudoku' && <SudokuArt />}
        {id === 'aimtrainer' && <AimArt />}
        {id === 'tettreats' && (
          <g transform="translate(96 55)">
            <ellipse rx="74" ry="43" stroke={INK} strokeWidth="2" fill={PAPER} />
            <g transform="translate(-37 6)"><Coconut /></g>
            <g transform="translate(37 6)"><Citrus /></g>
            <g transform="translate(0 -15)">
              <animateTransform attributeName="transform" type="translate" values="0 -15;0 -21;0 -15" dur="2s" repeatCount="indefinite" />
              <Lotus />
            </g>
          </g>
        )}
        {id === 'goattrails' && (
          <g transform="translate(75 62)">
            <Goat />
            <path d="M29 15q17 12 35-2" stroke={INK} strokeWidth="2.5" fill="none" strokeDasharray="3 4" />
            <g transform="translate(75 -14)">
              <animateTransform attributeName="transform" type="rotate" additive="sum" values="0;12;0" dur="2s" repeatCount="indefinite" />
              <Packet />
            </g>
          </g>
        )}
        {id === 'wordchain' && <WordChainArt />}
        {id === 'pikachu' && <PairArt />}
        {id === 'billiards' && <PoolArt />}
        {id === 'line98' && <Line98Art />}
        {id === 'neonsnake' && <SnakeArt />}
        {id === 'blockdrop' && <BlockDropArt />}
        {id === 'eggpop' && <EggArt />}
        {id === 'nonogram' && <NonogramArt />}
        {id === 'brickbreaker' && <BrickArt />}
        {id === 'spaceinvaders' && <InvadersArt />}
        {id === 'tankbattle' && <TankArt />}
        {id === 'mazemuncher' && <MazeArt />}
        {id === 'typecomet' && <CometArt />}
        {id === 'latticeburst' && <LatticeArt />}
      </svg>
    </div>
  );
}
