"use client";

import { Link } from "@/i18n/navigation";
import { usePathname } from "@/i18n/navigation";
import { useVietnamDate } from "@/hooks/useVietnamDate";
import { gameAvailable } from "@/config/tet2027";
import { GAMES, MULTIPLAYER_GAMES } from "@/config/games";
import { useTranslations } from "next-intl";
import { BrandMark } from "./BrandMark";
import { LanguageSwitcher } from "./LanguageSwitcher";

const LINK =
  "inline-flex min-h-11 items-center font-hand text-[17px] font-semibold text-foreground-secondary transition-colors duration-200 hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const FOOTER_LINKS = [
  { href: "/", key: "home" },
  { href: "/games", key: "games" },
  { href: "/daily", key: "daily" },
  { href: "/weekly", key: "weekly" },
  { href: "/leaderboard", key: "leaderboard" },
  { href: "/rewards", key: "rewards" },
  { href: "/watch", key: "watchLive" },
] as const;

function isArenaRoute(pathname: string) {
  return /^\/games\/.+/.test(pathname);
}

/** Hand-drawn arrow; points up, or left with `-rotate-90`. */
function UpArrow({ className }: { className?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M12 19.5c-.2-4.9 0-9.9.1-14.6M6.6 10.2c1.9-1.9 3.6-3.6 5.5-5.4 1.8 1.9 3.6 3.6 5.4 5.5" />
    </svg>
  );
}

export function Footer() {
  const pathname = usePathname() ?? "/";
  const today = useVietnamDate();
  const year = new Date().getUTCFullYear();
  const t = useTranslations("footer");
  const tn = useTranslations("nav");

  if (isArenaRoute(pathname)) {
    return (
      <footer className="relative border-t border-border bg-paper">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link href="/games" className={`${LINK} gap-1`}>
              <UpArrow className="-rotate-90" />
              {t("allGames")}
            </Link>
            <Link href="/leaderboard" className={LINK}>
              {tn("leaderboard")}
            </Link>
          </div>
          <div className="flex items-center gap-5">
            <p className="text-xs tabular-nums text-foreground-muted">© {year}</p>
            <a href="#top" className={`${LINK} gap-1.5`}>
              {t("top")} <UpArrow />
            </a>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="relative border-t-2 border-double border-border bg-paper">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xs">
            <BrandMark />
            <p className="mt-3 text-sm leading-relaxed text-foreground-secondary">
              {t("blurb", { games: GAMES.filter((g) => gameAvailable(g.id, today)).length, live: MULTIPLAYER_GAMES.length })}
            </p>
          </div>

          <nav aria-label={t("label")} className="grid grid-cols-2 gap-x-8 sm:flex sm:flex-wrap sm:items-center sm:gap-x-7">
            {FOOTER_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className={LINK}>
                {tn(l.key)}
              </Link>
            ))}
          </nav>
        </div>

        <LanguageSwitcher variant="list" className="mt-6 -ml-2" />

        <div className="mt-8 flex flex-col gap-2 border-t border-dashed border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs tabular-nums text-foreground-muted">© {year} Hoang Long</p>
          <a href="#top" className={`${LINK} gap-1.5`}>
            {t("backToTop")} <UpArrow />
          </a>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
