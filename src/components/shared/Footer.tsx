import Link from 'next/link';
import { GAMES, MULTIPLAYER_GAMES } from '@/config/games';
import { BrandMark } from './BrandMark';

const LINK =
  '-my-2 inline-block py-2 font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.3em] [font-stretch:112%] text-slate-400 transition-colors duration-200 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400';

export function Footer() {
  return (
    <footer className="relative border-t border-white/[0.08] bg-[#03050b]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xs">
            <BrandMark />
            <p className="mt-5 text-sm leading-relaxed text-slate-400">
              {GAMES.length} browser games, {MULTIPLAYER_GAMES.length} with live rooms. No downloads, no passwords.
            </p>
          </div>

          <nav aria-label="Footer" className="flex flex-col gap-4 sm:flex-row sm:gap-10">
            <Link href="/" className={LINK}>
              Home
            </Link>
            <Link href="/games" className={LINK}>
              Games
            </Link>
            <Link href="/leaderboard" className={LINK}>
              Leaderboard
            </Link>
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/[0.06] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-xs tabular-nums text-slate-400">© {new Date().getFullYear()} Hoang Long</p>
          <a
            href="#top"
            className={LINK}
          >
            Back to top
          </a>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
