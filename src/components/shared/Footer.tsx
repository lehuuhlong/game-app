"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GAMES, MULTIPLAYER_GAMES } from "@/config/games";
import { BrandMark } from "./BrandMark";

const LINK =
  "inline-flex min-h-11 items-center font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.28em] [font-stretch:112%] text-slate-400 transition-colors duration-200 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400";

function isArenaRoute(pathname: string) {
  return /^\/games\/.+/.test(pathname);
}

function isWallRoute(pathname: string) {
  return pathname === "/games" || pathname === "/leaderboard" || pathname.startsWith("/players/");
}

export function Footer() {
  const pathname = usePathname() ?? "/";
  const isArena = isArenaRoute(pathname);
  const isWall = isWallRoute(pathname);
  const year = new Date().getUTCFullYear();

  if (isArena) {
    return (
      <footer
        data-surface="arena"
        className="relative border-t border-border bg-[#050a18]"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center gap-5">
            <Link href="/games" className={LINK}>
              ← All Games
            </Link>
            <Link href="/leaderboard" className={LINK}>
              Leaderboard
            </Link>
          </div>
          <div className="flex items-center gap-5">
            <p className="font-mono text-xs tabular-nums text-foreground-muted">
              © {year}
            </p>
            <a href="#top" className={LINK}>
              Top ↑
            </a>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer
      data-surface={isWall ? "wall" : "observatory"}
      className={`relative border-t ${isWall ? "border-wall-line bg-[#080a0f]" : "border-white/[0.08] bg-[#03050b]"}`}
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xs">
            <BrandMark />
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              {GAMES.length} browser games, {MULTIPLAYER_GAMES.length} with live rooms. No downloads, no passwords.
            </p>
          </div>

          <nav
            aria-label="Footer"
            className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-8"
          >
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

        <div className="mt-10 flex flex-col gap-2 border-t border-white/[0.06] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-xs tabular-nums text-slate-400">
            © {year} Hoang Long
          </p>
          <a href="#top" className={LINK}>
            Back to top
          </a>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
