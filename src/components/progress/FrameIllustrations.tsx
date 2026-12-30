import type { ComponentType, ReactNode } from 'react';
import type { FrameDef, FrameOrnament } from '@/config/progression/cosmetics';
import fx from './OrnateFrame.module.css';

type Props = { frame: FrameDef; compact: boolean };
export const gold = '#ffcf62';
export const edge = '#92532a';
export const pearl = '#fff9d9';

// Local artwork uses the portrait centre as its origin. Keep the inner
// opening clear, including while a pendant swings or a wing folds.
export function Rim({ frame, fine = false }: { frame: FrameDef; fine?: boolean }) {
  return (
    <>
      <circle r="80" fill="none" stroke={frame.ring} strokeWidth={fine ? 5 : 10} />
      <circle r="80" fill="none" stroke={frame.accent} strokeWidth={fine ? 2.8 : 6} />
      {!fine && (
        <>
          <circle r="83" fill="none" stroke={gold} strokeWidth="1.7" />
          <circle r="78" fill="none" stroke={pearl} strokeWidth="1.4" />
          <circle r="80" fill="none" stroke={frame.ring} strokeDasharray="1 9.05" strokeWidth="2.6" />
        </>
      )}
      <circle
        r="80"
        fill="none"
        stroke="white"
        strokeWidth="2.8"
        strokeDasharray="31 472"
        strokeLinecap="round"
        className={fx.sweep}
      />
    </>
  );
}

export function Pair({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <g transform="scale(-1 1)">{children}</g>
    </>
  );
}

export function Bead({ x = 0, y = 0, r = 6, tint = '#99dadd' }: { x?: number; y?: number; r?: number; tint?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 6})`}>
      <circle r="6" fill={tint} stroke={edge} strokeWidth=".9" />
      <circle cx="-.6" cy="-1" r="4.9" fill="#fff" opacity=".65" />
      <ellipse cx="-2" cy="-2" rx="2.3" ry="1.7" fill="#fff" />
    </g>
  );
}

export function Star({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M0-16 3-4 10-8 5 0 10 8 3 4 0 16-3 4-10 8-5 0-10-8-3-4Z"
        fill={gold}
        stroke={edge}
        strokeWidth="1.1"
      />
      <path d="M0-13 2-2 7 0 2 2 0 13-2 2-7 0-2-2Z" fill={pearl} />
    </g>
  );
}

function Water({ cool = false }: { cool?: boolean }) {
  return (
    <g strokeLinejoin="round">
      <path
        d="M-4 79Q-34 89-54 67Q-41 71-38 65Q-59 70-76 46Q-68 51-60 48C-87 28-58 7-52 30Q-65 21-65 33Q-62 39-54 34Q-64 60-4 79Z"
        fill={cool ? '#259287' : '#247aca'}
        stroke="#164266"
        strokeWidth="1.4"
      />
      <path d="M-82 42Q-64 64-49 42Q-55 73-82 42M-61 68Q-42 80-37 59Q-36 68-19 76Q-43 88-61 68" fill="#80f3e7" />
      <path
        d="M-76 45Q-67 56-55 48M-53 71Q-44 75-39 68M-74 31Q-69 14-54 27"
        fill="none"
        stroke="#e2fffb"
        strokeWidth="2.7"
        strokeLinecap="round"
      />
    </g>
  );
}

// The two koi swim on opposite arcs, each with its own fins and forked tail.
function Koi({ compact }: Props) {
  return (
    <>
      <circle r="80" fill="none" stroke="#1a5982" strokeWidth="7" />
      <circle r="80" fill="none" stroke="#5ce3db" strokeWidth="4" />
      <circle r="85" fill="none" stroke="#c48845" strokeWidth="1.7" strokeDasharray="40 4" />
      {[0, 180].map((a, i) => (
        <g transform={`rotate(${a})`} key={a}>
          <path
            d="M-76 55Q-51 89-25 88M-57 49Q-49 67-26 67M-78-47Q-60-84-22-87"
            fill="none"
            stroke="#50bfc5"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <g className={fx.swim}>
            <path
              d="M-85-11Q-93 10-72 32C-84 22-101 25-100 1Q-91 12-85-11M-78 15Q-66 11-62 1Q-56 19-75 30Z"
              fill="#fff4cf"
              stroke="#e28740"
              strokeWidth="1.6"
            />
            <path
              d="M-75-6Q-91-26-72-55Q-84-55-98-32Q-98-60-69-62Q-51-64-40-87Q-39-61-60-49Q-74-36-75-6Z"
              fill={i ? '#f1b23a' : '#e94a28'}
              stroke="#984123"
              strokeWidth="1.5"
              className={fx.fin}
            />
            <path
              d="M-77-17C-71-30-60-2-63 16Q-65 34-58 43Q-65 59-82 49C-105 32-88-2-77-17Z"
              fill="#fff9df"
              stroke="#ac5330"
              strokeWidth="1.6"
            />
            <path
              d="M-78-11Q-88 8-80 20Q-70 25-65 13Q-79 9-69-4ZM-75 24Q-92 31-74 43Q-53 41-75 24Z"
              fill={i ? '#fba220' : '#f03e20'}
            />
            <path d="M-87 13Q-96 18-86 32L-80 27Z" fill={i ? '#ed6c15' : '#ab231f'} />
            <path d="M-72 2Q-78 18-73 27M-82 48Q-73 55-59 43" stroke="#d38640" fill="none" strokeWidth="1.5" />
            <circle cx="-79" cy="41" r="2.6" fill="#142f40" />
            <circle cx="-78" cy="40" r=".95" fill="#fff" />
            <path d="M-61 44Q-55 44-50 40M-67 49Q-65 58-56 57" fill="none" stroke="#be612a" strokeWidth="1.3" />
            {!compact && (
              <path
                d="M-85 8q3 5 6 0q3 6 6 0M-85 14q3 5 6 0q3 6 6 0M-91-44Q-86-53-69-59"
                fill="none"
                stroke="#ffd576"
                strokeWidth="1.4"
              />
            )}
          </g>
          <path d="M-38 74Q-8 55 0 84Q-13 99-38 83L-24 78Z" fill="#167766" stroke="#185451" strokeWidth="1.5" />
          <path d="M-29 74Q-21 68-8 75L-19 78ZM-11 80Q-20 86-31 84" fill="#80df9c" />
          <path d="M-20 79L-19 72M-20 79L-14 87M-20 79L-24 86" stroke="#aae9ac" fill="none" />
          <path d="M6 80Q14 69 23 75Q21 88 6 80" fill="#32905f" stroke="#0a554f" />
          <g transform="translate(1 85) rotate(8) scale(.58)">
            <LotusBloom />
          </g>
          {!compact && (
            <>
              <Bead x={24} y={77} r={4} />
              <Bead x={34} y={71} r={2.8} />
            </>
          )}
        </g>
      ))}
    </>
  );
}

function LotusBloom() {
  return (
    <>
      {[-71, 71, -46, 46, -23, 23, 0].map((a, i) => (
        <g key={a} transform={`rotate(${a}) scale(${i < 2 ? 0.76 : i < 5 ? 0.9 : 1})`}>
          <path
            d="M0 2Q-19-10 0-33Q19-10 0 2Z"
            fill={i < 4 ? '#94e8e0' : '#fffaf4'}
            stroke="#af7625"
            strokeWidth="1.6"
          />
          <path d="M0 0Q11-14 0-30Q5-14-4-8Z" fill={i < 4 ? '#37adbf' : '#ffbed4'} />
          <path d="M-2-3Q-8-15 0-30" stroke="#fff" strokeWidth="2.2" fill="none" />
        </g>
      ))}
      <Bead y={-5} r={7} tint="#ed8872" />
    </>
  );
}

function Lotus({ frame, compact }: Props) {
  return (
    <>
      <Rim frame={frame} fine />
      <ellipse rx="89" ry="79" transform="rotate(32)" stroke="#d9a44d" strokeWidth="1.7" fill="none" />
      <ellipse rx="89" ry="79" transform="rotate(-32)" stroke="#d9a44d" strokeWidth="1.7" fill="none" />
      <Pair>
        <path
          d="M-6 87Q-65 93-81 23Q-61 33-65 60Q-51 49-6 87Z"
          fill="#116657"
          stroke="#854c23"
          strokeWidth="1.8"
        />
        <path d="M-70 53Q-50 78-24 80L-50 68-55 58Q-26 68-23 81Q-55 82-70 53Z" fill="#73dbb3" />
        <g transform="translate(-63 54) rotate(-38) scale(.63)">
          <g className={fx.flower}>
            <LotusBloom />
          </g>
        </g>
        <path d="M-83 14Q-96-38-44-67Q-36-88-8-83" stroke="#c58733" strokeWidth="2" fill="none" />
        {!compact &&
          [-61, -47, -33, -19].map((a, i) => (
            <g key={a} transform={`rotate(${a})`}>
              <Bead y={-84} r={i % 2 ? 3.8 : 5} />
            </g>
          ))}
      </Pair>
      <g transform="translate(0 91) scale(1.13)">
        <LotusBloom />
      </g>
      <g transform="translate(0 -75) scale(.73)">
        <LotusBloom />
      </g>
    </>
  );
}

function Lantern({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={fx.charm}>
        <path d="M0-25V22" stroke="#871927" strokeWidth="2" />
        <path d="M0 12L-3 29H3Z" fill="#e33131" stroke="#9e1624" />
        <ellipse rx="13" ry="12" fill="#c31430" stroke="#7c1a2c" strokeWidth="1.8" />
        <ellipse rx="8" ry="12" fill="#ff5023" stroke={gold} strokeWidth="1.5" />
        <ellipse rx="3.5" ry="12" fill="#ff8936" stroke={pearl} />
        <path d="M-6-12H6M-6 12H6" stroke="#fec558" strokeWidth="4" />
        <circle cy="17" r="2.8" fill={gold} />
      </g>
    </g>
  );
}

function Lion({ frame, compact }: Props) {
  return (
    <>
      <Rim frame={frame} />
      <Pair>
        <path
          d="M-15 80Q-38 78-67 46Q-67 59-56 69Q-83 63-90 38Q-83 84-29 93Z"
          fill="#da2332"
          stroke="#8e1023"
          strokeWidth="1.7"
        />
        <path d="M-72 70Q-51 83-25 82L-29 90Z" fill="#ff923c" />
        <Lantern x={-81} y={1} s={compact ? 0.9 : 1.08} />
        <path
          d="M-2 72Q-15 51-31 76Q-36 87-19 87Q-10 79-21 75Q-11 74-6 93H0Z"
          fill={gold}
          stroke={edge}
          strokeWidth="1.5"
        />
      </Pair>
      <g transform="translate(0 -76)">
        <g className={fx.nod}>
          <path
            d="M-24-10Q-40-30-42-9Q-41 3-24 2Q-33 13-19 19L0 27 19 19Q33 13 24 2Q41 3 42-9Q40-30 24-10Q0-37-24-10Z"
            fill="#dc1c27"
            stroke="#86192f"
            strokeWidth="2.1"
          />
          <path d="M-22 10Q0 31 22 10L14 22Q0 36-14 22Z" fill="#fff7d9" stroke="#952227" strokeWidth="1.7" />
          <Pair>
            <circle cx="-16" cy="-1" r="12.5" fill="#fff7dd" stroke="#6d1831" strokeWidth="1.6" />
            <circle cx="-15" r="9" fill="#112c4e" stroke="#ee9b1f" strokeWidth="2" />
            <circle cx="-12" cy="-3" r="3.7" fill="white" />
            <path
              d="M-3-6Q-18-30-36-4Q-37-20-28-17Q-24-27-14-19Q-7-20-3-6Z"
              fill="#fff4d1"
              stroke="#b25429"
              strokeWidth="1.8"
            />
            <path
              d="M-32-2Q-39 10-22 16Q-29 22-7 14L-5 7Q-24 19-32-2Z"
              fill={gold}
              stroke="#983320"
              strokeWidth="1.5"
            />
          </Pair>
          <path d="M-19 14Q0 9 19 14Q0 30-19 14Z" fill="#8c0c25" stroke="#8c0c25" strokeWidth="2" />
          <path d="M-10 15H10L7 19H-7Z" fill="#fff" />
          <ellipse cy="9" rx="8" ry="5" fill="#ef4623" stroke="#95222e" strokeWidth="2" />
          <Bead y={-16} r={7} tint="#ffd363" />
        </g>
      </g>
      <g className={fx.charm}>
        <path d="M0 64 17 81 0 98-17 81Z" stroke={edge} strokeWidth="2" fill={gold} />
        <path d="M0 69 12 81 0 93-12 81Z" fill="#cb1829" />
        <Star y={81} s={0.62} />
      </g>
    </>
  );
}

function Dragon({ frame, compact }: Props) {
  return (
    <>
      <Rim frame={frame} />
      <Pair>
        <path
          d="M-14-78Q-77-65-72-10Q-86-23-85-33Q-88-19-96-16Q-84-75-34-82L-52-97Z"
          fill="#0b7165"
          stroke="#144252"
          strokeWidth="2"
        />
        <path d="M-85-39Q-68-74-24-80L-49-90-40-80Q-73-70-85-39" fill="#79f4c0" />
        <path d="M-69-58Q-79-44-77-31M-56-69Q-64-55-63-48" stroke={gold} fill="none" strokeWidth="2" />
        <Water cool />
        <path
          d="M-5 81Q-47 88-67 55L-53 60Q-55 52-50 49Q-38 69-10 69Z"
          fill="#116963"
          stroke="#154957"
          strokeWidth="2"
        />
        {!compact &&
          [25, 37, 49, 61, 73, 85].map((a) => (
            <path
              key={a}
              transform={`rotate(${a})`}
              d="M-7 76Q0 92 8 76"
              stroke="#ffd669"
              fill="none"
              strokeWidth="1.8"
            />
          ))}
      </Pair>
      <g transform="translate(0 -75)">
        <Pair>
          <path
            d="M-14-4Q-38-9-38-27L-27-18-25-26Q-23-17-10-13Z"
            fill="#f3b839"
            stroke="#8a4e1c"
            strokeWidth="1.8"
          />
          <path d="M-9-7-36-15-29-6-44-4-23 4-32 13-8 10Z" fill="#31bbb3" stroke="#153d54" strokeWidth="2" />
          <path d="M-15 15Q-22 23-38 10C-55-6-64 22-45 17" stroke="#a46716" strokeWidth="2.3" fill="none" />
          <path d="M-15 16Q-26 30-41 16" stroke={gold} strokeWidth="1.7" fill="none" />
        </Pair>
        <path
          d="M0-22 9-13 25-14 19-2 22 6 12 11 10 21 0 26-10 21-12 11-22 6-19-2-25-14-9-13Z"
          fill="#128a7e"
          stroke="#123653"
          strokeWidth="2"
        />
        <Pair>
          <path d="M-22-7-6 0-5 8Q-18 7-22-7Z" fill="#ffe667" stroke="#122c43" strokeWidth="2" />
          <path d="M-17-5-13 5-10-1Z" fill="#16172b" />
          <path d="M-9 14-15 16-12 25-8 19Z" fill={pearl} stroke="#914623" />
        </Pair>
        <path d="M0-18 5-9 0 6-5-9Z" fill="#ffe670" />
        <path d="M-11 12Q0 4 11 12L6 20H-6Z" fill="#69e9be" stroke="#17444b" strokeWidth="2" />
        <path d="M-7 12l4 4m10-4-4 4" stroke="#152c37" strokeWidth="2" />
      </g>
      <g transform="translate(0 80)">
        <g className={fx.float}>
          <path d="M-14 6-17-13-9-7 0-22 7-9 18-17 14 7 0 19Z" fill="#fa5b22" stroke="#ae291d" strokeWidth="1.5" />
          <Bead r={12} tint="#ff8c20" />
        </g>
      </g>
    </>
  );
}

function SwallowBird() {
  return (
    <g className={fx.glide} stroke="#152542" strokeLinejoin="round" strokeWidth="1.4">
      <path d="M-15 0Q-12-22 16-29Q-2-15 2-9L7 0M-9 4Q2 27 24 23Q8 16 7 2Z" fill="#202b55" />
      <path d="M-13-4Q-5-18 9-24L-3-11 0-10-6-4M-6 7Q5 21 20 22Q8 17 5 10Z" fill="#6880b4" stroke="none" />
      <path d="M-28-1-20-5Q-17-13-5-7Q10-2 28-11L15-1 26 8Q13 6 7 5Q-13 13-20 1Z" fill="#17284d" />
      <path d="M-14 2Q-7 9 12 2L-4-2Z" fill="#fff4cb" stroke="none" />
      <path d="M-19-1Q-14-2-8 3L-17 4Z" fill="#ed4f34" stroke="none" />
      <circle cx="-15" cy="-5" r="1.7" fill="white" stroke="none" />
    </g>
  );
}

function Leaves({ angles, tone = '#19836f' }: { angles: number[]; tone?: string }) {
  return (
    <>
      {angles.map((a, i) => (
        <g key={a} transform={`rotate(${a}) translate(0 -81) rotate(${i % 2 ? 118 : 57})`}>
          <path d="M0 1Q-12-9 0-28Q8-12 0 1Z" fill={tone} stroke="#164d45" strokeWidth="1.1" />
          <path d="M0 0Q-7-16 0-26L-2-11Z" fill="#e7de7e" />
        </g>
      ))}
    </>
  );
}

function Swallow({ frame, compact }: Props) {
  return (
    <>
      <Rim frame={frame} fine />
      <path
        d="M-91-12Q-70-90 4-77Q62-76 81-28M-83 24Q-65 84 19 85Q75 70 88 13"
        fill="none"
        stroke="#ad7134"
        strokeWidth="2.2"
      />
      {[0, 180].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d="M-56-51Q-98-9-76 46M-75-23Q-60-56-39-63" fill="none" stroke="#135645" strokeWidth="5" />
          <path d="M-84 29L-75 26M-87 2H-78M-81-26L-70-22" stroke="#e9d960" strokeWidth="3" />
          <Leaves angles={compact ? [-111, -74, -39] : [-109, -91, -76, -64, -51, -40, -28]} tone="#3c8754" />
          <g transform="translate(21 -77) rotate(12) scale(.85)">
            <SwallowBird />
          </g>
          <path d="M3-83Q-32-99-45-82Q-41-85-36-79Q-28-92 3-83" fill="#ec4934" stroke="#962927" />
        </g>
      ))}
    </>
  );
}

function PeachBlossom({ light = false }: { light?: boolean }) {
  return (
    <g className={fx.flower}>
      {[0, 72, 144, 216, 288].map((a) => (
        <path
          key={a}
          transform={`rotate(${a})`}
          d="M0 1C-16-6-10-20-4-18L0-15 3-18C12-19 13-8 0 1Z"
          fill={light ? '#fff2eb' : '#ff9aae'}
          stroke="#ad3355"
          strokeWidth="1.3"
        />
      ))}
      <path d="M0-13 3-4 12-3 5 2 8 10 0 6-8 10-5 1-12-3-3-4Z" fill="#e34372" />
      <circle r="4.5" fill="#ffc438" stroke="#b75c17" />
      <circle r="2" fill={pearl} />
    </g>
  );
}

function Peach({ frame, compact }: Props) {
  return (
    <>
      <Rim frame={frame} fine />
      <circle r="84" fill="none" stroke="#dc9f4d" strokeWidth="2" strokeDasharray="17 3" />
      <path
        d="M-61-52Q-18-62-14-88L20-82 26-98M-7-85Q25-70 48-78L63-59 79-55M38-73L31-55M42-73L47-84M-75 10L-90 24-76 54-47 63-28 89-14 86M-66 54L-38 44M-47 63L-48 82M-75 54L-94 50"
        fill="none"
        stroke="#613342"
        strokeWidth="4.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Leaves angles={[-143, -123, -114, -94, 9, 27, 43]} />
      <Lantern x={76} y={-12} s={1.1} />
      {!compact && <Lantern x={55} y={-43} s={0.6} />}
      {[
        [16, -81, 0.95],
        [41, -74, 0.66],
        [-8, -84, 0.57],
        [-61, 53, 1],
        [-81, 35, 0.62],
        [-43, 70, 0.76],
        [-22, 84, 0.53],
      ].map(
        ([x, y, s], i) =>
          (!compact || i % 3 !== 2) && (
            <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
              <PeachBlossom light={i % 2 === 1} />
            </g>
          ),
      )}
      {!compact &&
        [1, 2, 3].map((i) => (
          <g key={i} transform={`translate(${20 + i * 12} -60)`}>
            <path
              className={fx.petal}
              style={{ animationDelay: `-${i * 1.7}s` }}
              d="M0 0Q-11-9-3-11Q7-10 0 0"
              fill="#f66c9d"
            />
          </g>
        ))}
    </>
  );
}

function IceShard() {
  return (
    <g>
      <path d="M0 5-8-3-4-21 0-29 6-17 8-3Z" fill="#75bdf0" stroke="#4050a5" strokeWidth="1.5" />
      <path d="M0 4-5-4 0-27 2-4Z" fill="#d8ffff" />
      <path d="M0-27 6-15 2-4Z" fill="white" />
      <path d="M0 3 3-9 7-3Z" fill="#6957cb" />
    </g>
  );
}

function Stag({ frame, compact }: Props) {
  return (
    <>
      <Rim frame={frame} />
      <Pair>
        <path
          d="M-6-64C-51-63-64-73-61-98M-50-72Q-80-73-86-48M-40-67Q-49-84-40-93M-21-66Q-30-84-21-90M-59-80Q-75-80-79-68"
          stroke="#324279"
          strokeWidth="7"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M-6-64C-51-63-64-73-61-98M-50-72Q-80-73-86-48M-40-67Q-49-84-40-93M-21-66Q-30-84-21-90M-59-80Q-75-80-79-68"
          stroke="#d3f6ff"
          strokeWidth="4.5"
          fill="none"
          strokeLinecap="round"
        />
        <path d="M-16-66-37-62Q-24-45-10-57Z" fill="#f2f6ff" stroke="#385487" strokeWidth="2" />
        <path d="M-16-61-30-60-15-56Z" fill="#9fb4e8" />
        {[
          [-71, 37, 0.77, -34],
          [-55, 57, 1, -45],
          [-40, 71, 0.75, -8],
          [-25, 75, 0.92, -45],
        ].map(([x, y, s, a]) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
            <IceShard />
          </g>
        ))}
        <path d="M-24 83Q-76 77-83 20Q-74 61-3 75Z" fill="#ace2fd" stroke="#2f5492" strokeWidth="1.8" />
        <path d="M-69 54Q-49 72-12 75Q-51 77-69 54" fill="white" />
        {!compact && (
          <g transform="translate(-83 -11)">
            <g className={fx.float}>
              <Star s={0.68} />
            </g>
          </g>
        )}
      </Pair>
      <path d="M0-85-17-76-12-61-5-51 0-45 5-51 12-61 17-76Z" fill="#e6fbff" stroke="#385487" strokeWidth="2" />
      <path d="M0-82-6-69 0-51 6-69ZM-13-68-6-63-8-60ZM13-68 6-63 8-60ZM-5-51H5L0-45Z" fill="#323a7b" />
      <path d="M0-81 3-70 0-63-3-70Z" fill="#8beaff" />
      <g transform="translate(0 80)">
        <Star s={1.3} />
        <Bead r={7} />
      </g>
    </>
  );
}

function Feather() {
  return (
    <g>
      <path
        d="M0 8C-4-9-19-16-10-31L0-42 10-31C19-16 4-9 0 8Z"
        fill="#0d837e"
        stroke="#173757"
        strokeWidth="1.7"
      />
      <path d="M0 6-9-20 0-39 9-20Z" fill="#30d6b1" />
      <ellipse cy="-23" rx="9" ry="12" fill={gold} stroke={edge} />
      <path d="M0-33Q-15-19 0-13Q15-19 0-33Z" fill="#103057" />
      <circle cy="-21" r="5.4" fill="#8272ed" />
      <circle cx="-2" cy="-23" r="2" fill="#fff" />
      <path d="M0 5V-13" stroke={gold} strokeWidth="1.7" />
    </g>
  );
}

function Peacock({ frame, compact }: Props) {
  return (
    <>
      <Rim frame={frame} />
      <Pair>
        {[-124, -104, -84, -64].map((a, i) => (
          <g key={a} transform={`rotate(${a}) translate(0 -77) rotate(-72) scale(${1 - i * 0.07})`}>
            <g className={fx.fin}>
              <Feather />
            </g>
          </g>
        ))}
        <path
          d="M-4 88Q-49 96-76 50Q-54 66-26 56Q-33 61-23 66L-9 58Z"
          fill="#533b97"
          stroke="#392159"
          strokeWidth="2"
        />
        <path d="M-6 86Q-45 85-63 62Q-29 72-6 70L-17 77Z" fill="#33c5b8" stroke={gold} strokeWidth="2" />
        {!compact && (
          <path
            d="M-9 82Q-48 81-67 58"
            stroke="#fff1bc"
            strokeWidth="3"
            strokeDasharray="1 6"
            strokeLinecap="round"
            fill="none"
          />
        )}
        <path d="M-44-69Q-12-59 0-80M-51-66Q-14-52 0-79" stroke="#e5aa3b" strokeWidth="1.8" fill="none" />
        <Bead x={-28} y={-62} r={4.3} />
      </Pair>
      <g transform="translate(0 -70) scale(.77)">
        <Feather />
      </g>
      <Pair>
        <g transform="translate(-4 72) rotate(-106) scale(.91)">
          <Feather />
        </g>
        <g transform="translate(0 74) rotate(-137) scale(.78)">
          <Feather />
        </g>
        <path fill="none" stroke="#d69d37" strokeWidth="2" d="M0 59Q-5 54-5 49" />
        <circle cx="-5" cy="49" r="2.6" fill="#46edde" stroke="#164363" />
      </Pair>
      <path
        d="M0 98C-27 82-4 75-7 64C-11 50 11 50 7 64C4 75 27 82 0 98Z"
        fill="#37277d"
        stroke="#ffc854"
        strokeWidth="2.4"
      />
      <path d="M0 94Q-13 84 0 69Q13 84 0 94" fill="#12a6bc" />
      <path d="M0 91Q-8 85 0 79Q8 85 0 91M-6 59L0 61 6 59 0 68Z" fill={pearl} />
      <path d="M-3 64 0 61 3 64 0 69Z" fill="#ffa53c" />
      <circle cx="-4" cy="61" r="1.8" fill="#142935" />
      <circle cx="4" cy="61" r="1.8" fill="#142935" />
    </>
  );
}

function Butterfly() {
  return (
    <g>
      <Pair>
        <g className={fx.flutter}>
          <path
            d="M0-2C-9-26-41-34-38-24Q-34-7-21 0Q-37 8-22 20L-22 29Q-15 21-11 22Q1 20 0-2Z"
            fill="#172059"
            stroke="#111635"
            strokeWidth="1.7"
          />
          <path
            d="M-3-3Q-11-23-34-25Q-30-4-3-3M-3 0C-29-5-27 16-15 18Q-7 19-3 0"
            fill="#497ef5"
            stroke="#96e8ff"
            strokeWidth="1.3"
          />
          <path d="M-2-3-32-23-22-9ZM-4 0Q-23 0-20 13L-4 4Z" fill="#39e1fe" />
          <path d="M-2-2-33-24M-4-5-17-20M-2-3-24-6M-4 0-17 15M-3 1-23 5" stroke="#272673" strokeWidth="1.45" />
          <path d="M-31-22l5 1-1 4-3-1ZM-21 8l5 3-4 4Z" fill="#fff" />
          <path
            d="M-35-16Q-31-4-19-1M-27 8Q-27 14-20 19"
            stroke="#e5f6ff"
            strokeWidth="2"
            fill="none"
            strokeDasharray="2 3"
          />
        </g>
        <path d="M0-6Q-1-17-9-17" fill="none" stroke="#14132c" strokeWidth="1.4" />
      </Pair>
      <path d="M0-9Q7 0 0 16Q-7 0 0-9Z" fill="#23195d" stroke={gold} strokeWidth="1.4" />
      <Bead y={-7} r={3} />
    </g>
  );
}

function Morpho({ frame, compact }: Props) {
  return (
    <>
      <Rim frame={frame} fine />
      <ellipse rx="86" ry="75" fill="none" stroke="#7f70ce" strokeWidth="2" transform="rotate(52)" />
      <ellipse
        rx="90"
        ry="78"
        fill="none"
        stroke="#4f82ca"
        strokeWidth="2"
        transform="rotate(-35)"
        strokeDasharray="1 7"
        strokeLinecap="round"
      />
      <Pair>
        <path
          d="M0 80Q-56 93-77 40C-64 57-57 42-51 65Q-34 56-33 73Z"
          fill="#9294fd"
          stroke="#443370"
          strokeWidth="1.3"
        />
        <path d="M-76 41Q-46 88-15 79" stroke="#e0fbff" strokeWidth="2.1" fill="none" />
        {!compact && (
          <>
            <Bead x={-82} y={5} r={4} />
            <Bead x={-80} y={-8} r={3} />
          </>
        )}
      </Pair>
      <g transform="translate(-42 -68) rotate(-26) scale(.69)">
        <Butterfly />
      </g>
      <g transform="translate(48 63) rotate(39) scale(1.03)">
        <Butterfly />
      </g>
      <g transform="translate(46 -67)">
        <Star s={0.67} />
      </g>
    </>
  );
}

function TeaRose({ cream = false }: { cream?: boolean }) {
  const shadow = cream ? '#9b6150' : '#821941',
    mid = cream ? '#efb592' : '#cf3a66',
    light = cream ? '#fff3d6' : '#ff8fab',
    shine = cream ? '#fffdf2' : '#ffdbdb';
  return (
    <g strokeLinejoin="round" strokeWidth="1.3" stroke={shadow}>
      <path
        d="M-8-19Q-3-24 6-20Q18-21 18-10Q26-6 20 5Q22 17 10 17Q0 25-8 19Q-19 19-19 8Q-27-2-18-10Q-17-20-8-19Z"
        fill={light}
      />
      <path d="M-18-4Q-20-16-9-18Q1-17 3-10Q17-15 18-3Q20 10 8 13Q-6 23-15 9Z" fill={mid} />
      <path d="M-21 3Q-14-14 3-11Q-6-19-13-15Q1-29 14-9Q0-11-1 4Q-17 7-21 3Z" fill={light} />
      <path d="M-15-2C-5-14 16-13 11 5Q3 18-7 12Q-18 7-15-2Z" fill={mid} />
      <path d="M-20 1Q-8 16 8 7L5 16Q-10 23-20 1ZM-11 1Q-9-11 6-6Q13 5-1 9Q7 3 0-2Q-4-4-11 1Z" fill={light} />
      <path d="M-6 3Q-3-3 1 2Q-1 6-6 3Z" fill={shadow} />
      <path
        d="M-18-7Q-24 4-12 6M-3-19Q4-21 10-15M-7 16Q5 19 11 7M10 3Q12-4 6-6"
        fill="none"
        stroke={shine}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </g>
  );
}

function Rose({ frame, compact }: Props) {
  return (
    <>
      <Rim frame={frame} fine />
      {[22, -32].map((a) => (
        <ellipse
          key={a}
          transform={`rotate(${a})`}
          rx="87"
          ry="77"
          fill="none"
          stroke="#c39152"
          strokeWidth="1.6"
        />
      ))}
      {[0, 180].map((n) => (
        <g key={n} transform={`rotate(${n - 8})`}>
          <path
            d="M-86 17Q-64-61-19-76L14-93M-62-48Q-81-43-96-19M-55-60Q-63-73-55-86M-43-63Q-10-67 17-84"
            fill="none"
            stroke="#38544c"
            strokeWidth="1.7"
          />
          <Leaves angles={compact ? [-82, -44, -14] : [-89, -77, -64, -47, -39, -20, -11, -1]} tone="#235258" />
          {!compact && (
            <>
              <Bead x={-56} y={-85} r={3.5} />
              <Bead x={-91} y={-23} r={4} />
              <Bead x={14} y={-92} r={3} />
            </>
          )}
          <g transform="translate(-73 -29) scale(.68)">
            <TeaRose cream />
          </g>
          <g transform="translate(-22 -79) scale(.7) rotate(60)">
            <TeaRose />
          </g>
          <g transform="translate(-48 -61) rotate(-22)">
            <g className={fx.flower}>
              <TeaRose cream={n === 0} />
            </g>
          </g>
        </g>
      ))}
    </>
  );
}

function Luna({ frame, compact }: Props) {
  return (
    <>
      <Rim frame={frame} />
      <circle
        r="91"
        stroke="#bd8142"
        strokeWidth="1.8"
        strokeDasharray="1 8.53"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M-69-42C-89 6-48 92 18 70Q-44 111-86 41Q-105 2-69-42Z"
        fill="#fbcc60"
        stroke="#a96632"
        strokeWidth="2"
      />
      <path d="M-76-29Q-106 59-7 80Q-84 75-88 14Z" fill="#fff6cb" />
      <path d="M-17-76Q8-39 39-70Q55-32 79-24M15-79Q25-56 51-63" stroke="#be7830" strokeWidth="1.5" fill="none" />
      <g transform="translate(6 -62)">
        <g className={fx.charm}>
          <path d="M0 0V7" stroke={edge} strokeWidth="1.6" />
          <Star y={8} s={0.54} />
        </g>
      </g>
      <Star x={38} y={-70} s={1.3} />
      <Star x={76} y={-26} s={0.7} />
      <Star x={-56} y={58} s={1.26} />
      <g className={fx.orbit}>
        <g transform="translate(-52 -62) rotate(-28)">
          <circle r="12.5" fill="#825ac1" stroke="#39185b" strokeWidth="1.6" />
          <path d="M-10-6Q1-12 10-4L4-10Q-6-14-10-6M-7 7Q1 12 9 6" fill="#f7b3e1" />
          <ellipse rx="23" ry="4.6" stroke={gold} fill="none" strokeWidth="3" />
        </g>
        {!compact && (
          <>
            <Star x={58} y={56} s={0.74} />
            <Bead x={67} y={38} r={3.5} />
          </>
        )}
      </g>
    </>
  );
}

function Shell({ frame, compact }: Props) {
  return (
    <>
      <Rim frame={frame} />
      <Pair>
        <Water />
        <path d="M-15 86Q-72 86-93 5Q-84 90-15 89" fill="#2ba9ae" stroke="#006074" strokeWidth="1.5" />
        <path d="M-35-72Q-18-56 0-76M-60-55Q-33-42-20-69" fill="none" stroke="#da933f" strokeWidth="1.4" />
        <Bead x={-30} y={-55} r={4} />
        {!compact &&
          [
            [-80, -7, 5],
            [-90, -31, 3],
            [-70, -32, 4],
          ].map(([x, y, r], i) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <g className={fx.bubble} style={{ animationDelay: `-${i * 1.3}s` }}>
                <Bead r={r} />
              </g>
            </g>
          ))}
      </Pair>
      <g transform="translate(0 92)">
        {[-66, -44, -22, 0, 22, 44, 66].map((a, i) => (
          <g transform={`rotate(${a}) scale(${1 - Math.abs(i - 3) * 0.075})`} key={a}>
            <path
              d="M0 0-10-26Q-6-40 0-35Q8-38 10-26Z"
              fill={i % 2 ? '#ffc6a9' : '#ff92a5'}
              stroke="#bb5345"
              strokeWidth="1.6"
            />
            <path d="M0-5-4-28 0-32 4-28Z" fill="#ffeecf" />
          </g>
        ))}
        <path d="M-27-8Q0 13 27-8Q16 13 0 9Q-16 13-27-8Z" fill="#f98b87" stroke="#aa532b" strokeWidth="1.5" />
        <g className={fx.float}>
          <Bead y={-11} r={11} tint="#d292e6" />
        </g>
      </g>
      <g transform="translate(0 -80)">
        <path
          d="M-21-6-6-7 0-21 6-7 21-6 10 3 14 18 0 10-14 18-10 3Z"
          stroke="#bc4d36"
          strokeWidth="2"
          fill="#ff8d55"
        />
        <path
          d="M0-14V1L14-4M0 1-14-4M0 1-9 13M0 1 9 13"
          fill="none"
          stroke="#fff1ac"
          strokeWidth="2.3"
          strokeDasharray="2 2"
        />
        <Bead r={4} />
      </g>
    </>
  );
}

export const illustrations: Partial<Record<FrameOrnament, ComponentType<Props>>> = {
  koi: Koi,
  lotus: Lotus,
  lion: Lion,
  dragon: Dragon,
  swallow: Swallow,
  peach: Peach,
  stag: Stag,
  peacock: Peacock,
  morpho: Morpho,
  rose: Rose,
  luna: Luna,
  shell: Shell,
};
