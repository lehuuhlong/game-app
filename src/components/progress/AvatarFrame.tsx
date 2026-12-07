/**
 * Avatar with an optional cosmetic frame (ring + small holiday ornament).
 * Renders the same at any size; the ornament sits at the top-right of the ring.
 */

import { getFrame, type FrameDef } from "@/config/progression/cosmetics";

function Ornament({ frame }: { frame: FrameDef }) {
  const c = frame.accent;
  const r = frame.ring;
  switch (frame.ornament) {
    case "snow":
      return <path d="M0-6V6M-5.2-3 5.2 3M-5.2 3 5.2-3" stroke={c} strokeWidth="1.6" strokeLinecap="round" />;
    case "holly":
      return (
        <g>
          <ellipse cx="-3" cy="0" rx="4" ry="2" fill="#5f8a6a" transform="rotate(-25)" />
          <ellipse cx="3" cy="0" rx="4" ry="2" fill="#5f8a6a" transform="rotate(25)" />
          <circle r="1.9" fill="#b45a5a" />
        </g>
      );
    case "spark":
      return <path d="M0-6 1.4-1.4 6 0 1.4 1.4 0 6-1.4 1.4-6 0-1.4-1.4Z" fill={c} />;
    case "blossom":
    case "flower":
      return (
        <g fill={frame.ornament === "blossom" ? "#e3c46e" : c}>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy="-3.2" rx="2.1" ry="3" transform={`rotate(${a})`} />
          ))}
          <circle r="1.4" fill={r} />
        </g>
      );
    case "envelope":
      return (
        <g>
          <rect x="-4.5" y="-6" width="9" height="12" rx="1.2" fill="#b5564e" />
          <circle cy="-1" r="1.8" fill="#d9b56a" />
        </g>
      );
    case "heart":
      return <path d="M0 5S-5.5 1.5-5.5-1.8A2.8 2.8 0 0 1 0-3.2a2.8 2.8 0 0 1 5.5 1.4C5.5 1.5 0 5 0 5Z" fill={c} />;
    case "star":
      return <path d="m0-6 1.8 3.6 4 .6-2.9 2.8.7 4L0 3.1-3.6 5l.7-4-2.9-2.8 4-.6Z" fill="#d9b56a" />;
    case "lantern":
      return (
        <g>
          <path d="M0-7v2" stroke={c} strokeWidth="1.2" />
          <ellipse rx="4.2" ry="4.8" fill="#c2704e" />
          <path d="M-4.2 0h8.4" stroke={c} strokeWidth="0.9" />
        </g>
      );
    case "moon":
      return <circle r="4.8" fill="#efe4bf" />;
    case "leaf":
      return <path d="M-5 4C-5-3 0-6 5-5 4 1 1 5-5 4Z" fill={r} stroke={c} strokeWidth="0.8" />;
    case "sun":
      return (
        <g stroke={r} strokeWidth="1.4" strokeLinecap="round">
          <circle r="2.8" fill={r} stroke="none" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <path key={a} d="M0-4.6V-6.2" transform={`rotate(${a})`} />
          ))}
        </g>
      );
    case "laurel":
      return (
        <g fill={c}>
          {[-50, -20, 10, 40].map((a) => (
            <ellipse key={a} cx="0" cy="-4" rx="1.4" ry="2.6" transform={`rotate(${a})`} />
          ))}
        </g>
      );
    default:
      return null;
  }
}

export function FrameRing({ frameId, size }: { frameId: string | null | undefined; size: number }) {
  const frame = getFrame(frameId);
  if (!frame) return null;
  const dash = frame.pattern === "dashed" ? "7 5" : frame.pattern === "dotted" ? "1.5 4.5" : undefined;
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className="pointer-events-none absolute inset-0 overflow-visible"
      aria-hidden="true"
    >
      <circle cx="50" cy="50" r="47" fill="none" stroke={frame.ring} strokeWidth={frame.pattern === "dotted" ? 5 : 3.5} strokeDasharray={dash} strokeLinecap="round" />
      {frame.pattern === "double" && <circle cx="50" cy="50" r="42" fill="none" stroke={frame.accent} strokeWidth="1.4" strokeOpacity="0.7" />}
      {frame.ornament !== "none" && (
        <g transform="translate(84 16) scale(1.55)">
          <circle r="8.2" fill="#fffef9" stroke="#26379a" strokeWidth="1.1" />
          <Ornament frame={frame} />
        </g>
      )}
    </svg>
  );
}

/** An avatar image (or initial) inside an optional frame. */
export function FramedAvatar({
  frameId,
  avatarUrl,
  username,
  size = 40,
}: {
  frameId?: string | null;
  avatarUrl?: string | null;
  username: string;
  size?: number;
}) {
  const inset = frameId ? Math.round(size * 0.11) : 0;
  const initial = Array.from(username)[0]?.toUpperCase() || "?";
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      <span className="absolute overflow-hidden rounded-full border-[1.5px] border-accent bg-paper" style={{ inset }}>
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center font-hand font-bold text-accent" style={{ fontSize: size * 0.42 }}>
            {initial}
          </span>
        )}
      </span>
      <FrameRing frameId={frameId} size={size} />
    </span>
  );
}
