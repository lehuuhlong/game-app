/**
 * Small line icons for game screens, HUD chips, guides and result overlays: one SVG set that
 * replaces emoji (DESIGN.md: icons are SVG, never emoji or unicode glyphs). Every icon draws in
 * `currentColor` on a 24-unit grid; size and colour come from the caller.
 */

export type GlyphName =
  | "trophy"
  | "bolt"
  | "sparkle"
  | "star4"
  | "flame"
  | "check"
  | "close"
  | "hourglass"
  | "heart"
  | "rocket"
  | "shield"
  | "target"
  | "book"
  | "brick"
  | "keyboard"
  | "phone"
  | "angle"
  | "bulb"
  | "burst"
  | "arrows-h"
  | "arrows-v"
  | "arrows-d1"
  | "arrows-d2"
  | "trident"
  | "question"
  | "joystick"
  | "ufo"
  | "box"
  | "dino"
  | "bird"
  | "parachute"
  | "gem"
  | "medal"
  | "flag"
  | "mine"
  | "skull"
  | "star"
  | "crown"
  | "ghost"
  | "gamepad"
  | "sword"
  | "cat"
  | "invader"
  | "robot"
  | "orb"
  | "planet"
  | "bomb"
  | "coins"
  | "cash"
  | "hammer"
  | "wrench"
  | "plane"
  | "island"
  | "gift"
  | "briefcase"
  | "medical"
  | "car"
  | "castle"
  | "trend-down"
  | "dice"
  | "lock"
  | "building"
  | "house"
  | "hotel"
  | "refresh"
  | "alert"
  | "pin"
  | "users"
  | "exit";

const PATHS: Record<GlyphName, React.ReactNode> = {
  trophy: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
      <path d="M16 6h3a3 3 0 0 1-3 4M8 6H5a3 3 0 0 0 3 4M12 13v4M8.5 20h7M9.5 17h5" />
    </>
  ),
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" fill="currentColor" />,
  sparkle: (
    <>
      <path d="M11 4c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7Z" fill="currentColor" />
      <path d="M19 2.5v3.5M17.25 4.25h3.5" />
    </>
  ),
  star4: <path d="M12 3c.6 4.6 3.4 7.4 9 9-5.6 1.6-8.4 4.4-9 9-.6-4.6-3.4-7.4-9-9 5.6-1.6 8.4-4.4 9-9Z" fill="currentColor" />,
  flame: (
    <path
      d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.2 2.2-5.3 3.6-7.3.4 1.9 1.4 3 2.5 3.4C11.5 7.4 12.6 4.6 15 3c-.2 3 1.2 4.7 2.4 6.4 1 1.4 1.6 3 1.6 4.8C19 18.2 16 21 12 21Z"
      fill="currentColor"
      fillOpacity={0.25}
    />
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  hourglass: (
    <path d="M7 3h10M7 21h10M8 3v2.5a4 4 0 0 0 1.6 3.2L12 12l2.4-3.3A4 4 0 0 0 16 5.5V3M8 21v-2.5a4 4 0 0 1 1.6-3.2L12 12l2.4 3.3a4 4 0 0 1 1.6 3.2V21" />
  ),
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" fill="currentColor" />,
  rocket: (
    <>
      <path d="M12 3c3 2 4.5 5.5 4.5 9.5L14 16h-4l-2.5-3.5C7.5 8.5 9 5 12 3Z" />
      <circle cx="12" cy="9" r="1.6" />
      <path d="M7.6 12.6 5 15.5l3 .9M16.4 12.6 19 15.5l-3 .9M10.5 19l1.5 2.5 1.5-2.5" />
    </>
  ),
  shield: <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />,
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </>
  ),
  book: <path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5V5.5ZM12 6v13.5" />,
  brick: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="1.5" />
      <path d="M3 12h18M9 6v6M15 12v6" />
    </>
  ),
  keyboard: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <path d="M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M7.5 14h9" />
    </>
  ),
  phone: (
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="2" />
      <path d="M11 18.5h2" />
    </>
  ),
  angle: <path d="M4 20V5l15 15H4ZM8 16v-4.5l4.5 4.5H8Z" />,
  bulb: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z" />,
  burst: (
    <path d="m12 2.5 1.8 5 4.7-2.3-2.3 4.7 5 1.8-5 1.8 2.3 4.7-4.7-2.3-1.8 5-1.8-5-4.7 2.3 2.3-4.7-5-1.8 5-1.8-2.3-4.7 4.7 2.3 1.8-5Z" />
  ),
  "arrows-h": <path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4" />,
  "arrows-v": <path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4" />,
  "arrows-d1": <path d="M5 19 19 5M13 5h6v6M5 13v6h6" />,
  "arrows-d2": <path d="m5 5 14 14M5 11V5h6M19 13v6h-6" />,
  trident: <path d="M12 22V4M10.5 6 12 4l1.5 2M6 4v4a6 6 0 0 0 12 0V4" />,
  question: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.2v.1" />
    </>
  ),
  joystick: (
    <>
      <circle cx="12" cy="5.5" r="2.3" />
      <path d="M12 8v6M5 15.5h14l-1.5 4.5h-11L5 15.5Z" />
    </>
  ),
  ufo: (
    <>
      <path d="M8.5 10a3.5 3.5 0 0 1 7 0" />
      <path d="M3 13c0-1.7 4-3 9-3s9 1.3 9 3-4 3-9 3-9-1.3-9-3ZM8 16l-1.5 3M16 16l1.5 3" />
    </>
  ),
  box: <path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9ZM3.5 7.5 12 12l8.5-4.5M12 12v9" />,
  dino: (
    <>
      <path d="M3 17.5c2 0 3.2-1 4.2-2.8 1.2.4 2.4.6 3.8.6 3.2 0 5.2-1.8 5.8-4.6V7a2.6 2.6 0 0 1 4.7-1.6V9h-2.2c-.3 4.6-2.8 7.8-6.3 8.4M8.5 15.5V20M13.5 17v3" />
      <circle cx="19.4" cy="6.6" r=".6" fill="currentColor" />
    </>
  ),
  bird: (
    <>
      <path d="M4 12.5c0-4 3-7 7-7 3.6 0 6.5 2.4 6.9 5.6l2.6 1.4-2.8 1.3C17 17.2 14.4 19 11 19c-4 0-7-2.7-7-6.5Z" />
      <path d="M6.5 13c1.6 1.3 3.6 1.4 5.2.2" />
      <circle cx="14.2" cy="9.8" r=".8" fill="currentColor" />
    </>
  ),
  parachute: (
    <>
      <path d="M3 11a9 9 0 0 1 18 0c-1.5-1-3-1-4.5 0-1.5-1-3-1-4.5 0-1.5-1-3-1-4.5 0-1.5-1-3-1-4.5 0Z" />
      <path d="M3 11l7.5 7.5M21 11l-7.5 7.5M12 11v7.5" />
      <rect x="10.5" y="18.5" width="3" height="3" rx=".5" />
    </>
  ),
  gem: <path d="M6 3.5h12l3 5.5-9 12-9-12 3-5.5ZM3 9h18M8.5 3.5 12 9l3.5-5.5M7.5 9 12 20.5 16.5 9" />,
  medal: (
    <>
      <path d="M8 3l2.6 6.2M16 3l-2.6 6.2" />
      <circle cx="12" cy="15" r="6" />
      <path d="m12 12.2.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2-1.45-1.4 2-.3.9-1.8Z" fill="currentColor" />
    </>
  ),
  flag: (
    <>
      <path d="M6 21V4" />
      <path d="M6 4.5c4-2 6 2 10.5 0V12c-4.5 2-6.5-2-10.5 0V4.5Z" fill="currentColor" />
    </>
  ),
  mine: (
    <>
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
      <circle cx="12" cy="12" r="5.5" fill="currentColor" />
      <circle cx="10" cy="10" r="1.4" fill="#fff" stroke="none" />
    </>
  ),
  skull: (
    <>
      <path d="M12 3a8 8 0 0 0-8 8c0 2.5 1.2 4.4 3 5.6V20h10v-3.4c1.8-1.2 3-3.1 3-5.6a8 8 0 0 0-8-8ZM10 20v-2M14 20v-2" />
      <circle cx="9" cy="11.5" r="1.6" fill="currentColor" />
      <circle cx="15" cy="11.5" r="1.6" fill="currentColor" />
    </>
  ),
  star: (
    <path
      d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z"
      fill="currentColor"
      fillOpacity={0.25}
    />
  ),
  crown: <path d="M4 8.5 8 12l4-6.5 4 6.5 4-3.5-1.5 9h-13L4 8.5ZM5.5 20.5h13" />,
  ghost: (
    <>
      <path d="M5 20.5V11a7 7 0 0 1 14 0v9.5l-2.3-1.6-2.4 1.6-2.3-1.6-2.3 1.6-2.4-1.6L5 20.5Z" />
      <circle cx="9.5" cy="11" r="1.2" fill="currentColor" />
      <circle cx="14.5" cy="11" r="1.2" fill="currentColor" />
    </>
  ),
  gamepad: (
    <path d="M7 8h10a4 4 0 0 1 4 4v1.5a3.5 3.5 0 0 1-6.2 2.2L14 15h-4l-.8.7A3.5 3.5 0 0 1 3 13.5V12a4 4 0 0 1 4-4ZM7.5 10.5v3M6 12h3M15.5 11h.01M17.5 13h.01" />
  ),
  sword: <path d="M20 4v3.5L10.5 17 7 13.5 16.5 4H20ZM5 12l7 7M7.5 16.5 4 20" />,
  cat: (
    <>
      <path d="M5 9V4l4 3h6l4-3v5c1 1.3 1.5 2.8 1.5 4.5 0 4.5-3.8 7-8.5 7s-8.5-2.5-8.5-7C3.5 11.8 4 10.3 5 9ZM11 16.5h2" />
      <circle cx="9" cy="13" r="1" fill="currentColor" />
      <circle cx="15" cy="13" r="1" fill="currentColor" />
    </>
  ),
  invader: (
    <>
      <rect x="6" y="8" width="12" height="7" rx="1.5" />
      <path d="M8.5 5 10 8M15.5 5 14 8M4 11v4M20 11v4M4 13h2M18 13h2M8 15l-1.5 3.5M16 15l1.5 3.5" />
      <circle cx="9.5" cy="11.5" r="1.1" fill="currentColor" />
      <circle cx="14.5" cy="11.5" r="1.1" fill="currentColor" />
    </>
  ),
  robot: (
    <>
      <rect x="5" y="7" width="14" height="11" rx="2" />
      <path d="M12 4.5V7M9.5 15h5M3 11v3M21 11v3" />
      <circle cx="12" cy="3.5" r="1" fill="currentColor" />
      <circle cx="9" cy="11.5" r="1.3" fill="currentColor" />
      <circle cx="15" cy="11.5" r="1.3" fill="currentColor" />
    </>
  ),
  orb: (
    <>
      <circle cx="12" cy="10.5" r="6.5" />
      <path d="M7 18.5h10L15.5 21h-7L7 18.5ZM9 8.5a3.5 3.5 0 0 1 2.5-2" />
    </>
  ),
  planet: (
    <>
      <circle cx="12" cy="12" r="5.5" />
      <ellipse cx="12" cy="12" rx="10" ry="3.2" transform="rotate(-20 12 12)" />
    </>
  ),
  bomb: (
    <>
      <circle cx="10.5" cy="14" r="6.5" />
      <path d="M15.2 9.3 17.5 7M19.5 2.5V4M21.5 5H20M21 3l-1 1" />
    </>
  ),
  coins: (
    <>
      <circle cx="9.5" cy="9.5" r="6" />
      <path d="M15.2 10.8a6 6 0 1 1-4.4 4.4M9.5 7v5" />
    </>
  ),
  cash: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="1.5" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6 9.5h.01M18 14.5h.01" />
    </>
  ),
  hammer: <path d="M12.5 4 20 11.5 17.5 14 10 6.5 12.5 4ZM13.7 10.3 4.5 19.5" />,
  wrench: (
    <path d="M15 3.5a5 5 0 0 0-4.6 6.9L4 16.8A2 2 0 0 0 6.8 19.6l6.4-6.4A5 5 0 0 0 20 8.4l-2.9 2.9-2.8-.6-.6-2.8 2.9-2.9a5 5 0 0 0-1.6-.6Z" />
  ),
  plane: (
    <path d="M10.5 13.5 4 11l1.5-1.5 7.5.5 4.5-4.5c.8-.8 2-.8 2.5-.3s.5 1.7-.3 2.5L15.2 12.2l.5 7.5L14.2 21l-2.5-6.5-3 3 .3 2.5-1.2 1-1.5-3.3L3 16.2l1-1.2 2.5.3 4-1.8Z" />
  ),
  island: (
    <path d="M3 20.5c3-1.5 6-1.5 9 0s6 1.5 9 0M12.5 19.5c0-4 .5-7.5 2-11M14.5 8.5C13 6 10 5.2 7.5 6.5c2.5.2 4.5 1 7 2Zm0 0c.5-2.8 3-4.5 6-4-2.3.8-4 2-6 4Zm0 0c2.8-.6 5.4.6 6.5 3-2.4-1-4.4-1.8-6.5-3Z" />
  ),
  gift: (
    <>
      <rect x="3.5" y="8.5" width="17" height="4.5" rx="1" />
      <path d="M5 13v7.5h14V13M12 8.5v12M12 8.5C10.5 5.5 7 4.5 7 6.7 7 8 9 8.5 12 8.5Zm0 0c1.5-3 5-4 5-1.8 0 1.3-2 1.8-5 1.8Z" />
    </>
  ),
  briefcase: (
    <>
      <rect x="3" y="7.5" width="18" height="12" rx="2" />
      <path d="M9 7.5v-2A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5v2M3 13h18" />
    </>
  ),
  medical: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  car: (
    <>
      <path d="M5 16.5H4a1 1 0 0 1-1-1V13l2-5h14l2 5v2.5a1 1 0 0 1-1 1h-1M9 16.5h6M3 13h18" />
      <circle cx="7" cy="16.5" r="2" />
      <circle cx="17" cy="16.5" r="2" />
    </>
  ),
  castle: (
    <path d="M4 20.5V8.5h3v2h2.5v-2h5v2H17v-2h3v12H4ZM10 20.5v-4a2 2 0 0 1 4 0v4M4 8.5V5h3v3.5M17 8.5V5h3v3.5" />
  ),
  "trend-down": <path d="M3 6.5 9.5 13l4-4L21 16.5M21 11v5.5h-5.5" />,
  dice: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="3.5" />
      <circle cx="8.5" cy="8.5" r="1.3" fill="currentColor" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" />
      <circle cx="15.5" cy="15.5" r="1.3" fill="currentColor" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5v-3a4 4 0 0 1 8 0v3M12 14.5V17" />
    </>
  ),
  building: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="1" />
      <path d="M9 7h.01M15 7h.01M9 11h.01M15 11h.01M9 15h.01M15 15h.01M10.5 21v-3h3v3" />
    </>
  ),
  house: <path d="M3.5 11 12 4l8.5 7M5.5 9.5V20h13V9.5M10 20v-5.5h4V20" />,
  hotel: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="1" />
      <path d="M9 8v8M15 8v8M9 12h6" />
    </>
  ),
  refresh: <path d="M20 11.5A8 8 0 0 0 5.6 7M4 12.5A8 8 0 0 0 18.4 17M5 3.5v4h4M19 20.5v-4h-4" />,
  alert: <path d="M12 3.5 2.5 20h19L12 3.5ZM12 10v4.5M12 17.5v.01" />,
  pin: (
    <>
      <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 19.5c.6-3.3 3-5.2 6-5.2s5.4 1.9 6 5.2M15.5 4.9a3.2 3.2 0 0 1 0 6.2M17.5 14.6c1.8.7 3.1 2.4 3.5 4.9" />
    </>
  ),
  exit: <path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14M10 16.5 5.5 12 10 7.5M5.5 12H15" />,
};

/** True when a string (for example a name sent by the socket server) is a Glyph name. */
export function isGlyphName(value: string): value is GlyphName {
  return Object.prototype.hasOwnProperty.call(PATHS, value);
}

export function Glyph({
  name,
  size = 16,
  className = "",
  strokeWidth = 2,
  title,
}: {
  name: GlyphName;
  size?: number;
  className?: string;
  strokeWidth?: number;
  /** An accessible name; without one the icon is decorative (aria-hidden). */
  title?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`inline-block shrink-0 align-[-0.125em] ${className}`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {PATHS[name]}
    </svg>
  );
}
