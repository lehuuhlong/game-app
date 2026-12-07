/** Small stroke icons for the rewards UI (24×24 grid, currentColor). */

type P = { size?: number; className?: string };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});

export function CoinIcon({ size = 16, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="5.5" strokeOpacity="0.55" />
      <path d="M12 9.5v5" />
    </svg>
  );
}

export function FlameIcon({ size = 16, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M12 3c.5 3-2.5 4.5-2.5 8a2.5 2.5 0 0 0 5 0c0-1.2-.6-2-.6-2 2 .8 3.6 3 3.6 5.5A5.5 5.5 0 0 1 12 20a5.5 5.5 0 0 1-5.5-5.5C6.5 9 12 7.5 12 3Z" />
    </svg>
  );
}

export function GiftIcon({ size = 16, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="3.5" y="8.5" width="17" height="4" rx="1" />
      <path d="M5 12.5V20h14v-7.5M12 8.5V20M12 8.5S10.5 4 8 4.5 7 8.5 12 8.5ZM12 8.5S13.5 4 16 4.5 17 8.5 12 8.5Z" />
    </svg>
  );
}

export function TrophyIcon({ size = 16, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M9.5 17h5" />
    </svg>
  );
}

export function StarIcon({ size = 16, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="m12 3.5 2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z" />
    </svg>
  );
}

export function CheckIcon({ size = 16, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

export function LockIcon({ size = 16, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </svg>
  );
}

export function SnowflakeIcon({ size = 16, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5" />
    </svg>
  );
}

export function SwapIcon({ size = 16, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 8h13l-3-3M20 16H7l3 3" />
    </svg>
  );
}

export function TargetIcon({ size = 16, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
    </svg>
  );
}

/** Two people: friends, requests and invitations. */
export function FriendsIcon({ size = 16, className }: P) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
      <path d="M15.5 5.2a3.2 3.2 0 0 1 0 5.9M17.5 19a5.5 5.5 0 0 0-2.6-4.7" />
    </svg>
  );
}

export function NoticeIcon({ kind, size = 16 }: { kind: string; size?: number }) {
  switch (kind) {
    case "achievement":
      return <StarIcon size={size} />;
    case "level":
      return (
        <svg {...base(size)}>
          <path d="M12 19V6M6.5 11.5 12 6l5.5 5.5" />
        </svg>
      );
    case "checkin":
      return <FlameIcon size={size} />;
    case "event":
      return <GiftIcon size={size} />;
    case "trophy":
      return <TrophyIcon size={size} />;
    case "quest":
      return <TargetIcon size={size} />;
    case "friends":
      return <FriendsIcon size={size} />;
    default:
      return <CoinIcon size={size} />;
  }
}
