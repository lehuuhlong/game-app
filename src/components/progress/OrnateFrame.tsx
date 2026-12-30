import type { FrameDef } from '@/config/progression/cosmetics';
import { creativeIllustrations } from './CreativeFrames';
import { illustrations } from './FrameIllustrations';
import styles from './OrnateFrame.module.css';

const allIllustrations = { ...illustrations, ...creativeIllustrations };

const amber = ['#8c460e', '#e49217', '#ffd558', '#fff6be'];
const jade = ['#123657', '#197f99', '#40e4df', '#ccfffb'];
const ruby = ['#761437', '#bb183c', '#ff5251', '#ffcb85'];
const orchid = ['#702769', '#b431a2', '#ff83ca', '#ffe4ed'];
const ice = ['#2f357d', '#5465d2', '#83ddff', '#f1fdff'];

export function ornate(frame: FrameDef) {
  return (
    !!allIllustrations[frame.ornament] ||
    frame.source === 'trophy' ||
    frame.source === 'season' ||
    frame.theme === 'tet' ||
    frame.theme === 'christmas' ||
    ['frame-heart', 'frame-flower', 'frame-firework'].includes(frame.id)
  );
}

// All ornaments are centred on an open portrait. Facets and highlights are
// independent paths so even the small leaderboard version has a crisp edge.
function Jewel({ palette: [dark, mid, light, shine] }: { palette: string[] }) {
  return (
    <g>
      <path d="M0-15 13-3 10 6 0 16-10 6-13-3Z" fill="#ffe68e" stroke="#94521c" strokeWidth="1.6" />
      <path d="M0-11 10-2 7 5 0 12-7 5-10-2Z" fill={mid} stroke={dark} />
      <path d="M0-11 10-2 4 0 0-4-5 0-10-2Z" fill={light} />
      <path d="M-10-2-5 0 0 12-7 5ZM10-2 4 0 0 12 7 5Z" fill={dark} />
      <path d="M-5 0 0-5 4 0 0 7Z" fill={light} />
      <path d="M-8-3 0-11-3-4-6-2Z" fill={shine} />
    </g>
  );
}

function Wing({ palette, compact }: { palette: string[]; compact: boolean }) {
  const [dark, mid, light, shine] = palette;
  const feathers = [
    'M-13 80Q-81 79-99 14Q-88 28-69 30Q-55 62-13 80Z',
    'M-8 80Q-65 95-91 47Q-80 54-56 53Q-40 69-8 80Z',
    'M-5 81Q-50 102-70 72Q-56 76-36 68Z',
  ];
  return (
    <g className={styles.wing}>
      {feathers.map((d, i) => (
        <path
          key={d}
          d={d}
          stroke="#93521d"
          strokeWidth="1.6"
          strokeLinejoin="round"
          fill={i === 1 ? '#ffc93e' : '#ffe993'}
        />
      ))}
      <path fill={dark} d="M-24 77Q-77 73-94 24Q-78 40-66 37Q-51 64-24 77Z" />
      <path fill={mid} d="M-29 73Q-79 59-94 24Q-78 40-66 37Q-55 59-29 73Z" />
      <path fill={light} d="M-92 26Q-79 44-61 46L-66 37Q-78 40-92 26ZM-83 53Q-60 79-25 78L-55 56Z" />
      <path fill={shine} d="M-91 28Q-79 40-66 38L-63 42Q-79 41-91 28ZM-85 52Q-66 63-54 58L-43 66Q-65 67-85 52Z" />
      <path fill={mid} d="M-81 57Q-61 77-25 78Q-60 82-81 57ZM-64 76Q-45 92-20 82L-36 72Z" />
      {!compact && <path d="M-77 48Q-60 64-36 71M-58 79Q-38 85-26 81" fill="none" stroke={shine} strokeWidth="1.6" />}
    </g>
  );
}

function Crest({
  palette,
  goat,
  compact,
  envelope = false,
}: {
  palette: string[];
  goat: boolean;
  compact: boolean;
  envelope?: boolean;
}) {
  return (
    <>
      <circle r="79" stroke="#88471c" strokeWidth="11" fill="none" />
      <circle r="79" stroke="#efae30" strokeWidth="8" fill="none" />
      <circle r="81" stroke="#fff3a5" strokeWidth="2.7" fill="none" />
      <circle r="76.5" stroke="#ffd25d" strokeWidth="2" fill="none" />
      <circle
        r="79"
        stroke="white"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="20 477"
        fill="none"
        className={styles.sweep}
      />
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <Wing palette={palette} compact={compact} />
          <path
            d="M-3-76Q-18-72-40-91L-25-89-25-98-8-88Z"
            fill="#ffd456"
            stroke="#93521d"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M-33-89-19-86-23-94-9-85-13-81Z" fill="#fff9cb" />
          <path d="M-19-86-9-85-12-80Z" fill={palette[1]} />
          {goat ? (
            <g>
              <path
                d="M-10-77C-48-85-55-58-40-56C-33-55-33-65-39-64C-34-74-21-68-17-65Z"
                fill="#f7c458"
                stroke="#91501b"
                strokeWidth="1.7"
              />
              <path d="M-15-75Q-47-79-44-60Q-43-74-16-71Z" fill="#fffad1" />
              <path d="M-21-77l-2 7m-7-7v7m-9-5 3 6m-9 0 5 3" stroke="#af6519" strokeWidth="1.3" />
            </g>
          ) : (
            <path d="M-22-77Q-48-88-63-68L-43-72-50-65-23-71Z" stroke="#a05724" fill="#ffde69" />
          )}
          <g transform="translate(-78 -24) rotate(-15) scale(.59 .93)">
            <Jewel palette={palette} />
          </g>
          <path d="M-1 92Q-25 96-39 73L-28 75-31 63-10 72Z" stroke="#8e4a1b" strokeWidth="1.7" fill="#ffd65a" />
          <path d="M-32 77-22 80-27 70-12 76-10 89Z" fill="#fff5c2" />
        </g>
      ))}
      <g transform="translate(0 -82) scale(1.12)">
        <Jewel palette={palette} />
      </g>
      <g transform="translate(0 80)">
        <path
          d="M0-22 8-14 21-13 17 1 11 13 0 20-11 13-17 1-21-13-8-14Z"
          stroke="#84421c"
          strokeWidth="1.8"
          fill="#f6be40"
        />
        <path d="M0-20 8-12 18-11 9-5 0 17-9-5-18-11-8-12Z" fill="#fff6bc" />
        {envelope ? (
          <g transform="rotate(-9)">
            <rect x="-11" y="-15" width="22" height="29" rx="2.5" fill="#cb1631" stroke="#942030" strokeWidth="1.7" />
            <path d="M-10-11Q0-1 10-11M-6 10H6" fill="none" stroke="#ffd879" strokeWidth="1.6" />
            <circle cy="0" r="6" fill="#f9be43" stroke="#fff4af" strokeWidth="1.25" />
            <path d="M-2-2H2V2H-2Z" fill="#ae2430" />
          </g>
        ) : (
          <Jewel palette={palette} />
        )}
      </g>
    </>
  );
}

function Blossom({ rose, color }: { rose?: boolean; color?: string[] }) {
  const [dark, mid, light, shine] = color ?? (rose ? orchid : amber);
  return (
    <g>
      {[0, 72, 144, 216, 288].map((angle) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <path
            d="M0 2C-4-4-15-10-10-18Q-6-24 0-21Q8-24 11-17C14-9 6-5 0 2Z"
            fill={light}
            stroke={mid}
            strokeWidth="1.1"
          />
          <path d="M-9-13Q-11-23 0-19Q8-22 10-15Q2-20-9-13Z" fill={shine} />
          <path d="M-6-13Q-5-4 0 0L4-12 0-8Z" fill={mid} />
          <path d="M0-1-3-10M1-2 5-9" stroke={dark} strokeWidth=".7" fill="none" />
          <circle cx="-3" cy="-10" r="1.4" fill="#ffefd0" stroke="#c48223" strokeWidth=".5" />
        </g>
      ))}
      <circle r="6.2" fill={dark} />
      <circle r="4" fill="#ffb029" />
      <circle cx="-1" cy="-1" r="2.5" fill="#fff9cd" />
    </g>
  );
}

function Wreath({ rose, compact }: { rose: boolean; compact: boolean }) {
  return (
    <g transform={rose ? 'rotate(65)' : undefined}>
      <circle r="80" fill="none" stroke="#906321" strokeWidth="5" />
      <circle r="80" fill="none" stroke="#ffe084" strokeWidth="3" />
      <ellipse rx="85" ry="77" fill="none" stroke="#c48a31" strokeWidth="1.5" transform="rotate(22)" />
      <ellipse rx="86" ry="78" fill="none" stroke="#e0ad46" strokeWidth="1.8" transform="rotate(-32)" />
      {[0, 180].map((rotation) => (
        <g key={rotation} transform={`rotate(${rotation})`}>
          <path
            d="M-84 22Q-87-61-17-79Q3-89 39-78M-57-52Q-38-79-33-95M-78-21Q-94-31-94-44"
            stroke="#8e6026"
            strokeWidth="2.2"
            fill="none"
          />
          {[-103, -88, -66, -52, -29, -13, 7, 24].map((a, i) => (
            <g key={a} transform={`rotate(${a}) translate(0 -81) rotate(${i % 2 ? 130 : 48})`}>
              <path d="M0 1Q-11-10 1-23Q9-11 0 1Z" fill={i % 2 ? '#185758' : '#298874'} stroke="#154a4d" />
              <path d="M0 0Q-8-9 1-23L-1-8Z" fill="#8ac998" />
              <path d="M0 0 1-21" stroke="#ffecad" strokeWidth=".8" />
            </g>
          ))}
          <circle cx="-33" cy="-95" r="4" fill="#f09548" stroke="#ad5324" />
          <circle cx="-94" cy="-44" r="3.5" fill="#f5b34e" stroke="#905830" />
          <g transform="translate(-57 -57)">
            <g className={styles.flower}>
              <Blossom rose={rose} />
            </g>
          </g>
          <g transform="translate(-28 -78) scale(.66)">
            <Blossom rose={rose} />
          </g>
          {!compact && (
            <g transform="translate(-77 -30) scale(.55)">
              <Blossom rose={rose} />
            </g>
          )}
        </g>
      ))}
      {!compact &&
        [0, 1, 2].map((n) => (
          <g key={n} transform={`translate(${63 + n * 10} -48)`}>
            <path
              className={styles.petal}
              style={{ animationDelay: `${-n * 1.9}s` }}
              d="M0 0Q-10-9 0-10Q9-9 0 0"
              fill={rose ? '#f587b9' : '#f9ba2c'}
            />
          </g>
        ))}
    </g>
  );
}

const plum = ['#391857', '#8035b3', '#d171ff', '#ffe4ff'];
const pearl = ['#414c72', '#8497b7', '#e3f6ff', '#ffffff'];
const pine = ['#0c3c46', '#116257', '#4ea880', '#b4edaa'];

function Band({ color: [dark, mid, light, shine], lattice = false }: { color: string[]; lattice?: boolean }) {
  return (
    <>
      <circle r="80" fill="none" stroke={dark} strokeWidth="10" />
      <circle r="80" fill="none" stroke={mid} strokeWidth="7" />
      <circle r="82" fill="none" stroke={light} strokeWidth="2" />
      <circle r="77" fill="none" stroke={shine} strokeWidth="1.6" />
      {lattice &&
        Array.from({ length: 24 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${15 * i})`}
            d="M-9-78v-4h12v3h-7m12-3v4"
            fill="none"
            stroke={shine}
            strokeWidth="1.6"
          />
        ))}
      <circle
        r="80"
        fill="none"
        stroke="white"
        opacity=".9"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="28 475"
        className={styles.sweep}
      />
    </>
  );
}

function Cloud({ color = '#fff2bd' }: { color?: string }) {
  return (
    <path
      d="M-29 3Q-17 3-14-4Q-11-12-4-8Q4-24 12-8Q21-12 23-4Q25 2 36 2Q17 7 8 4C-3 1 5-9 8-4M8 4Q-3 11-12 6L-29 3Z"
      fill={color}
      stroke="#cc8525"
      strokeWidth="1.5"
    />
  );
}

function Charm({ knot }: { knot: boolean }) {
  return (
    <g className={styles.charm} stroke="#a21b23" strokeWidth="2">
      <path d="M0-27V26" />
      <path d="M0 18L-3 37H3Z" fill="#e23424" />
      <circle cy="19" r="3" fill="#ffcb43" />
      {knot ? (
        <>
          <path d="M0-16L16 0 0 16-16 0Z" fill="#ffe090" />
          {[0, 90, 180, 270].map((a) => (
            <path
              transform={`rotate(${a})`}
              key={a}
              d="M-14 2L1-13C8-20-8-20-2-13L13 2Q19 7 19 0Q19-7 13-2L-2 13"
              fill="none"
              strokeWidth="2.7"
            />
          ))}
          <circle r="4" fill="#ffe05c" />
        </>
      ) : (
        <>
          <ellipse rx="16" ry="13" fill="#e83228" />
          <ellipse rx="10" ry="13" fill="none" stroke="#ffbe41" strokeWidth="1.5" />
          <ellipse rx="4" ry="13" fill="none" stroke="#ffdf80" strokeWidth="1.3" />
          <path d="M-7-14H7M-7 13H7" stroke="#ffcc60" strokeWidth="4" />
        </>
      )}
    </g>
  );
}

function Festival({ knot, compact }: { knot: boolean; compact: boolean }) {
  return (
    <>
      <Band color={knot ? ruby : amber} lattice={!compact && !knot} />
      {knot ? (
        <>
          {[0, 180].map((angle) => (
            <g key={angle} transform={`rotate(${angle})`}>
              <path
                d="M-74-15h10v-20h14v-22h22v-13M-72-23h16v-19h16v-22h21v-11M-64-35h8m6-7h10"
                stroke="#a5231d"
                strokeWidth="2.8"
                fill="none"
              />
              <g transform="translate(-75 7) scale(.87)">
                <Charm knot />
              </g>
              <g transform="translate(28 -75)">
                <Cloud />
              </g>
              <g transform="translate(59 -56) scale(.63)">
                <Blossom color={amber} />
              </g>
            </g>
          ))}
        </>
      ) : (
        <>
          <g transform="translate(78 -6)">
            <Charm knot={false} />
          </g>
          <g transform="translate(-61 -50)">
            <Cloud color="#db2b23" />
          </g>
          <g transform="translate(47 62) scale(1.14)">
            <Cloud />
          </g>
          <g transform="translate(-68 40) rotate(-33)">
            <path d="M0 0-28-14Q0-44 28-14Z" fill="#c6162c" stroke="#a54b1d" strokeWidth="2" />
            {[-60, -40, -20, 0, 20, 40, 60].map((a) => (
              <path key={a} transform={`rotate(${a})`} d="M0 0V-29" stroke="#ffb34b" strokeWidth="1.8" />
            ))}
            <path d="M-9-5Q0-15 9-5L0 1Z" fill="#ffe299" />
          </g>
          {[
            [46, -70, 0.74],
            [62, -55, 0.54],
            [30, -82, 0.4],
            [-36, 73, 0.83],
            [-61, 57, 0.6],
            [-14, 84, 0.43],
          ].map(([x, y, r], i) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${r})`}>
              <g className={styles.flower}>
                <Blossom color={[ruby, pine, amber][i % 3]} />
              </g>
            </g>
          ))}
        </>
      )}
    </>
  );
}

function Crystal() {
  return (
    <g>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d="M0 1L-4-11-8-19-2-16 0-24 2-16 8-19 4-11Z" fill="#baf3ff" stroke="#406bb2" strokeWidth="1.2" />
          <path d="M0 0V-21L3-11Z" fill="#fff" />
        </g>
      ))}
      <circle r="5" fill="#fff" stroke="#4679e1" strokeWidth="2" />
    </g>
  );
}

function Holly() {
  return (
    <g>
      {[-64, 0, 64].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path
            d="M0 1Q-7-6-13-6Q-7-13-11-20Q-2-16 0-28Q3-18 11-20Q8-12 13-6Q6-6 0 1Z"
            fill="#116453"
            stroke="#093744"
            strokeWidth="1.5"
          />
          <path d="M0 1L0-26 4-17 9-18 5-11 9-8Z" fill="#51a367" />
          <path d="M0 0V-22" stroke="#ffe791" strokeWidth="1" />
        </g>
      ))}
      {[-6, 5, 0].map((x) => (
        <g key={x} transform={`translate(${x} ${x ? -3 : 5})`}>
          <circle r="5.7" fill="#cf1833" stroke="#801432" strokeWidth="1.5" />
          <circle cx="-1" cy="-2" r="2" fill="#ffbeb5" />
        </g>
      ))}
    </g>
  );
}

function Winter({ id, compact }: { id: string; compact: boolean }) {
  const holly = id === 'frame-holly';
  const fireworks = id === 'frame-firework';
  const polar = /^s\d{1,3}-frame$/.test(id);
  return (
    <>
      {polar ? (
        <Crest palette={ice} goat={false} compact={compact} />
      ) : (
        <Band color={holly ? pine : fireworks ? plum : ice} />
      )}
      {[-1, 1].map((sign) => (
        <g key={sign} transform={`scale(${sign} ${sign})`}>
          {fireworks ? (
            <g transform="translate(55 -58)">
              <g className={styles.burst}>
                {Array.from({ length: 15 }, (_, i) => (
                  <path
                    key={i}
                    transform={`rotate(${24 * i})`}
                    d={i % 2 ? 'M0-8V-21m0-4v-1' : 'M0-4V-15m0-4v-1'}
                    stroke={['#f59632', '#ffe07a', '#ec6099'][i % 3]}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                ))}
              </g>
              <g transform="scale(.68)">
                <Jewel palette={amber} />
              </g>
            </g>
          ) : holly ? (
            <>
              <g transform="translate(0 -80) scale(.85)">
                <Holly />
              </g>
              <g transform="translate(-55 -57) rotate(-40) scale(.72)">
                <Holly />
              </g>
              <g transform="translate(53 -59) rotate(40) scale(.7)">
                <Holly />
              </g>
              <path d="M-30-76Q-65-69-79-23L-83-38Q-71-67-38-82Z" fill="#e23443" stroke="#a7222d" strokeWidth="1.4" />
            </>
          ) : (
            <>
              <g transform={polar ? 'translate(0 -80) scale(.92)' : 'translate(-56 -56)'}>
                <Crystal />
              </g>
              {!polar && (
                <g transform="translate(56 -57) scale(.64)">
                  <Crystal />
                </g>
              )}
              {!compact &&
                [-45, -17, 15, 44].map((x, i) => (
                  <g key={x} transform={`translate(${x} ${polar ? -50 : -79})`}>
                    <circle
                      r={i % 2 ? 2 : 3}
                      className={styles.petal}
                      style={{ animationDelay: `${-i * 1.4}s` }}
                      fill="#e5feff"
                      stroke="#5bbad8"
                    />
                  </g>
                ))}
            </>
          )}
        </g>
      ))}
      {!polar && !holly && (
        <g transform="translate(0 80)">
          <Jewel palette={fireworks ? orchid : ice} />
        </g>
      )}
    </>
  );
}

function Crown({ palette }: { palette: string[] }) {
  return (
    <g transform="translate(0 -78)">
      <path
        d="M-26 5-34-16-16-9-12-19 0-11 12-19 16-9 34-16 26 5Q0 0-26 5Z"
        fill="#e9a32d"
        stroke="#88441b"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M-26 0-30-12-17-4-13-15 0-5 13-15 17-4 30-12 26 0Q0-5-26 0Z" fill="#fff3b1" />
      {[-1, 1].map((x) => (
        <g key={x} transform={`scale(${x} 1)`}>
          <circle cx="34" cy="-16" r="3.3" stroke="#a86017" fill="#ffed7d" />
          <circle cx="13" cy="-19" r="3" stroke="#a86017" fill="#ffec83" />
          <path d="M13-6 18-1 23-6 18-9Z" fill={palette[1]} />
        </g>
      ))}
      <g transform="translate(0 -7) scale(1.06)">
        <Jewel palette={palette} />
      </g>
    </g>
  );
}

function Champion({ kind, compact }: { kind: FrameDef['ornament']; compact: boolean }) {
  const palette =
    kind === 'jade'
      ? jade
      : kind === 'crane'
        ? pearl
        : kind === 'peony'
          ? orchid
          : kind === 'azure'
            ? ice
            : kind === 'phoenix'
              ? ruby
              : plum;
  const floral = kind === 'peony';
  const imperial = kind === 'imperial';
  return (
    <>
      <Band color={imperial ? amber : palette} lattice={!compact && (imperial || kind === 'jade')} />
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          {kind === 'jade' || floral ? (
            <>
              <path d="M-8 85Q-99 58-74-41M-55 62Q-96 53-97 18" stroke="#9b6126" fill="none" strokeWidth="4" />
              {[-111, -95, -79, -63, -47, -31, -15].map((a, i) => (
                <g key={a} transform={`rotate(${a}) translate(0 80) scale(-1 1) rotate(${i % 2 ? 44 : 108})`}>
                  <path
                    d="M0 1Q-9 13 0 27Q12 13 0 1Z"
                    fill={floral ? '#16614f' : jade[1]}
                    stroke="#e4af47"
                    strokeWidth="1.5"
                  />
                  <path d="M0 2V26L5 13Z" fill={floral ? '#83b75d' : jade[2]} />
                </g>
              ))}
              {floral ? (
                [
                  [-78, 7, 0.73],
                  [-60, 55, 1],
                  [-34, 77, 0.6],
                ].map(([x, y, s]) => (
                  <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
                    <g className={styles.flower}>
                      <Blossom color={ruby} />
                      <g transform="rotate(36) scale(.7)">
                        <Blossom rose />
                      </g>
                    </g>
                  </g>
                ))
              ) : (
                <g transform="translate(-68 49) rotate(-42)">
                  <Cloud color="#47cdb7" />
                  <g transform="scale(.85)">
                    <Jewel palette={jade} />
                  </g>
                </g>
              )}
            </>
          ) : (
            <>
              <Wing palette={palette} compact={compact} />
              {kind === 'crane' && (
                <g transform="translate(-70 -37) scale(.91)">
                  <Cloud />
                </g>
              )}
              {kind === 'azure' && (
                <g transform="translate(-78 -20) scale(.88)">
                  <Crystal />
                </g>
              )}
              {kind === 'phoenix' && (
                <path
                  d="M-70 43Q-104 26-94-29Q-91-14-86-11Q-87-37-57-69Q-72-42-65-19Q-72-22-74-28Q-81-4-70 43Z"
                  fill="#fc5b2f"
                  stroke="#b52719"
                  strokeWidth="1.8"
                />
              )}
              {imperial && (
                <g transform="translate(-77 -18) rotate(-18)">
                  <Jewel palette={plum} />
                </g>
              )}
            </>
          )}
          <path d="M0 95Q-31 93-48 63L-28 74-26 60-11 69Z" fill="#ffc841" stroke="#975516" strokeWidth="1.6" />
          <path d="M-36 73-20 81-23 66-11 72-9 90Z" fill="#fff3b6" />
        </g>
      ))}
      <Crown palette={palette} />
      <g transform="translate(0 80) scale(1.3)">
        <Jewel palette={palette} />
      </g>
    </>
  );
}

function Artwork({ frame, compact }: { frame: FrameDef; compact: boolean }) {
  const kind = frame.ornament;
  const Illustration = allIllustrations[kind];
  if (Illustration) return <Illustration frame={frame} compact={compact} />;
  if (frame.source === 'trophy') return <Champion kind={kind} compact={compact} />;
  switch (kind) {
    case 'fan':
    case 'knot':
      return <Festival knot={kind === 'knot'} compact={compact} />;
    case 'holly':
    case 'spark':
    case 'snow':
      return <Winter id={frame.id} compact={compact} />;
    case 'blossom':
    case 'flower':
      return <Wreath rose={kind === 'flower'} compact={compact} />;
    default:
      return (
        <Crest
          palette={kind === 'goat' ? jade : kind === 'heart' ? orchid : ruby}
          goat={kind === 'goat'}
          envelope={kind === 'envelope'}
          compact={compact}
        />
      );
  }
}

export function OrnateFrame({ frame, size }: { frame: FrameDef; size: number }) {
  const compact = size < 54;
  return (
    <svg
      aria-hidden="true"
      viewBox="-104 -104 208 208"
      width={size}
      height={size}
      className="pointer-events-none absolute inset-0 overflow-visible"
    >
      <Artwork frame={frame} compact={compact} />
      {(compact
        ? [[52, -60]]
        : [
            [52, -60],
            [-69, 44],
            [14, 80],
            [-12, -85],
            [83, 3],
          ]
      ).map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path
            className={styles.star}
            style={{ animationDelay: `${-i * 0.71}s` }}
            fill="#fffef0"
            stroke="#e5ae42"
            strokeWidth="1"
            d="M0-13 2-2 11 0 2 2 0 13-2 2-11 0-2-2Z"
          />
        </g>
      ))}
    </svg>
  );
}
