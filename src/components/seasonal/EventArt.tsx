/**
 * Holiday art for the seasonal themes: a thin band under the navbar and a larger emblem
 * for the event banner. Flat SVG in the muted theme colors (no gradients or glows).
 */

import type { ThemeId } from "@/config/progression/events";

/** Repeating band drawn under the navbar while an event runs. */
export function EventStrip({ theme }: { theme: ThemeId }) {
  const id = `strip-${theme}`;
  let tile: React.ReactNode;
  let tileW = 48;
  switch (theme) {
    case "christmas":
      tileW = 56;
      tile = (
        <g>
          <path d="M0 2 Q14 10 28 2 T56 2" fill="none" stroke="#5f8a6a" strokeWidth="1.2" />
          <circle cx="10" cy="6.5" r="2.2" fill="#b45a5a" />
          <circle cx="28" cy="2.6" r="2" fill="#d9c98a" />
          <circle cx="44" cy="6.5" r="2.2" fill="#8fb3d9" />
        </g>
      );
      break;
    case "newyear":
      tile = (
        <g fill="#d9c98a">
          <path d="M8 2 9 4.5 11.5 5.5 9 6.5 8 9 7 6.5 4.5 5.5 7 4.5Z" />
          <circle cx="24" cy="5" r="1" fill="#b4a6e0" />
          <path d="M36 1.5 36.8 3.7 39 4.5 36.8 5.3 36 7.5 35.2 5.3 33 4.5 35.2 3.7Z" fill="#b4a6e0" />
        </g>
      );
      break;
    case "tet":
      tileW = 60;
      tile = (
        <g>
          <path d="M0 3h60" stroke="#b5564e" strokeWidth="1" />
          {[12, 42].map((x) => (
            <g key={x} transform={`translate(${x} 5)`} fill="#e3c46e">
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse key={a} cx="0" cy="-2.2" rx="1.4" ry="2.1" transform={`rotate(${a})`} />
              ))}
              <circle r="0.9" fill="#b5564e" />
            </g>
          ))}
          <rect x="26" y="1" width="6" height="8" rx="1" fill="#b5564e" />
          <circle cx="29" cy="4.5" r="1.1" fill="#d9b56a" />
        </g>
      );
      break;
    case "midautumn":
      tileW = 64;
      tile = (
        <g>
          <path d="M0 1.5h64" stroke="#c28a4e" strokeWidth="0.8" />
          {[14, 46].map((x, i) => (
            <g key={x}>
              <path d={`M${x} 1.5v2`} stroke="#c28a4e" strokeWidth="0.8" />
              <ellipse cx={x} cy="7" rx="3.2" ry="3.6" fill={i ? "#d9a35e" : "#c2704e"} />
            </g>
          ))}
        </g>
      );
      break;
    case "halloween":
      tile = (
        <g>
          <path d="M6 7C6 3 9 1.5 12 2 11 5.5 9.5 7.5 6 7Z" fill="#b8794a" />
          <circle cx="26" cy="5" r="2.6" fill="#c28a4e" />
          <path d="M26 2.2v-1" stroke="#5f8a6a" strokeWidth="1" />
          <path d="M38 6C38 3 41 2 43 2.5 42.5 5 41 6.5 38 6Z" fill="#8a7aa8" />
        </g>
      );
      break;
    case "valentine":
    case "womensday":
      tile = (
        <g fill={theme === "valentine" ? "#d59aaa" : "#cf9ab3"}>
          <path d="M12 8S7.5 5 7.5 3.2A2.2 2.2 0 0 1 12 2.5a2.2 2.2 0 0 1 4.5.7C16.5 5 12 8 12 8Z" />
          <circle cx="32" cy="5" r="1.2" fill="#8fae8a" />
        </g>
      );
      break;
    case "summer":
      tile = (
        <g>
          <path d="M0 6 Q6 3 12 6 T24 6 T36 6 T48 6" fill="none" stroke="#8fc1cf" strokeWidth="1.2" />
          <circle cx="30" cy="3" r="1.6" fill="#d9b56a" />
        </g>
      );
      break;
    default:
      // reunification, nationalday: small golden stars on a red rule
      tile = (
        <g>
          <path d="M0 5h48" stroke="#a9504a" strokeWidth="0.9" />
          <path d="m24 1 1 2.1 2.3.3-1.7 1.6.4 2.3L24 6.2l-2 1.1.4-2.3-1.7-1.6 2.3-.3Z" fill="#d9b56a" />
        </g>
      );
  }
  return (
    <svg className="pointer-events-none absolute inset-x-0 -bottom-[10px] h-[10px] w-full" aria-hidden="true">
      <defs>
        <pattern id={id} width={tileW} height="10" patternUnits="userSpaceOnUse">
          {tile}
        </pattern>
      </defs>
      <rect width="100%" height="10" fill={`url(#${id})`} />
    </svg>
  );
}

/** Larger illustration for the event banner and the Event tab. */
export function EventEmblem({ theme, size = 160 }: { theme: ThemeId; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 160 160", "aria-hidden": true as const };
  const ring = <circle cx="80" cy="80" r="74" fill="none" stroke="rgba(226,232,240,0.14)" />;
  switch (theme) {
    case "christmas":
      return (
        <svg {...common}>
          {ring}
          <path d="M80 30 112 80H96l22 32H42l22-32H48Z" fill="#4f7a5c" />
          <rect x="72" y="112" width="16" height="16" rx="2" fill="#7a5a44" />
          <path d="m80 18 3 6.5 7 1-5 5 1.2 7L80 34l-6.2 3.5 1.2-7-5-5 7-1Z" fill="#d9c98a" />
          {[[66, 66, "#b45a5a"], [92, 74, "#8fb3d9"], [74, 92, "#d9c98a"], [100, 100, "#b45a5a"], [58, 104, "#8fb3d9"]].map(([x, y, c], i) => (
            <circle key={i} cx={x as number} cy={y as number} r="4" fill={c as string} />
          ))}
          {[[28, 40], [132, 52], [124, 124], [36, 120]].map(([x, y], i) => (
            <path key={i} d={`M${x} ${y - 6}v12M${x - 5.2} ${y - 3}l10.4 6M${x - 5.2} ${y + 3}l10.4-6`} stroke="#dbe8f5" strokeWidth="1.4" strokeLinecap="round" />
          ))}
        </svg>
      );
    case "newyear":
      return (
        <svg {...common}>
          {ring}
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i * Math.PI) / 6;
            return <path key={i} d={`M${80 + Math.cos(a) * 18} ${70 + Math.sin(a) * 18}L${80 + Math.cos(a) * 44} ${70 + Math.sin(a) * 44}`} stroke={i % 2 ? "#b4a6e0" : "#d9c98a"} strokeWidth="2.4" strokeLinecap="round" />;
          })}
          <circle cx="80" cy="70" r="6" fill="#d9c98a" />
          <path d="M80 118v20" stroke="#8d84c9" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 5" />
          <circle cx="36" cy="40" r="2.5" fill="#d9c98a" />
          <circle cx="128" cy="116" r="2.5" fill="#b4a6e0" />
        </svg>
      );
    case "tet":
      return (
        <svg {...common}>
          {ring}
          <path d="M26 46c24 6 48 22 62 50M60 60c4-10 12-16 22-18M78 80c10-6 22-6 32 0" stroke="#6b4e3a" strokeWidth="3" fill="none" strokeLinecap="round" />
          {[[44, 50], [62, 58], [82, 44], [70, 78], [100, 76], [88, 96], [36, 40]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`} fill="#e3c46e">
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse key={a} cx="0" cy="-4.5" rx="2.8" ry="4.2" transform={`rotate(${a})`} />
              ))}
              <circle r="1.8" fill="#b5564e" />
            </g>
          ))}
          <rect x="98" y="92" width="30" height="40" rx="3" fill="#b5564e" />
          <path d="M98 100l15 10 15-10" fill="none" stroke="#d9b56a" strokeWidth="1.6" />
          <circle cx="113" cy="116" r="5" fill="#d9b56a" />
        </svg>
      );
    case "midautumn":
      return (
        <svg {...common}>
          {ring}
          <circle cx="96" cy="58" r="30" fill="#efe4bf" />
          <circle cx="86" cy="50" r="5" fill="#e0d2a4" />
          <circle cx="104" cy="68" r="3.5" fill="#e0d2a4" />
          <path d="M52 20v26" stroke="#c28a4e" strokeWidth="1.5" />
          <ellipse cx="52" cy="70" rx="20" ry="24" fill="#c2704e" />
          <path d="M32 70h40M52 46v48" stroke="#e2bd84" strokeWidth="1.2" />
          <rect x="44" y="44" width="16" height="4" rx="1" fill="#e2bd84" />
          <rect x="44" y="92" width="16" height="4" rx="1" fill="#e2bd84" />
          <path d="M52 96v14" stroke="#e2bd84" strokeWidth="1.2" />
          <ellipse cx="112" cy="118" rx="12" ry="14" fill="#d9a35e" />
        </svg>
      );
    case "halloween":
      return (
        <svg {...common}>
          {ring}
          <ellipse cx="80" cy="92" rx="38" ry="30" fill="#b8794a" />
          <path d="M80 62c0 20 0 40 0 60M62 66c-6 14-6 38 0 52M98 66c6 14 6 38 0 52" stroke="#9c6a3f" strokeWidth="2" fill="none" />
          <path d="M80 62c0-8 4-14 10-16" stroke="#5f8a6a" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M30 38C30 24 40 18 52 20 49 32 43 40 30 38Z" fill="#8a7aa8" />
          <path d="M124 40c0-12 8-18 18-16-2 10-8 16-18 16Z" fill="#9c6a3f" />
        </svg>
      );
    case "valentine":
    case "womensday":
      return (
        <svg {...common}>
          {ring}
          {theme === "valentine" ? (
            <>
              <path d="M80 122S38 94 38 66a20 20 0 0 1 42-10 20 20 0 0 1 42 10c0 28-42 56-42 56Z" fill="#c07a8c" />
              <path d="M118 44s-10-7-10-14a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 7-10 14-10 14Z" fill="#e3b3bf" />
            </>
          ) : (
            <>
              <path d="M80 130V78M80 104c-10-2-18-10-20-20M80 96c10-2 16-8 18-16" stroke="#6f8f6a" strokeWidth="3" fill="none" strokeLinecap="round" />
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse key={a} cx="80" cy="50" rx="11" ry="16" fill="#cf9ab3" transform={`rotate(${a} 80 62)`} />
              ))}
              <circle cx="80" cy="62" r="8" fill="#b97a96" />
            </>
          )}
        </svg>
      );
    case "summer":
      return (
        <svg {...common}>
          {ring}
          <circle cx="80" cy="62" r="22" fill="#d9b56a" />
          {Array.from({ length: 10 }, (_, i) => {
            const a = (i * Math.PI) / 5;
            return <path key={i} d={`M${80 + Math.cos(a) * 30} ${62 + Math.sin(a) * 30}L${80 + Math.cos(a) * 40} ${62 + Math.sin(a) * 40}`} stroke="#d9b56a" strokeWidth="3" strokeLinecap="round" />;
          })}
          <path d="M20 112q15-10 30 0t30 0 30 0 30 0M20 128q15-10 30 0t30 0 30 0 30 0" stroke="#8fc1cf" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          {ring}
          <circle cx="80" cy="80" r="48" fill="#a9504a" />
          <path d="m80 46 8.5 17.5 19.3 2.8-14 13.6 3.3 19.2L80 90l-17.1 9.1 3.3-19.2-14-13.6 19.3-2.8Z" fill="#d9b56a" />
        </svg>
      );
  }
}
