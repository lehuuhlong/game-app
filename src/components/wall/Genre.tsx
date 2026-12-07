import { GENRES, type GenreId } from './ui';

/** Small round genre marker. */
export function GenreDot({ genre, color, size = 8, className = '' }: { genre?: GenreId; color?: string; size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-full ${className}`}
      style={{ width: size, height: size, backgroundColor: color ?? (genre ? GENRES[genre].color : 'var(--foreground-muted)') }}
    />
  );
}

/** Pencil tag: the genre pencil as a light wash, with the same pencil darkened by ink as text
 *  (the raw pencil colors are too light for small text on paper). */
export function GenrePill({ genre, color, children, className = '' }: { genre?: GenreId; color?: string; children: React.ReactNode; className?: string }) {
  const c = color ?? (genre ? GENRES[genre].color : 'var(--foreground-secondary)');
  return (
    <span
      className={`inline-flex h-[22px] shrink-0 items-center rounded-[6px] px-2.5 text-[11px] font-bold leading-none ${className}`}
      style={{ color: `color-mix(in srgb, ${c} 55%, #23222a)`, backgroundColor: `color-mix(in srgb, ${c} 16%, transparent)` }}
    >
      {children}
    </span>
  );
}
