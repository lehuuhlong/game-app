import { Flower } from './Art';

export function TitleArt() {
  return (
    <g stroke="#2f3559" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
      <path d="M-55 40V-20L-3-55Q0-57 3-55L55-20V40Z" fill="#d95c56" />
      <rect x="-44" y="-36" width="88" height="64" rx="4" fill="#fff7d8" />
      <g transform="translate(0 -12) scale(.95)">
        <Flower />
      </g>
      <path d="M-55-18L0 12L55-18V42H-55Z" fill="#e77b68" />
      <path d="M-55 42L-4 9Q0 6 4 9L55 42Z" fill="#d45351" />
      <circle cy="12" r="11" fill="#f8cd5e" />
      <path d="M-4 12h8M0 8v8" stroke="#97402d" />
    </g>
  );
}
