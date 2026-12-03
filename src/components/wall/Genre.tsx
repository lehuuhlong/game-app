import { GENRES, type GenreId } from './ui';

/** Small round genre marker. */
export function GenreDot({ genre, color, size = 8, className = '' }: { genre?: GenreId; color?: string; size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-full ${className}`}
      style={{ width: size, height: size, backgroundColor: color ?? (genre ? GENRES[genre].color : 'var(--chalk-3)') }}
    />
  );
}

/** Tinted pill: the accent at low opacity behind the accent itself as text. */
export function GenrePill({ genre, color, children, className = '' }: { genre?: GenreId; color?: string; children: React.ReactNode; className?: string }) {
  const c = color ?? (genre ? GENRES[genre].color : 'var(--chalk-2)');
  return (
    <span
      className={`inline-flex h-[22px] shrink-0 items-center rounded-full px-2.5 text-[11px] font-bold leading-none ${className}`}
      style={{ color: c, backgroundColor: `color-mix(in srgb, ${c} 17%, transparent)` }}
    >
      {children}
    </span>
  );
}

/** Solid podium/rank plate with dark ink. */
export function PlacePlate({ color, children, className = '' }: { color: string; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex h-[22px] shrink-0 items-center justify-center rounded-md px-2 text-[11px] font-bold leading-none text-[#0f131c] ${className}`}
      style={{ backgroundColor: color }}
    >
      {children}
    </span>
  );
}
