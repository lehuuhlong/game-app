"use client";

import { useFormatter, useTranslations } from "next-intl";
import { getGameById } from "@/config/games";
import { Link } from "@/i18n/navigation";
import type { ClientProgress } from "@/lib/progression/serialize";
import { Glyph } from "@/components/notebook/Glyph";
import { CheckIcon, StarIcon, useProgress } from "@/components/progress";
import { Bar, BTN, CARD, Coins, ErrorNote, Section, useAction } from "./ui";

type Season = ClientProgress["season"];
type Quest = Season["quests"][number];

export function SeasonDeadline({ end, automatic = false }: { end: number; automatic?: boolean }) {
  const format = useFormatter();
  const t = useTranslations("rewards.season");
  const time = format.dateTime(end, {
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
    hourCycle: "h23", timeZone: "Asia/Ho_Chi_Minh",
  });
  return <time dateTime={new Date(end).toISOString()}>{t(automatic ? "earnBy" : "deadline", { time })}</time>;
}

/** A folded paper envelope. Each clue has its own wax seal. */
function Envelope({ index }: { index: number }) {
  const seal = ["#c13548", "#2c62ad", "#16705c"][index % 3];
  return (
    <svg viewBox="0 0 132 86" className="h-20 w-32 motion-safe:transition-transform motion-safe:group-hover:-translate-y-1" fill="none" aria-hidden="true">
      <g transform={`rotate(${index % 2 === 0 ? -5 : 5} 66 43)`} stroke="#715737" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
        <rect x="19" y="19" width="96" height="60" rx="4" fill="#9b7b4d" opacity=".16" stroke="none" />
        <rect x="17" y="14" width="96" height="60" rx="4" fill="#ffe3a0" />
        <path d="m18 72 38-32h18l38 32q-1 2-4 2H22q-3 0-4-2Z" fill="#fff2c7" />
        <path d="m18 17 42 33q5 4 10 0l42-33q-1-3-4-3H22q-3 0-4 3Z" fill="#fff8d9" />
        <path d="m24 17 36 28m10 0 36-28" stroke="#c89652" strokeWidth="1.1" strokeDasharray="3 4" />
        <path d="m61 56-4 12 8-5 8 5-4-12" fill={seal} stroke={seal} />
        <circle cx="65" cy="47" r="12" fill={seal} stroke={seal} />
        <circle cx="65" cy="47" r="9" stroke="#ffdf97" strokeWidth="1" />
        <path d="M62 45c0-5 7-5 6 0-.3 2-3 2-3 4m0 3v.3" stroke="#fff9d0" strokeWidth="2.2" />
      </g>
      <path d="m12 22 1.8 5.2L19 29l-5.2 1.8L12 36l-1.8-5.2L5 29l5.2-1.8ZM115 43l2.4 6.6L124 52l-6.6 2.4L115 61l-2.4-6.6L106 52l6.6-2.4Z" fill="#f7bf37" stroke="#a96a22" strokeWidth="1.1" />
    </svg>
  );
}

function QuestCard({ q, index, seasonId }: { q: Quest; index: number; seasonId: string }) {
  const t = useTranslations("rewards.season");
  const today = useTranslations("rewards.today");
  const format = useFormatter();
  const { act } = useProgress();
  const { busy, error, run } = useAction();
  if (q.locked) {
    return (
      <li className="group flex flex-col items-center justify-center gap-2 rounded-[6px] border-2 border-dashed border-border-hover bg-paper/70 px-5 py-4 text-center">
        <Envelope index={index} />
        <span className="sr-only">{t("secret")}</span>
        <p className="max-w-60 font-hand text-[16px] font-semibold text-foreground-secondary">{t(`hints.${q.clue}`)}</p>
      </li>
    );
  }
  const ready = !q.claimed && q.progress >= q.target;
  const game = q.game && getGameById(q.game);
  return (
    <li className={`${CARD} flex flex-col p-4 ${ready ? "ring-2 ring-accent" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums text-pen">
          {q.secret ? <><StarIcon size={15} /> {t("secret")}</> : String(index + 1).padStart(2, "0")}
        </span>
        <span className="inline-flex items-center gap-3 font-mono text-xs font-bold tabular-nums text-accent">
          <Coins n={q.reward.coins} />
          {q.reward.xp > 0 && <span>+{q.reward.xp} XP</span>}
        </span>
      </div>
      <div className="mt-2 flex min-h-11 flex-1 items-center text-[15px] font-semibold leading-snug text-foreground">
        {game && !ready && !q.claimed ? (
          <Link
            href={game.route}
            className="inline-flex min-h-11 items-center gap-2 text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
            title={today("play", { game: game.title })}
          >
            {q.description}
            <Glyph name="gamepad" size={20} className="shrink-0" />
          </Link>
        ) : q.description}
      </div>
      <div className="mt-2 flex items-center gap-3">
        <Bar value={q.progress} max={q.target} />
        <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-foreground-secondary">
          {format.number(q.progress)}/{format.number(q.target)}
        </span>
      </div>
      {q.claimed ? (
        <span className="mt-3 inline-flex min-h-11 items-center gap-1.5 self-start font-hand font-bold text-pen">
          <CheckIcon size={16} /> {today("claimed")}
        </span>
      ) : ready ? (
        <button
          type="button"
          className={`${BTN} mt-3 self-start`}
          disabled={busy !== null}
          onClick={() => run(q.id, () => act({ action: "claimSeasonQuest", id: q.id, seasonId }))}
        >
          {busy ? today("claiming") : today("claimReward")}
          <span className="sr-only"> · {q.description}</span>
        </button>
      ) : null}
      <ErrorNote error={error} />
    </li>
  );
}

export function SeasonQuests({ season }: { season: Season }) {
  const t = useTranslations("rewards.season");
  const today = useTranslations("rewards.today");
  const regular = season.quests.filter((q) => !q.secret);
  const secrets = season.quests.filter((q) => q.secret);
  const claimed = season.quests.filter((q) => q.claimed).length;
  const cards = (items: Quest[]) => items.map((q, i) => <QuestCard key={q.id} q={q} index={i} seasonId={season.id} />);
  return (
    <Section
      title={t("quests")}
      aside={<span aria-live="polite" className="font-hand text-sm text-foreground-secondary">
        {today.rich("claimedOf", { done: claimed, total: season.quests.length, b: (c) => <b className="font-mono tabular-nums text-pen">{c}</b> })}
      </span>}
    >
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{cards(regular)}</ol>
      <div className="mb-4 mt-8 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-hand text-xl font-bold text-accent">{t("secrets")}</h3>
        <span className="font-mono text-xs font-semibold tabular-nums text-pen">{t("found", { done: secrets.filter((q) => !q.locked).length, total: secrets.length })}</span>
      </div>
      {secrets.some((q) => q.locked) && <p className="mb-4 text-sm text-foreground-secondary">{t("sealed")}</p>}
      <ul className="grid gap-3 md:grid-cols-3">{cards(secrets)}</ul>
    </Section>
  );
}
