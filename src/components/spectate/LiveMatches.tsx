"use client";

import { Link } from "@/i18n/navigation";
import { useArcadeLive } from "@/components/landing/observatory/useArcadeLive";
import { ArtNote } from "@/components/notebook/ArtNote";
import { Squiggle } from "@/components/notebook/doodles";
import { BTN_SMALL, FOCUS, HEADING, LABEL } from "@/components/wall/ui";
import { useTranslations } from "next-intl";

const STARTERS = [
  { id: "chess", title: "Chess", tilt: "[--note-rot:-3deg]" },
  { id: "caro", title: "Caro", tilt: "[--note-rot:2deg]" },
  { id: "wordchain", title: "Word Chain", tilt: "[--note-rot:-1.5deg]" },
];

function EyeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </svg>
  );
}

/** /watch: every online match in progress that can be watched (pushed live by the socket server). */
export function LiveMatches() {
  const live = useArcadeLive();
  const matches = live.lobbies.filter((l) => l.spectatable && l.status === "playing");
  const t = useTranslations("watch");

  return (
    <div className="relative overflow-x-clip">
      <div className="mx-auto flex max-w-4xl flex-col gap-10 px-4 pb-20 pt-8 sm:pt-12">
        <header>
          <h1 className={`${HEADING} relative inline-block text-[clamp(2.4rem,5vw,3.4rem)] leading-none`}>
            {t("back")}
            <Squiggle className="absolute -bottom-3 left-0 h-3 w-full text-highlighter" draw={false} />
          </h1>
          <p className="mt-6 flex items-center gap-2 font-hand text-[17px] font-bold text-pen">
            <span
              className={`h-2 w-2 rounded-full ${
                live.status === "live" ? "bg-pen motion-safe:animate-pulse" : live.status === "offline" ? "bg-border-hover" : "bg-border-hover motion-safe:animate-pulse"
              }`}
              aria-hidden="true"
            />
            {live.status === "live" ? t("onAir") : live.status === "offline" ? t("serverOffline") : t("connecting")}
          </p>
          <p className="mt-2 max-w-xl text-pretty text-[15px] leading-relaxed text-foreground-secondary">
            {t("intro")}
          </p>
        </header>

        {live.loading ? (
          <p className="font-hand text-[17px] text-foreground-muted motion-safe:animate-pulse" aria-busy="true">
            {t("looking")}
          </p>
        ) : matches.length === 0 ? (
          <section aria-labelledby="watch-empty" className="sheet taped relative rounded-[4px] px-5 pb-7 pt-6 [--tape-rot:-2deg] [--tape-w:96px] sm:px-8">
            <h2 id="watch-empty" className="font-hand text-[20px] font-bold leading-snug text-accent">
              {live.status === "offline" ? t("unreachable") : t("none")}
            </h2>
            <p className="mt-1 font-hand text-[16px] text-foreground-muted">{t("startOne")}</p>
            <ul className="mt-6 grid grid-cols-3 gap-4 sm:gap-8">
              {STARTERS.map((g) => (
                <li key={g.id}>
                  <Link href={`/games/${g.id}`} className={`group block rounded-[4px] ${FOCUS}`}>
                    <ArtNote id={g.id} still className={`w-full transition-transform duration-300 group-hover:-translate-y-1 ${g.tilt} [--tape-w:40px] sm:[--tape-w:56px]`} />
                    <span className="mt-3 block text-center font-hand text-[16px] font-bold text-accent group-hover:underline sm:text-[18px]">{g.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2" aria-live="polite">
            {matches.map((m, i) => {
              const names = m.playerNames ?? [m.hostName];
              return (
                <li key={m.id} className="sheet lift relative flex items-center gap-4 rounded-[4px] p-4 [--lift-rot:0.4deg]">
                  <ArtNote
                    id={m.gameId}
                    still
                    className={`w-24 sm:w-28 ${i % 2 ? "[--note-rot:2.5deg]" : "[--note-rot:-2.5deg]"} [--tape-w:36px]`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold">
                      {names.length >= 2 ? (
                        <>
                          <span className="text-pen">{names[0]}</span> <span className="font-hand font-bold text-foreground-muted">{t("vs")}</span>{" "}
                          <span className="text-accent">{names[1]}</span>
                        </>
                      ) : (
                        <span className="text-foreground">{names[0]}</span>
                      )}
                    </p>
                    <p className="mt-0.5 truncate font-hand text-[14px] text-foreground-muted">
                      {m.gameTitle} ·{" "}
                      {t.rich("watching", { count: m.spectators ?? 0, b: (c) => <span className="font-bold tabular-nums text-foreground-secondary">{c}</span> })}
                    </p>
                    <Link href={`/watch/${m.gameId}/${encodeURIComponent(m.roomCode)}`} className={`${BTN_SMALL} mt-3`}>
                      <EyeIcon />
                      {t("watch")}
                      <span className="sr-only"> {names.join(` ${t("vs")} `)}</span>
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
