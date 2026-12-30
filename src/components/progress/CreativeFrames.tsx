import type { ComponentType } from 'react';
import type { FrameDef, FrameOrnament } from '@/config/progression/cosmetics';
import { Bead, gold, Pair, pearl, Rim, Star } from './FrameIllustrations';
import fx from './OrnateFrame.module.css';

type Props = { frame: FrameDef; compact: boolean };

function Foxfire({ x, y, s = 1, delay = 0 }: { x: number; y: number; s?: number; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={fx.wisp} style={{ animationDelay: `${delay}s` }}>
        <circle r="13.5" fill="#4ef2e2" opacity=".24" />
        <path
          d="M0-15Q4-8 7.5-3Q10.5 5 5.5 10.5Q0 14-5.5 10.5Q-10.5 5-7.5-3Q-4-8 0-15Z"
          fill="#1db0b5"
          stroke="#105263"
          strokeWidth="1.25"
        />
        <path d="M0-11.5Q4-5 5 1Q6 7.5 0 9.5Q-6 7.5-5 1Q-4-5 0-11.5Z" fill="#72ffef" />
        <path d="M0-6.5Q2.2-2 2.6 2Q2.6 5.2 0 6.2Q-2.6 5.2-2.6 2Q-2.2-2 0-6.5Z" fill="#f5fffe" />
      </g>
    </g>
  );
}

function KitsuneMask() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path
        d="M-13-7-20-27Q-10-21-5-13L5-13Q10-21 20-27L13-7Q19 2 12 10Q6 16 0 21Q-6 16-12 10Q-19 2-13-7Z"
        fill="#fffaf0"
        stroke="#4a1529"
        strokeWidth="1.65"
      />
      <path d="M-12-9-16-21-7-13Z" fill="#e63946" />
      <path d="M12-9 16-21 7-13Z" fill="#e63946" />
      <path d="M-12-1Q-7-5-3-2M12-1Q7-5 3-2" fill="none" stroke="#2c1020" strokeWidth="1.95" />
      <path d="M-13 3Q-8 7-5 5M13 3Q8 7 5 5" fill="none" stroke="#e63946" strokeWidth="1.85" />
      <path d="M-10 8-6 10M10 8 6 10" stroke="#e63946" strokeWidth="1.35" />
      <path d="M-1.6-10 0-14 1.6-10 0-7Z" fill="#e63946" />
      <circle cy="-10" r="1.05" fill={gold} />
      <path d="M-2.2 14Q0 17 2.2 14L0 12.2Z" fill="#2c1020" />
    </g>
  );
}

function Camellia() {
  return (
    <g strokeLinejoin="round">
      <path d="M-4 3Q-14 12-18 2Q-11-3-4 3ZM4 3Q14 12 18 2Q11-3 4 3Z" fill="#227a57" stroke="#133d2e" strokeWidth="1.1" />
      {[0, 72, 144, 216, 288].map((a) => (
        <path
          key={a}
          transform={`rotate(${a})`}
          d="M0 0C-7-3-9-12-2-14Q0-12 2-14C9-12 7-3 0 0Z"
          fill="#d92946"
          stroke="#5c1324"
          strokeWidth="1.1"
        />
      ))}
      <circle r="4.2" fill={gold} stroke="#6e3610" strokeWidth="1.1" />
      <circle cx="-1" cy="-1" r="1.5" fill="#fff8d6" />
    </g>
  );
}

function Kitsune({ frame, compact }: Props) {
  return (
    <>
      <circle r="80" fill="none" stroke={frame.ring} strokeWidth="9.5" />
      <circle r="80" fill="none" stroke="#b82c42" strokeWidth="5.4" />
      <circle r="84.5" fill="none" stroke={gold} strokeWidth="1.7" />
      <circle r="75.8" fill="none" stroke={pearl} strokeWidth="1.4" />
      <circle r="80" fill="none" stroke="#ffe5b4" strokeWidth="2.4" strokeDasharray="1.8 8.7" strokeLinecap="round" />
      <circle r="80" fill="none" stroke="white" strokeWidth="2.6" strokeDasharray="28 475" strokeLinecap="round" className={fx.sweep} />
      <Pair>
        <g strokeLinejoin="round">
          {/* Outer secondary tail curl */}
          <path
            d="M-38 76C-68 78-96 46-96 14C-96-4-88-16-82-22Q-83-6-79 6C-81 26-66 56-34 69Z"
            fill="#ffe4c4"
            stroke="#4a1529"
            strokeWidth="1.4"
          />
          <path d="M-82-22Q-90-6-88 12Q-81 3-79-6Z" fill="#e63946" />
          {/* Main lush spirit tail hugging strictly outside r=75 */}
          <path
            d="M-6 82C-38 97-78 86-90 52C-97 32-93 12-86 2Q-78 14-79 28C-77 50-63 68-42 74Q-24 79-4 77Z"
            fill="#fff5e6"
            stroke="#4a1529"
            strokeWidth="1.5"
          />
          <path d="M-86 2Q-92 16-89 32Q-83 22-79 12Q-82 7-86 2Z" fill="#e63946" />
          <path d="M-87 8Q-88 18-86 26" stroke="#ffa84a" strokeWidth="1.7" fill="none" strokeLinecap="round" />
          <path d="M-16 83Q-52 90-76 66Q-85 52-84 36" fill="none" stroke="#ffd4a3" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M-24 85Q-53 87-73 69" fill="none" stroke="#e63946" strokeWidth="1.7" strokeLinecap="round" />
        </g>
        <path d="M-21 82-27 92-21 92-23 99-14 86Z" fill="#fffef8" stroke="#7d2232" strokeWidth="1.1" strokeLinejoin="round" />
      </Pair>
      <g transform="translate(54 -60) rotate(22) scale(.86)">
        <Camellia />
      </g>
      <g transform="translate(-44 -64) rotate(-20) scale(1.02)">
        <KitsuneMask />
      </g>
      <Foxfire x={73} y={-34} s={0.94} />
      {!compact && <Foxfire x={-80} y={-24} s={0.72} delay={-1.9} />}
      <g transform="translate(0 78)">
        <g className={fx.charm}>
          <path d="M0 0V6" stroke="#c8233a" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M0 3Q-15-4-17 7Q-7 11 0 5Q7 11 17 7Q15-4 0 3Z" fill="#e63946" stroke="#5c1524" strokeWidth="1.2" />
          <circle cy="12" r="8.2" fill={gold} stroke="#783d14" strokeWidth="1.4" />
          <path d="M-6 12H6" stroke="#783d14" strokeWidth="1.3" />
          <circle cy="12" r="2.2" fill="#5c2810" />
          <path d="M-5 8Q-1 5 4 8" stroke="#fff9d2" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M0 20V25" stroke="#c8233a" strokeWidth="2" strokeLinecap="round" />
        </g>
      </g>
    </>
  );
}

function Celestial({ compact }: Props) {
  return (
    <>
      <circle r="80" fill="none" stroke="#182a5e" strokeWidth="9.5" />
      <circle r="80" fill="none" stroke="#284c96" strokeWidth="5.4" />
      <circle r="84" fill="none" stroke={gold} strokeWidth="1.8" />
      <circle r="76" fill="none" stroke="#fff3c4" strokeWidth="1.35" />
      <circle r="80" fill="none" stroke="white" strokeWidth="2.4" strokeDasharray="24 480" strokeLinecap="round" className={fx.sweep} />
      <circle r="86.8" fill="none" stroke="#f5d47a" strokeWidth="1.8" strokeDasharray="1.2 6.3" strokeLinecap="round" />
      <ellipse rx="91.5" ry="75.5" fill="none" stroke="#d4a246" strokeWidth="2.3" transform="rotate(24)" />
      <ellipse rx="88.5" ry="73.5" fill="none" stroke="#ffea9c" strokeWidth="1.15" transform="rotate(24)" strokeDasharray="46 18" />
      <ellipse rx="90.5" ry="72.5" fill="none" stroke="#6fb8e8" strokeWidth="1.85" transform="rotate(-30)" strokeDasharray="10 5" />
      {!compact && (
        <g className={fx.orbit}>
          {[0, 90, 180, 270].map((a) => (
            <g key={a} transform={`rotate(${a + 45}) translate(0 -87.5)`}>
              <path d="M0-5.2 1.4-1.4 5.2 0 1.4 1.4 0 5.2-1.4 1.4-5.2 0-1.4-1.4Z" fill="#d4f6ff" stroke="#244880" strokeWidth=".75" />
            </g>
          ))}
        </g>
      )}
      <g transform="translate(0 -82)">
        <path d="M-25 6Q-15-6-8-2Q0-12 8-2Q15-6 25 6L12 1Q0-4-12 1Z" fill="#f0c259" stroke="#6d4310" strokeWidth="1.25" strokeLinejoin="round" />
        <Star s={1.12} />
        <circle r="5.5" fill="#2155bd" stroke="#6e410d" strokeWidth="1.15" />
        <path d="M-2.2-2.2A3.2 3.2 0 0 1 2.2-2.2L0 0Z" fill="#b4f0ff" />
      </g>
      <g transform="translate(66 -44) rotate(-22) scale(1.18)">
        <ellipse rx="16" ry="5.4" fill="none" stroke="#ffe496" strokeWidth="2.5" />
        <circle r="8.2" fill="#3a6ad4" stroke="#182757" strokeWidth="1.35" />
        <path d="M-7 0A7 7 0 0 1 5-5Q-1-2-7 0Z" fill="#9ce8ff" />
        <path d="M-15.6.5A16 5.4 0 0 0 15.6.5" fill="none" stroke="#fff3c4" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g transform="translate(-67 51) rotate(-28) scale(1.22)">
        <circle r="11.5" fill="#1a274f" opacity=".28" />
        <path
          d="M2-11A11 11 0 1 0 9 7A8.4 8.4 0 1 1 2-11Z"
          fill="#ffe285"
          stroke="#6e4210"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path d="M-7-6A9 9 0 0 0-8 4" stroke="#fff9d6" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </g>
      {!compact && (
        <>
          <Bead x={-74} y={-38} r={3.8} tint="#9ce8ff" />
          <Bead x={78} y={32} r={4} tint="#ffd870" />
        </>
      )}
      <g transform="translate(0 83)">
        <g className={fx.charm}>
          <path d="M0-5V2" stroke={gold} strokeWidth="2.1" />
          <path d="M0 0C10.5 3 13.5 13 0 21C-13.5 13-10.5 3 0 0Z" fill="none" stroke={gold} strokeWidth="2.25" />
          <path d="M0 3 6.4 10 0 18-6.4 10Z" fill="#2462d1" stroke="#132559" strokeWidth="1.2" />
          <path d="M0 3 6.4 10H0Z" fill="#9be8ff" />
          <path d="M0 10-6.4 10 0 18Z" fill="#1b3e96" />
        </g>
      </g>
    </>
  );
}

const GLASS_COLORS = ['#d93058', '#2864d8', '#18a878', '#ffbf38', '#9044d6', '#26b6c4'];
const GLASS_LIGHTS = ['#ff85a2', '#7daeff', '#6cf0be', '#fff0a0', '#d09cff', '#96f4ff'];

function glassArcPath(rIn: number, rOut: number, deg0: number, deg1: number) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const p = (r: number, d: number) => `${(r * Math.cos(rad(d))).toFixed(2)} ${(r * Math.sin(rad(d))).toFixed(2)}`;
  return `M${p(rIn, deg0)}L${p(rOut, deg0)}A${rOut} ${rOut} 0 0 1 ${p(rOut, deg1)}L${p(rIn, deg1)}A${rIn} ${rIn} 0 0 0 ${p(rIn, deg0)}Z`;
}

function RoseMedallion({ tone, light, alt }: { tone: string; light: string; alt: string }) {
  return (
    <g strokeLinejoin="round">
      <path d="M0-22L4-16Q13-12 14 0Q13 12 4 16L0 20L-4 16Q-13 12-14 0Q-13-12-4-16Z" fill="#f0c056" stroke="#1f1c2e" strokeWidth="1.7" />
      <path d="M0-14.5Q9.5-9.5 10 0Q9.5 9.5 0 14.5Q-9.5 9.5-10 0Q-9.5-9.5 0-14.5Z" fill={tone} stroke="#1f1c2e" strokeWidth="1.4" />
      <path d="M0-11Q5.5-5.5 5.5 0Q5.5 5.5 0 11Q-5.5 5.5-5.5 0Q-5.5-5.5 0-11Z" fill={alt} stroke="#1f1c2e" strokeWidth="1.1" />
      <path d="M0-7 4 0 0 7-4 0Z" fill={light} stroke="#1f1c2e" strokeWidth=".9" />
      <circle r="2" fill="#fffdf0" />
    </g>
  );
}

function StainedGlass({ frame, compact }: Props) {
  const segments = 24;
  const step = 360 / segments;
  return (
    <>
      <circle r="87" fill="none" stroke={frame.accent} strokeWidth="2.4" />
      <circle r="88.5" fill="none" stroke="#1f1c2e" strokeWidth="1.25" />
      {Array.from({ length: segments }, (_, i) => {
        const a0 = i * step - 90;
        const a1 = a0 + step;
        const ci = i % GLASS_COLORS.length;
        return (
          <g key={i}>
            <path d={glassArcPath(75, 86, a0, a1)} fill={GLASS_COLORS[ci]} stroke="#1f1c2e" strokeWidth="1.7" strokeLinejoin="round" />
            <path d={glassArcPath(77.5, 82, a0 + 2.2, a1 - 2.2)} fill={GLASS_LIGHTS[ci]} opacity=".74" />
          </g>
        );
      })}
      <circle r="75" fill="none" stroke={frame.accent} strokeWidth="2.2" />
      <circle r="73.8" fill="none" stroke="#1f1c2e" strokeWidth="1.15" />
      {!compact &&
        [45, 135, 225, 315].map((a, i) => (
          <g key={a} transform={`rotate(${a}) translate(0 -87)`}>
            <path d="M0-7 5.5 0 0 7-5.5 0Z" fill={GLASS_LIGHTS[i]} stroke="#1f1c2e" strokeWidth="1.3" />
            <path d="M0-4.2 2.2 0 0 3.4-2.2 0Z" fill="#fff" opacity=".82" />
          </g>
        ))}
      <g transform="translate(0 -82) scale(1.04)">
        <RoseMedallion tone="#d93058" light="#fff0a0" alt="#ffbf38" />
      </g>
      <g transform="translate(0 82) scale(1.02)">
        <RoseMedallion tone="#2864d8" light="#96f4ff" alt="#18a878" />
      </g>
      <g transform="translate(-82 0) rotate(-90) scale(.9)">
        <RoseMedallion tone="#9044d6" light="#fff0a0" alt="#ff85a2" />
      </g>
      <g transform="translate(82 0) rotate(90) scale(.9)">
        <RoseMedallion tone="#18a878" light="#fff0a0" alt="#26b6c4" />
      </g>
      <circle r="80.5" fill="none" stroke="white" strokeWidth="2.4" strokeDasharray="24 480" strokeLinecap="round" className={fx.sweep} opacity=".7" />
    </>
  );
}

function Toadstool({ cap, light, spot }: { cap: string; light: string; spot: string }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M-5.5 0C-7 9-8 14-5 17Q0 19 5 17C8 14 7 9 5.5 0Z" fill="#f7ebd2" stroke="#4a2e1f" strokeWidth="1.35" />
      <path d="M-2.2 2Q-3 9-1.8 16" stroke="#fffbf0" strokeWidth="2" fill="none" />
      <ellipse cy="1" rx="14.5" ry="4.5" fill="#e6cfa4" stroke="#4a2e1f" strokeWidth="1.2" />
      <path d="M-15.5 1C-15.5-15-5-19 0-19C5-19 15.5-15 15.5 1Q0 6-15.5 1Z" fill={cap} stroke="#3f1e24" strokeWidth="1.5" />
      <path d="M-11.5-2C-10.5-12-4-15.5 0-15.5Q-4-8-11.5-2Z" fill={light} opacity=".75" />
      <circle cx="-6" cy="-8" r="2.7" fill={spot} />
      <circle cx="5.5" cy="-10" r="2.2" fill={spot} />
      <circle cx="1.5" cy="-3.5" r="1.9" fill={spot} />
      <circle cx="9.5" cy="-2.5" r="1.5" fill={spot} />
    </g>
  );
}

function Mushroom({ frame, compact }: Props) {
  return (
    <>
      <circle r="80" fill="none" stroke={frame.ring} strokeWidth="9.5" />
      <circle r="80" fill="none" stroke="#539e5a" strokeWidth="5.6" />
      <circle r="80" fill="none" stroke="#a6e676" strokeWidth="2.6" strokeDasharray="16 14" strokeLinecap="round" />
      <circle r="76" fill="none" stroke="#d8f7b5" strokeWidth="1.3" opacity=".82" />
      <Pair>
        <path
          d="M-6-80Q-36-91-64-65Q-81-49-83-22"
          fill="none"
          stroke="#22593b"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {[-16, -30, -45, -60, -74].map((a, i) => (
          <g key={a} transform={`rotate(${a}) translate(0 -81) rotate(${i % 2 ? -34 : 38})`}>
            <path d="M0 0Q-6-9 0-17Q6-9 0 0Z" fill={i % 2 ? '#3b9459' : '#7fd668'} stroke="#1d452e" strokeWidth="1.1" />
            <path d="M0-2V-14" stroke="#d9ffb8" strokeWidth=".9" opacity=".8" />
          </g>
        ))}
        {/* Lush mossy cushions grounding the mushroom clusters */}
        <path
          d="M-36 74Q-56 76-73 56Q-84 42-86 24Q-74 28-69 42Q-55 60-36 70Z"
          fill="#2d7a4a"
          stroke="#194028"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path d="M-43 72Q-60 70-72 54Q-77 45-78 36" fill="none" stroke="#9be36e" strokeWidth="2" strokeLinecap="round" />
        <path d="M-82 22Q-95 10-87-6Q-82 6-79 16" fill="#46a360" stroke="#1d452e" strokeWidth="1.2" strokeLinejoin="round" />
      </Pair>
      <g transform="translate(0 -82) scale(1.18)">
        <path d="M-12 2Q-18 10-12 14Q-6 10-12 2ZM12 2Q18 10 12 14Q6 10 12 2Z" fill="#3a9456" stroke="#194028" strokeWidth=".9" />
        <circle r="6" fill="#fff3b5" stroke="#5a3e1c" strokeWidth="1.15" />
        <path d="M0-11Q4-5 0 0Q-4-5 0-11Z" fill="#ffd968" stroke="#5a3e1c" strokeWidth="1" />
        <path d="M-9-2Q-5-8 0-1Q-6 2-9-2Z" fill="#fff8d1" stroke="#5a3e1c" strokeWidth=".9" />
        <path d="M9-2Q5-8 0-1Q6 2 9-2Z" fill="#fff8d1" stroke="#5a3e1c" strokeWidth=".9" />
        <circle r="2.2" fill="#f5a638" />
      </g>
      <g transform="translate(-57 58) rotate(-22) scale(1.16)">
        <Toadstool cap="#e0484e" light="#ff8f85" spot="#fff9eb" />
      </g>
      <g transform="translate(-78 34) rotate(-52) scale(.62)">
        <Toadstool cap="#f29248" light="#ffd08f" spot="#fffbe8" />
      </g>
      <g transform="translate(59 56) rotate(24) scale(1.08)">
        <Toadstool cap="#38bda8" light="#96ffeb" spot="#ebfffb" />
      </g>
      <g transform="translate(79 30) rotate(52) scale(.56)">
        <Toadstool cap="#6ce6be" light="#c9fff0" spot="#ffffff" />
      </g>
      <g transform="translate(0 80)">
        <circle r="6.8" fill="#90f5d8" stroke="#1e5446" strokeWidth="1.25" />
        <circle cx="-1.8" cy="-2" r="2.4" fill="#fff" opacity=".82" />
      </g>
      {!compact &&
        [
          [64, -64, 0],
          [-68, -48, -1.3],
          [89, -12, -2.5],
          [-89, 4, -0.7],
        ].map(([x, y, d]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            <g className={fx.bubble} style={{ animationDelay: `${d}s` }}>
              <circle r="8.2" fill="#ffe66d" opacity=".36" />
              <circle r="3.4" fill="#fff8b0" stroke="#c98c24" strokeWidth=".7" />
              <circle r="1.4" fill="#fff" />
            </g>
          </g>
        ))}
    </>
  );
}

function gearPath(outer: number, inner: number, teeth: number) {
  const step = (Math.PI * 2) / teeth;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    for (const [r, offset] of [
      [inner, 0],
      [outer, 0.2],
      [outer, 0.5],
      [inner, 0.7],
    ] as const) {
      const th = a + offset * step;
      pts.push(`${(r * Math.cos(th)).toFixed(2)} ${(r * Math.sin(th)).toFixed(2)}`);
    }
  }
  return `M${pts.join('L')}Z`;
}

function Gear({ r, teeth, fill, light, jewel, reverse = false }: { r: number; teeth: number; fill: string; light: string; jewel: string; reverse?: boolean }) {
  return (
    <g className={reverse ? fx.gearReverse : fx.gear}>
      <path d={gearPath(r, r * 0.76, teeth)} fill={fill} stroke="#472811" strokeWidth="1.35" strokeLinejoin="round" />
      <circle r={r * 0.62} fill={light} stroke="#472811" strokeWidth="1.1" />
      <circle r={r * 0.42} fill={fill} stroke="#472811" strokeWidth="1" />
      {[0, 90, 180, 270].map((a) => (
        <line key={a} x1="0" y1={-r * 0.4} x2="0" y2={r * 0.4} stroke="#472811" strokeWidth="1.2" transform={`rotate(${a})`} />
      ))}
      <circle r={r * 0.22} fill={jewel} stroke="#472811" strokeWidth="1" />
      <circle cx={-r * 0.06} cy={-r * 0.06} r={r * 0.08} fill="#fff" opacity=".8" />
    </g>
  );
}

function Clockwork({ frame, compact }: Props) {
  return (
    <>
      <circle r="85.5" fill="none" stroke="#472811" strokeWidth="1.9" />
      <Rim frame={frame} />
      <circle r="79.8" fill="none" stroke="#1f3b5c" strokeWidth="2.8" strokeDasharray="10 10.9" />
      <circle r="75.8" fill="none" stroke="#4f2d14" strokeWidth="2.4" strokeDasharray="1.8 38.0" />
      <circle r="84" fill="none" stroke="#ffe5a3" strokeWidth="1.6" strokeDasharray="1.2 12" />
      <g transform="translate(-64 -53)">
        <Gear r={16.5} teeth={10} fill="#d98c3f" light="#ffd38f" jewel="#e03a52" />
      </g>
      <g transform="translate(80 -27)">
        <Gear r={13.8} teeth={8} fill="#e6b955" light="#fff0aa" jewel="#28b8a8" reverse />
      </g>
      <g transform="translate(-62 55)">
        <Gear r={13.8} teeth={8} fill="#a8b4c9" light="#e6edf7" jewel="#3b78e7" reverse />
      </g>
      <g transform="translate(63 53)">
        <Gear r={16} teeth={10} fill="#c97d38" light="#ffc782" jewel="#28c796" />
      </g>
      {!compact && (
        <>
          <circle cx="-80" cy="0" r="3.2" fill={gold} stroke="#472811" strokeWidth="1.1" />
          <circle cx="80" cy="0" r="3.2" fill={gold} stroke="#472811" strokeWidth="1.1" />
        </>
      )}
      <g transform="translate(0 -82)">
        <circle cy="-12" r="7.5" fill="none" stroke={gold} strokeWidth="2.8" />
        <circle cy="-12" r="7.5" fill="none" stroke="#613712" strokeWidth="1" />
        <rect x="-8" y="-6" width="16" height="9" rx="2.5" fill="#f0bd54" stroke="#472811" strokeWidth="1.4" />
        <path d="M-4-5V2M0-5V2M4-5V2" stroke="#7d4a18" strokeWidth="1.2" />
        <path d="M-20 5Q-12-3 0 0Q12-3 20 5L11 8Q0 3-11 8Z" fill="#e6aa42" stroke="#472811" strokeWidth="1.25" strokeLinejoin="round" />
        <circle cy="3.5" r="3.1" fill="#e03a52" stroke="#472811" strokeWidth="1.05" />
      </g>
      <g transform="translate(0 81)">
        <line x1="-9.5" y1="-9" x2="-9.5" y2="9" stroke="#e8b84e" strokeWidth="2.2" />
        <line x1="9.5" y1="-9" x2="9.5" y2="9" stroke="#e8b84e" strokeWidth="2.2" />
        <line x1="-9.5" y1="-9" x2="-9.5" y2="9" stroke="#472811" strokeWidth=".8" />
        <line x1="9.5" y1="-9" x2="9.5" y2="9" stroke="#472811" strokeWidth=".8" />
        <rect x="-12.5" y="-12.5" width="25" height="4" rx="1.6" fill="#e8b84e" stroke="#472811" strokeWidth="1.25" />
        <rect x="-12.5" y="8.5" width="25" height="4" rx="1.6" fill="#e8b84e" stroke="#472811" strokeWidth="1.25" />
        <path d="M-8-8.5 8-8.5 2 0 8 8.5-8 8.5-2 0Z" fill="#d9fff4" fillOpacity=".8" stroke="#472811" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M-4.8-5.6 4.8-5.6 0-1.1Z" fill="#3be0aa" />
        <path d="M-6.4 8 6.4 8 0 1.4Z" fill="#28bd8f" />
        <line x1="0" y1="-1" x2="0" y2="3" stroke="#96ffdc" strokeWidth="1.15" />
      </g>
    </>
  );
}

const ORIGAMI_PALETTE = ['#ff8f8f', '#7dc4ff', '#7ce5c5', '#b89eff', '#ffd27d', '#fff0c7'];

function PaperCrane({ main, light, shade }: { main: string; light: string; shade: string }) {
  return (
    <g stroke="#252c54" strokeWidth="1.3" strokeLinejoin="round">
      <path d="M-2-2-24-22-4-11Z" fill={shade} />
      <path d="M-4-3 12-16 19-13 11-11 4 0Z" fill={light} />
      <path d="M-8 0 0 10-21 12Z" fill={shade} />
      <path d="M-8 0 5-3 11 4 0 10Z" fill={main} />
      <path d="M-4 2 8-4 23-18 14 2Z" fill={light} />
      <path d="M-4 2 14 2 8-4Z" fill={main} />
      <path d="M-19 10 0 10-4 2Z" fill={light} />
      <path d="M-2-2-20-19-8 0Z" fill={main} />
      <path d="M12-16 19-13" stroke={gold} strokeWidth="1.4" />
    </g>
  );
}

function Kusudama({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke="#252c54" strokeWidth="1.15" strokeLinejoin="round">
      {[0, 90, 180, 270].map((a, i) => (
        <path key={a} transform={`rotate(${a})`} d="M0 0-5-5 0-14 5-5Z" fill={ORIGAMI_PALETTE[i]} />
      ))}
      <path d="M0-4 4 0 0 4-4 0Z" fill={gold} />
    </g>
  );
}

function Origami({ compact }: Props) {
  const segs = 12;
  const step = 360 / segs;
  return (
    <>
      <circle r="85" fill="none" stroke={gold} strokeWidth="1.8" />
      {Array.from({ length: segs }, (_, i) => {
        const a0 = (i * step - 90) * (Math.PI / 180);
        const a1 = ((i + 1) * step - 90) * (Math.PI / 180);
        const am = (a0 + a1) / 2;
        const p = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
        return (
          <g key={i} stroke="#2a3159" strokeWidth="1.15" strokeLinejoin="round">
            <path d={`M${p(75.8, a0)}L${p(84.2, am)}L${p(75.8, a1)}Z`} fill={ORIGAMI_PALETTE[i % ORIGAMI_PALETTE.length]} />
            <path d={`M${p(75.8, a0)}L${p(84.6, a0)}L${p(84.2, am)}Z`} fill="#fffaf0" />
            <path d={`M${p(84.2, am)}L${p(84.6, a1)}L${p(75.8, a1)}Z`} fill={ORIGAMI_PALETTE[(i + 2) % ORIGAMI_PALETTE.length]} />
          </g>
        );
      })}
      <circle r="75.8" fill="none" stroke="#ffd268" strokeWidth="1.9" />
      <g transform="translate(56 -58) rotate(-14) scale(1.26)">
        <g className={fx.glide}>
          <PaperCrane main="#ff8f9a" light="#ffe6ec" shade="#de5c78" />
        </g>
      </g>
      <g transform="translate(-55 56) rotate(164) scale(1.22)">
        <g className={fx.glide} style={{ animationDelay: '-3s' }}>
          <PaperCrane main="#74b9ff" light="#e0f7ff" shade="#5c6bc0" />
        </g>
      </g>
      <Kusudama x={-60} y={-49} s={0.96} />
      <Kusudama x={62} y={49} s={0.88} />
      {!compact &&
        [
          [0, -82, '#ff8f9a'],
          [0, 82, '#7ce5c5'],
          [-82, 0, '#b89eff'],
          [82, 0, '#ffd27d'],
        ].map(([x, y, c]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            <path d="M0-5.4 5.4 0 0 5.4-5.4 0Z" fill={c as string} stroke="#252c54" strokeWidth="1.1" />
          </g>
        ))}
    </>
  );
}

// ── Dynamic seasonal cycle illustrations (s2, s3, s4, ...) ──────────

function SakuraFlower({ s = 1, tint = '#ffa8c5' }: { s?: number; tint?: string }) {
  return (
    <g transform={`scale(${s})`}>
      <g className={fx.flower}>
        {[0, 72, 144, 216, 288].map((a) => (
          <path
            key={a}
            transform={`rotate(${a})`}
            d="M0 0Q-6.4-5.2-6.8-11.4Q-4-15.4-1-13.2L0-11L1-13.2Q4-15.4 6.8-11.4Q6.4-5.2 0 0Z"
            fill={tint}
            stroke="#8f3054"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
        ))}
        {[0, 72, 144, 216, 288].map((a) => (
          <path
            key={a}
            transform={`rotate(${a})`}
            d="M0-2Q-3-6-2.5-10Q0-7 2.5-10Q3-6 0-2Z"
            fill="#fff2f7"
            opacity=".88"
          />
        ))}
        <circle r="3.5" fill="#ffe072" stroke="#9e5e18" strokeWidth=".95" />
      </g>
    </g>
  );
}

function Sakura({ frame, compact }: Props) {
  return (
    <>
      <Rim frame={frame} />
      <Pair>
        <path
          d="M-8-81Q-38-91-67-64Q-86-43-85-6Q-84 36-58 63"
          fill="none"
          stroke="#592932"
          strokeWidth="4.4"
          strokeLinecap="round"
        />
        <path d="M-82 22Q-92 10-91-4M-68-54Q-56-68-42-74" fill="none" stroke="#6e353f" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M-40-80Q-24-89-16-86Q-22-78-40-80ZM-84 18Q-94 26-90 32Q-80 28-84 18Z" fill="#5fb57a" stroke="#235736" strokeWidth="1" strokeLinejoin="round" />
      </Pair>
      <g transform="translate(0 -82)">
        <path d="M-20 4Q-13-6 0-2Q13-6 20 4L10 6Q0 0-10 6Z" fill="#f5c662" stroke="#854e16" strokeWidth="1.2" strokeLinejoin="round" />
        <SakuraFlower s={1.16} tint="#ffc2d6" />
      </g>
      <g transform="translate(-59 -56)">
        <SakuraFlower s={1.14} tint="#ff94b8" />
      </g>
      <g transform="translate(59 -56)">
        <SakuraFlower s={1.1} tint="#ff9bc0" />
      </g>
      <g transform="translate(-78 24)">
        <SakuraFlower s={0.96} tint="#ffc8da" />
      </g>
      <g transform="translate(76 26)">
        <SakuraFlower s={0.9} tint="#ffb5ce" />
      </g>
      <g transform="translate(58 60)">
        <SakuraFlower s={1.06} tint="#ff8eb5" />
      </g>
      <g transform="translate(-56 60)">
        <SakuraFlower s={1.02} tint="#ffa6c4" />
      </g>
      {!compact && (
        <>
          <g transform="translate(-78 -26) rotate(-18)">
            <SakuraFlower s={0.68} tint="#ffdbe7" />
          </g>
          <g transform="translate(78 -22) rotate(22)">
            <SakuraFlower s={0.68} tint="#ffb5ce" />
          </g>
          {[
            [-36, -90, 0],
            [72, -16, -1.9],
            [-80, 48, -3.5],
          ].map(([x, y, d]) => (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
              <path
                className={fx.petal}
                style={{ animationDelay: `${d}s` }}
                d="M0-5Q4-1 2 5Q0 3-2 5Q-4-1 0-5Z"
                fill="#ffb3ce"
                stroke="#a64166"
                strokeWidth=".65"
              />
            </g>
          ))}
        </>
      )}
      <g transform="translate(0 79)">
        <g className={fx.charm}>
          <path d="M0-1V8" stroke="#c93e6d" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M0 4Q-13-3-14 6Q-6 10 0 5Q6 10 14 6Q13-3 0 4Z" fill="#ff94b8" stroke="#7d2544" strokeWidth="1.15" />
          <path d="M-3.5 9H3.5L7 25Q0 21-7 25Z" fill="#ff7aa8" stroke="#7d2544" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cy="9" r="3.8" fill={gold} stroke="#784210" strokeWidth="1.05" />
        </g>
      </g>
    </>
  );
}

function Hibiscus({ s = 1 }: { s?: number }) {
  return (
    <g transform={`scale(${s})`}>
      <path d="M-3 4Q-18 14-24 2Q-15-6-3 4ZM-2-3Q-14-18-2-22Q6-12-2-3Z" fill="#238a5e" stroke="#124732" strokeWidth="1.15" strokeLinejoin="round" />
      {[0, 72, 144, 216, 288].map((a) => (
        <path
          key={a}
          transform={`rotate(${a})`}
          d="M0 0Q-8.2-6-7.2-13.2Q-2-17 0-15Q2-17 7.2-13.2Q8.2-6 0 0Z"
          fill="#ff6b6b"
          stroke="#7d1f36"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      ))}
      <circle r="4.3" fill="#9e1938" />
      <path d="M0 0 0-9.5" stroke="#ffd86b" strokeWidth="1.7" strokeLinecap="round" />
      <circle cy="-9.8" r="2.2" fill="#fff19c" />
    </g>
  );
}

function Solstice({ frame, compact }: Props) {
  return (
    <>
      <Rim frame={frame} />
      <Pair>
        <g strokeLinejoin="round">
          <path
            d="M0 80C-34 93-69 81-82 48C-92 26-90 4-78-6Q-73 10-76 26C-67 56-40 74-4 76Z"
            fill="#199cc4"
            stroke="#104966"
            strokeWidth="1.45"
          />
          <path
            d="M-82 48Q-68 65-48 64Q-60 74-78 60M-78-4Q-74 16-66 28Q-82 28-84 12"
            fill="#7af2e8"
          />
          <path d="M-79 44Q-64 66-28 74" fill="none" stroke="#f0ffff" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      </Pair>
      <g transform="translate(0 -82) scale(1.06)">
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${i * 30})`}
            d={i % 2 ? 'M-3-8 0-17 3-8Z' : 'M-3.5-8 0-22.5 3.5-8Z'}
            fill={i % 2 ? '#fff4ab' : '#ffc233'}
            stroke="#874810"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        ))}
        <circle r="10.5" fill="#ffb829" stroke="#7d4010" strokeWidth="1.4" />
        <circle r="6.8" fill="#ffe878" />
        <circle cx="-2" cy="-2" r="2.6" fill="#fffdf0" />
      </g>
      <g transform="translate(-66 -42) rotate(-18)">
        <Hibiscus s={0.98} />
      </g>
      <g transform="translate(66 -42) rotate(18) scale(-1 1)">
        <Hibiscus s={0.98} />
      </g>
      <g transform="translate(0 81)">
        <Bead r={6.8} tint="#7df5ec" />
      </g>
      {!compact &&
        [
          [-46, -76, 0],
          [46, -76, -1.5],
          [-86, -14, -2.6],
          [86, -14, -0.8],
        ].map(([x, y, d]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            <circle className={fx.bubble} style={{ animationDelay: `${d}s` }} r="3.6" fill="#d9fffc" stroke="#1f8aa8" strokeWidth=".95" />
          </g>
        ))}
    </>
  );
}

function MapleLeaf({ fill, light, s = 1 }: { fill: string; light: string; s?: number }) {
  return (
    <g transform={`scale(${s})`} stroke="#5e1b18" strokeWidth="1.15" strokeLinejoin="round">
      <path
        d="M0 10 0 4-6 6-5 1-14 0-9-4-12-10-5-8-4-15 0-10 4-15 5-8 12-10 9-4 14 0 5 1 6 6 0 4Z"
        fill={fill}
      />
      <path d="M0 3 0-10M0 0-8-4M0 0 8-4M0 1-5 3M0 1 5 3" stroke={light} strokeWidth="1" fill="none" strokeLinecap="round" />
    </g>
  );
}

function GinkgoLeaf({ s = 1 }: { s?: number }) {
  return (
    <g transform={`scale(${s})`} stroke="#7a4c10" strokeWidth="1.1" strokeLinejoin="round">
      <path d="M0 9 0 2-11-4Q-10-13 0-10Q10-13 11-4L0 2Z" fill="#ffd24d" />
      <path d="M0 1-7-5M0 1-3-8M0 1 3-8M0 1 7-5" stroke="#fff5b8" strokeWidth=".9" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Maple({ frame, compact }: Props) {
  return (
    <>
      <Rim frame={frame} />
      <Pair>
        <path
          d="M-12-81Q-52-88-79-46Q-94-12-78 36Q-62 72-24 81"
          fill="none"
          stroke="#75261e"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <g transform="translate(-80 -4) rotate(-82)">
          <GinkgoLeaf s={1.04} />
        </g>
        <g transform="translate(-62 -50) rotate(-36)">
          <MapleLeaf fill="#cf2e2e" light="#ffbe6b" s={1.12} />
        </g>
        <g transform="translate(-32 -76) rotate(-18)">
          <MapleLeaf fill="#f06f29" light="#ffe285" s={0.82} />
        </g>
        <g transform="translate(-59 56) rotate(-135)">
          <MapleLeaf fill="#d94228" light="#ffd478" s={1.08} />
        </g>
        <g transform="translate(-33 77) rotate(-162)">
          <GinkgoLeaf s={0.88} />
        </g>
      </Pair>
      <g transform="translate(0 -82)">
        <path d="M0-1Q-14-12-20-1Q-14 10 0 3Q14 10 20-1Q14-12 0-1Z" fill="#cf2e2e" stroke="#5e1b18" strokeWidth="1.35" strokeLinejoin="round" />
        <path d="M-14 0Q-8-5 0 0Q8-5 14 0" fill="none" stroke={gold} strokeWidth="1.2" />
        <circle r="5" fill={gold} stroke="#6e3a10" strokeWidth="1.15" />
        <circle cx="-1.3" cy="-1.3" r="1.6" fill="#fff8d1" />
      </g>
      <g transform="translate(0 78)">
        <g className={fx.charm}>
          <path d="M0-2V4" stroke={gold} strokeWidth="2.1" />
          <g transform="scale(1.12)">
            <ellipse cy="11" rx="7.6" ry="8.8" fill="#eb5f24" stroke="#611e14" strokeWidth="1.3" />
            <ellipse cy="11" rx="4.6" ry="8.2" fill="#ffc454" opacity=".88" />
            <path d="M-6.2 5H6.2M-6.2 17H6.2" stroke={gold} strokeWidth="1.5" />
            <path d="M0 20V25" stroke="#b5232b" strokeWidth="2" strokeLinecap="round" />
          </g>
        </g>
      </g>
      {!compact &&
        [
          [42, -80, 0],
          [-78, 26, -2.1],
          [78, 22, -3.8],
        ].map(([x, y, d]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            <path
              className={fx.petal}
              style={{ animationDelay: `${d}s` }}
              d="M0-5 4 0 0 5-4 0Z"
              fill="#f58b32"
              stroke="#6e2218"
              strokeWidth=".7"
            />
          </g>
        ))}
    </>
  );
}

function LaurelLeaf({ shade = false }: { shade?: boolean }) {
  return (
    <g stroke="#6e3b0e" strokeWidth="1.2" strokeLinejoin="round">
      <path
        d="M0 0C-7-4-9-13 0-21C9-13 7-4 0 0Z"
        fill={shade ? '#d68d1e' : '#f5bf38'}
      />
      <path
        d="M0-2C-4.5-6-5.2-12.5 0-19Q2-12 0-2Z"
        fill={shade ? '#ffe078' : '#fff6b8'}
      />
      <path d="M0-1V-17" stroke={shade ? '#8f5212' : '#9c5d16'} strokeWidth=".95" fill="none" strokeLinecap="round" />
    </g>
  );
}

function TopazJewel({ s = 1 }: { s?: number }) {
  return (
    <g transform={`scale(${s})`} stroke="#5e2f0a" strokeWidth="1.25" strokeLinejoin="round">
      <path d="M0-12 9-5 9 5 0 12-9 5-9-5Z" fill="#e89a1c" />
      <path d="M0-8.5 5.8-3.6 5.8 3.6 0 8.5-5.8 3.6-5.8-3.6Z" fill="#ffbe2e" />
      <path d="M0-8.5 5.8-3.6 0 0-5.8-3.6Z" fill="#fff7bf" />
      <path d="M0 0 5.8 3.6 0 8.5-5.8 3.6Z" fill="#b85a0c" />
      <circle cx="-2.2" cy="-3.2" r="1.5" fill="#fffef4" stroke="none" />
    </g>
  );
}

function LaurelGold({ compact }: Props) {
  // Overlapping sculpted 24k laurel sprigs sprouting outside the beveled bezel.
  const angles = [152, 134, 116, 98, 80, 62, 44];
  return (
    <>
      {/* Layered 24k beveled bezel */}
      <circle r="85.6" fill="none" stroke="#66370c" strokeWidth="2.1" />
      <circle r="80" fill="none" stroke="#b87414" strokeWidth="10.8" />
      <circle r="80" fill="none" stroke="#f2ba35" strokeWidth="7.2" />
      <circle r="83.6" fill="none" stroke="#fff3a8" strokeWidth="1.9" />
      <circle r="76.2" fill="none" stroke="#ffe47a" strokeWidth="1.55" />
      <circle r="74.8" fill="none" stroke="#6e3b0e" strokeWidth="1.15" />
      {!compact && (
        <circle
          r="78.2"
          fill="none"
          stroke="#fff9d6"
          strokeWidth="1.35"
          strokeDasharray="0.9 5.6"
          strokeLinecap="round"
        />
      )}
      <circle
        r="80"
        fill="none"
        stroke="#fffef0"
        strokeWidth="2.9"
        strokeDasharray="34 469"
        strokeLinecap="round"
        className={fx.sweep}
      />

      {/* Symmetrical golden laurel wreath + pearl-gold berries */}
      <Pair>
        <path
          d="M-12 85C-50 88-83 62-88 18C-92-14-79-44-60-61"
          fill="none"
          stroke="#75410f"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M-12 85C-50 88-83 62-88 18C-92-14-79-44-60-61"
          fill="none"
          stroke="#f5c642"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {angles.map((a, i) => (
          <g key={a} transform={`rotate(${a}) translate(0 -86.5)`}>
            {/* Inner recessed bronze-gold leaf */}
            <g transform="rotate(30) scale(.84)">
              <LaurelLeaf shade />
            </g>
            {/* Outer sunlit gold leaf */}
            <g transform="rotate(-34) scale(.97)">
              <LaurelLeaf />
            </g>
            {!compact && i % 2 === 1 && (
              <g transform="translate(0 -1.5)">
                <circle r="3.1" fill="#fff5b8" stroke="#7a4510" strokeWidth=".95" />
                <circle cx="-.8" cy="-.9" r="1" fill="#fff" />
              </g>
            )}
          </g>
        ))}
        {/* Flowing swallowtail ribbon ends under the bottom jewel */}
        <path
          d="M-6 84Q-24 96-38 92L-32 85L-40 80Q-22 79-6 78Z"
          fill="#e8aa25"
          stroke="#6b390c"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path d="M-10 83Q-23 89-33 87" fill="none" stroke="#fff4b5" strokeWidth="1.5" strokeLinecap="round" />
      </Pair>

      {/* Top gilded tiara laurel crest */}
      <g transform="translate(0 -82.5)">
        <Pair>
          <path
            d="M-4 3Q-20-7-38-1Q-27-13-12-11Q-20-21-7-22Q-2-13 0-4Z"
            fill="#f5be36"
            stroke="#6e3b0e"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M-9-2Q-19-8-29-5Q-20-12-11-10Z" fill="#fff7bd" />
          <path
            d="M-3-5Q-8-16-16-20Q-9-14-4-10Z"
            fill="#d99120"
            stroke="#6e3b0e"
            strokeWidth=".9"
          />
        </Pair>
        <path
          d="M0-23 4.8-9 13.5-3 4.8 3 0 11.5-4.8 3-13.5-3-4.8-9Z"
          fill="#f7c845"
          stroke="#66370c"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path d="M0-18 3.3-7.5 8.8-3 3.3 1.5 0 7-3.3 1.5-8.8-3-3.3-7.5Z" fill="#fffdf0" />
        <circle cy="-3" r="3.2" fill="#ffd95c" stroke="#7a420d" strokeWidth=".9" />
      </g>

      {/* Bottom royal pronged topaz medallion */}
      <g transform="translate(0 81)">
        <g className={fx.float}>
          <path
            d="M-16.5 0Q-12-9.5 0-12.5Q12-9.5 16.5 0Q12 10.5 0 15.5Q-12 10.5-16.5 0Z"
            fill="#f5c23d"
            stroke="#66370c"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <TopazJewel s={0.98} />
        </g>
      </g>
    </>
  );
}

function MetalLeaf({
  fill,
  highlight,
  stroke,
  vein,
}: {
  fill: string;
  highlight: string;
  stroke: string;
  vein: string;
}) {
  return (
    <g stroke={stroke} strokeWidth="1.2" strokeLinejoin="round">
      <path d="M0 0C-7-4-9-13 0-21C9-13 7-4 0 0Z" fill={fill} />
      <path d="M0-2C-4.5-6-5.2-12.5 0-19Q2-12 0-2Z" fill={highlight} />
      <path d="M0-1V-17" stroke={vein} strokeWidth=".95" fill="none" strokeLinecap="round" />
    </g>
  );
}

function BronzeFrame({ compact }: Props) {
  // Artisan hammered copper-bronze wreath — 3 clean leaf pairs framing a carnelian gem.
  const angles = [148, 126, 104];
  return (
    <>
      <circle r="85.2" fill="none" stroke="#472310" strokeWidth="2" />
      <circle r="80" fill="none" stroke="#854520" strokeWidth="10.2" />
      <circle r="80" fill="none" stroke="#c97b42" strokeWidth="6.8" />
      <circle r="83.2" fill="none" stroke="#ffd2a3" strokeWidth="1.75" />
      <circle r="76.4" fill="none" stroke="#e8a772" strokeWidth="1.4" />
      <circle r="74.9" fill="none" stroke="#4d2612" strokeWidth="1.15" />
      {!compact && (
        <circle
          r="78.2"
          fill="none"
          stroke="#ffe8cc"
          strokeWidth="1.25"
          strokeDasharray="1.4 7.8"
          strokeLinecap="round"
        />
      )}
      <circle
        r="80"
        fill="none"
        stroke="#fff3e0"
        strokeWidth="2.6"
        strokeDasharray="28 475"
        strokeLinecap="round"
        className={fx.sweep}
      />

      <Pair>
        <path
          d="M-12 85C-48 88-79 64-86 24C-88 12-88 2-86-8"
          fill="none"
          stroke="#4f2712"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M-12 85C-48 88-79 64-86 24C-88 12-88 2-86-8"
          fill="none"
          stroke="#d98e52"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {angles.map((a, i) => (
          <g key={a} transform={`rotate(${a}) translate(0 -86.2)`}>
            <g transform="rotate(28) scale(.78)">
              <MetalLeaf fill="#9c552b" highlight="#e39d66" stroke="#4a2410" vein="#633015" />
            </g>
            <g transform="rotate(-32) scale(.88)">
              <MetalLeaf fill="#cf8246" highlight="#ffd3a8" stroke="#4a2410" vein="#783b18" />
            </g>
            {!compact && i === 1 && (
              <g transform="translate(0 -1.5)">
                <circle r="2.7" fill="#ffcf9e" stroke="#522913" strokeWidth=".9" />
                <circle cx="-.7" cy="-.8" r=".9" fill="#fff8ee" />
              </g>
            )}
          </g>
        ))}
        {/* Small riveted shoulder studs on upper rim */}
        <circle cx="-57" cy="-57" r="3.4" fill="#d98f52" stroke="#4a2410" strokeWidth="1.15" />
        <circle cx="-58" cy="-58" r="1.2" fill="#ffe4c4" />
        {/* Crisp bronze ribbon tabs */}
        <path
          d="M-7 83Q-20 92-30 89L-25 83L-31 79Q-18 79-7 78Z"
          fill="#ba6e38"
          stroke="#4a2410"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path d="M-11 82Q-20 87-26 85" fill="none" stroke="#ffd8b0" strokeWidth="1.3" strokeLinecap="round" />
      </Pair>

      {/* Modest hammered bronze top bud crest */}
      <g transform="translate(0 -81.5)">
        <path
          d="M-18 3Q-10-4-5-6L0-16L5-6Q10-4 18 3L8 4Q0-1-8 4Z"
          fill="#d68a4d"
          stroke="#472310"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path d="M0-13L3.4-5L0 2L-3.4-5Z" fill="#ffe0b8" stroke="#5c2e14" strokeWidth=".95" />
        <circle cy="-3" r="2.6" fill="#c95428" stroke="#4a2010" strokeWidth=".9" />
      </g>

      {/* Bottom carnelian cabochon in bronze bezel */}
      <g transform="translate(0 80.5)">
        <path
          d="M-13 0Q-9-8 0-10Q9-8 13 0Q9 8.5 0 12.5Q-9 8.5-13 0Z"
          fill="#c97d42"
          stroke="#472310"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <g stroke="#4d1e0c" strokeWidth="1.15" strokeLinejoin="round">
          <path d="M0-8.5 6.8-3 6.8 3 0 8.5-6.8 3-6.8-3Z" fill="#b8421b" />
          <path d="M0-5.8 4.4-2 0 1.4-4.4-2Z" fill="#ff9f66" />
          <path d="M0 1.4 4.4 2.2 0 6-4.4 2.2Z" fill="#7d250d" />
          <circle cx="-1.6" cy="-2.6" r="1.2" fill="#fff2e4" stroke="none" />
        </g>
      </g>
    </>
  );
}

function SilverFrame({ compact }: Props) {
  // Aristocratic sterling silver & moonstone wreath — 5 pairs, bridging Bronze and Gold.
  const angles = [152, 132, 112, 92, 72];
  return (
    <>
      <circle r="85.6" fill="none" stroke="#2c3c57" strokeWidth="2.1" />
      <circle r="80" fill="none" stroke="#6f809e" strokeWidth="10.6" />
      <circle r="80" fill="none" stroke="#c3d0e6" strokeWidth="7.0" />
      <circle r="83.6" fill="none" stroke="#f5f9ff" strokeWidth="1.85" />
      <circle r="76.2" fill="none" stroke="#dce6f5" strokeWidth="1.5" />
      <circle r="74.8" fill="none" stroke="#31415e" strokeWidth="1.15" />
      {!compact && (
        <circle
          r="78.2"
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.35"
          strokeDasharray="0.9 5.8"
          strokeLinecap="round"
        />
      )}
      <circle
        r="80"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.9"
        strokeDasharray="32 471"
        strokeLinecap="round"
        className={fx.sweep}
      />

      <Pair>
        <path
          d="M-12 85C-50 88-83 62-88 18C-91-8-85-32-72-49"
          fill="none"
          stroke="#324361"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M-12 85C-50 88-83 62-88 18C-91-8-85-32-72-49"
          fill="none"
          stroke="#d8e3f5"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {angles.map((a, i) => (
          <g key={a} transform={`rotate(${a}) translate(0 -86.4)`}>
            <g transform="rotate(30) scale(.82)">
              <MetalLeaf fill="#8a9cb8" highlight="#dce6f7" stroke="#2f3f5c" vein="#4b5e80" />
            </g>
            <g transform="rotate(-33) scale(.93)">
              <MetalLeaf fill="#b8c7de" highlight="#f7fbff" stroke="#2f3f5c" vein="#596d91" />
            </g>
            {!compact && i % 2 === 1 && (
              <g transform="translate(0 -1.5)">
                <circle r="3" fill="#e8f6ff" stroke="#364a6e" strokeWidth=".95" />
                <circle cx="-.8" cy="-.9" r="1" fill="#fff" />
              </g>
            )}
          </g>
        ))}
        {/* Sleek silver ribbon ends */}
        <path
          d="M-6 84Q-22 95-35 91L-29 85L-37 80Q-20 79-6 78Z"
          fill="#aebed6"
          stroke="#2c3c57"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path d="M-10 83Q-22 89-31 87" fill="none" stroke="#f7fbff" strokeWidth="1.45" strokeLinecap="round" />
      </Pair>

      {/* Top sterling crescent crest + ice-sapphire diamond star */}
      <g transform="translate(0 -82)">
        <Pair>
          <path
            d="M-4 3Q-17-6-30-2Q-21-11-9-10Q-14-16-4-16Q-1-10 0-3Z"
            fill="#c9d6eb"
            stroke="#2e3e59"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M-8-2Q-16-7-23-5Q-16-10-9-8Z" fill="#ffffff" />
        </Pair>
        <path
          d="M0-20 4.5-7.5 11.5-2.5 4.5 2.5 0 10-4.5 2.5-11.5-2.5-4.5-7.5Z"
          fill="#dce8fa"
          stroke="#2b3b57"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path d="M0-15 2.8-6 7-2.5 2.8 1 0 5.8-2.8 1-7-2.5-2.8-6Z" fill="#82c4ff" />
        <circle cy="-2.5" r="2.7" fill="#f5fbff" stroke="#2c508a" strokeWidth=".85" />
      </g>

      {/* Bottom moonstone/ice-sapphire medallion in sterling cradle */}
      <g transform="translate(0 81)">
        <g className={fx.float}>
          <path
            d="M-15 0Q-11-9 0-11.5Q11-9 15 0Q11 9.5 0 14Q-11 9.5-15 0Z"
            fill="#c7d4e8"
            stroke="#2c3c57"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <g stroke="#243a66" strokeWidth="1.2" strokeLinejoin="round">
            <path d="M0-9.5 7.5-3.5 7.5 3.5 0 9.5-7.5 3.5-7.5-3.5Z" fill="#4682d4" />
            <path d="M0-6.8 4.8-2.5 0 1.4-4.8-2.5Z" fill="#cceeff" />
            <path d="M0 1.4 4.8 2.6 0 7-4.8 2.6Z" fill="#275096" />
            <circle cx="-1.8" cy="-3" r="1.4" fill="#ffffff" stroke="none" />
          </g>
        </g>
      </g>
    </>
  );
}

export const creativeIllustrations: Partial<Record<FrameOrnament, ComponentType<Props>>> = {
  bronze: BronzeFrame,
  silver: SilverFrame,
  laurel: LaurelGold,
  kitsune: Kitsune,
  celestial: Celestial,
  stainedglass: StainedGlass,
  mushroom: Mushroom,
  clockwork: Clockwork,
  origami: Origami,
  sakura: Sakura,
  solstice: Solstice,
  maple: Maple,
};
