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
  | "skull";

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
};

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
