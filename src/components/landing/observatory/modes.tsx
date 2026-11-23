import { GAMES, type GameInfo } from '@/config/games';

export interface ObservationMode {
  id: string;
  label: string;
  targetId: string;
  orbitLabel: string;
  /** Catalog URL showing exactly the games `match` selects. */
  href: string;
  /** Satellite angle on the outer orbit, degrees (0 = right, clockwise). */
  angle: number;
  match: (game: GameInfo) => boolean;
}

export const MODES: ObservationMode[] = [
  {
    id: 'arcade',
    label: 'Arcade',
    targetId: 'spaceinvaders',
    orbitLabel: 'Reflex orbit',
    href: '/games?filter=Arcade',
    angle: 298,
    match: (g) => g.tags.includes('Arcade'),
  },
  {
    id: 'puzzle',
    label: 'Puzzle',
    targetId: 'blockdrop',
    orbitLabel: 'Logic orbit',
    href: '/games?filter=Puzzle',
    angle: 314,
    match: (g) => g.tags.includes('Puzzle'),
  },
  {
    id: 'strategy',
    label: 'Strategy',
    targetId: 'chess',
    orbitLabel: 'Strategy orbit',
    href: '/games?filter=Strategy',
    angle: 330,
    match: (g) => g.tags.includes('Strategy'),
  },
  {
    id: 'duels',
    label: 'Duels',
    targetId: 'caro',
    orbitLabel: 'Duel orbit',
    href: '/games?players=multiplayer',
    angle: 40,
    match: (g) => g.maxPlayers > 1,
  },
  {
    id: 'words',
    label: 'Words',
    targetId: 'wordle',
    orbitLabel: 'Word orbit',
    href: '/games?filter=Word',
    angle: 56,
    match: (g) => g.tags.includes('Word'),
  },
];

export function gamesInMode(mode: ObservationMode) {
  return GAMES.filter(mode.match);
}

export function ModeIcon({ id, size = 28 }: { id: string; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 32 32',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.1,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };

  switch (id) {
    case 'arcade':
      // Ship over a trajectory arc.
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="12" opacity="0.45" />
          <path d="M16 8l4 9h-8l4-9z" />
          <path d="M13 21h6" />
          <path d="M16 17v4" opacity="0.6" />
        </svg>
      );
    case 'puzzle':
      // Interlocking blocks on a grid.
      return (
        <svg {...common}>
          <rect x="7" y="7" width="8" height="8" rx="1" />
          <rect x="17" y="7" width="8" height="8" rx="1" opacity="0.45" />
          <rect x="7" y="17" width="8" height="8" rx="1" opacity="0.45" />
          <rect x="17" y="17" width="8" height="8" rx="1" />
        </svg>
      );
    case 'strategy':
      // Concentric rings with a placed piece.
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="12" />
          <circle cx="16" cy="16" r="7.5" opacity="0.5" />
          <circle cx="16" cy="16" r="3" />
          <path d="M16 4v4M16 24v4M4 16h4M24 16h4" opacity="0.5" />
        </svg>
      );
    case 'duels':
      // Two bodies on one shared orbit.
      return (
        <svg {...common}>
          <ellipse cx="16" cy="16" rx="12" ry="6" opacity="0.5" />
          <circle cx="8" cy="13" r="2.6" />
          <circle cx="24" cy="19" r="2.6" />
          <path d="M11 14.5l10 3" opacity="0.6" />
        </svg>
      );
    default:
      // Letter stream through a ring.
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="9" opacity="0.5" />
          <path d="M3 16h26" />
          <path d="M11 20l2.5-8 2.5 8M12 17.5h3" />
          <path d="M19 12v8h3" />
        </svg>
      );
  }
}
