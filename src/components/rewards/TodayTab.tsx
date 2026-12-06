"use client";

import Link from "next/link";
import type { ClientProgress } from "@/lib/progression/serialize";
import { useProgress, CheckIcon, FlameIcon, GiftIcon, SnowflakeIcon, SwapIcon, TargetIcon } from "@/components/progress";
import { getGameById } from "@/config/games";
import { BTN, BTN_GHOST, Bar, CARD, Coins, Countdown, ErrorNote, LABEL, Section, TIER_COLOR, useAction } from "./ui";

type Quest = ClientProgress["daily"]["items"][number];

function CheckIn({ p }: { p: ClientProgress }) {
  const { act } = useProgress();
  const { busy, error, run } = useAction();
  const ci = p.checkIn;
  const doneThisCycle = ci.checkedInToday ? ci.cycleDay : ci.cycleDay - 1;

  return (
    <div className={`${CARD} p-5 sm:p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-wall-line-strong text-tape-bronze">
            <FlameIcon size={22} />
          </span>
          <div>
            <p className="font-mono text-2xl tabular-nums text-chalk">
              {ci.streak} <span className="text-sm text-chalk-3">day streak</span>
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-chalk-3">
              <SnowflakeIcon size={12} className="text-accent" />
              {ci.freezes} streak freeze{ci.freezes === 1 ? "" : "s"} · a freeze covers one missed day
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <button
            type="button"
            className={BTN}
            disabled={!ci.canCheckIn || busy !== null}
            onClick={() => run("checkin", () => act({ action: "checkin" }))}
          >
            {ci.checkedInToday ? (
              <>
                <CheckIcon size={14} /> Checked in today
              </>
            ) : busy ? (
              "Checking in..."
            ) : (
              "Check in"
            )}
          </button>
          {!ci.checkedInToday && !ci.canCheckIn && <span className="text-xs text-chalk-3">Finish one game today to unlock</span>}
        </div>
      </div>
      <ErrorNote error={error} />

      <ol className="mt-6 grid grid-cols-7 gap-1.5 sm:gap-2" aria-label="7-day check-in rewards">
        {ci.cycle.map((c, i) => {
          const day = i + 1;
          const done = day <= doneThisCycle;
          const next = !ci.checkedInToday && day === ci.cycleDay;
          return (
            <li
              key={day}
              className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-2.5 text-center ${
                done ? "border-wall-line bg-wall-raised/50 opacity-60" : next ? "border-cta bg-cta/10" : "border-wall-line"
              } ${day === 7 ? "bg-tape-gold/[0.05]" : ""}`}
            >
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-chalk-3">Day {day}</span>
              {day === 7 ? <GiftIcon size={16} className="text-tape-gold" /> : <span className="h-4" aria-hidden="true" />}
              <Coins n={c.coins} className="text-[11px]" />
              {done && <CheckIcon size={12} className="text-chalk-2" />}
            </li>
          );
        })}
      </ol>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div>
          <p className={LABEL}>This month</p>
          <div className="mt-3 grid max-w-sm grid-cols-7 gap-1 sm:gap-1.5" aria-label="Days checked in this month">
            {Array.from({ length: ci.daysInMonth }, (_, i) => {
              const d = i + 1;
              const done = ci.monthDays.includes(d);
              const today = d === ci.dayOfMonth;
              return (
                <span
                  key={d}
                  className={`flex aspect-square items-center justify-center rounded-lg font-mono text-[11px] tabular-nums ${
                    done ? "bg-cta/80 text-cta-foreground" : today ? "border border-cta text-chalk-2" : d < ci.dayOfMonth ? "text-chalk-3/50" : "text-chalk-3"
                  }`}
                  aria-label={`Day ${d}${done ? ", checked in" : ""}`}
                >
                  {d}
                </span>
              );
            })}
          </div>
        </div>
        <div>
          <p className={LABEL}>Monthly milestones</p>
          <ul className="mt-3 space-y-2">
            {ci.milestones.map((m) => (
              <li key={m.days} className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-xs ${m.reached ? "border-wall-line opacity-60" : "border-wall-line"}`}>
                <span className="text-chalk-2">
                  {m.days} days{m.cosmetic ? ` · ${m.cosmetic}` : ""}
                </span>
                {m.reached ? <CheckIcon size={13} className="text-chalk-2" /> : <Coins n={m.coins} />}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function QuestCard({ q, scope, canReroll }: { q: Quest; scope: "daily" | "weekly"; canReroll: boolean }) {
  const { act } = useProgress();
  const { busy, error, run } = useAction();
  const done = q.progress >= q.target;
  const game = q.game ? getGameById(q.game) : null;
  return (
    <li className={`${CARD} flex flex-col p-4 ${q.claimed ? "opacity-60" : ""}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: TIER_COLOR[q.tier] }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: TIER_COLOR[q.tier] }} aria-hidden="true" />
          {q.featured ? "Daily challenge" : q.tier}
        </span>
        <span className="flex items-center gap-2 text-xs">
          <Coins n={q.reward.coins} />
          <span className="font-mono tabular-nums text-chalk-3">+{q.reward.xp} XP</span>
        </span>
      </div>
      <p className="mt-3 flex-1 text-sm leading-snug text-chalk">{q.description}</p>
      <div className="mt-4 flex items-center gap-3">
        <Bar value={q.progress} max={q.target} />
        <span className="shrink-0 font-mono text-xs tabular-nums text-chalk-3">
          {q.kind === "score" ? (done ? "Done" : `${q.progress.toLocaleString("en-US")}`) : `${q.progress}/${q.target}`}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {q.claimed ? (
          <span className="inline-flex min-h-10 items-center gap-1.5 text-xs text-chalk-2">
            <CheckIcon size={14} /> Claimed
          </span>
        ) : done ? (
          <button type="button" className={BTN} disabled={busy !== null} onClick={() => run("claim", () => act({ action: "claimQuest", scope, id: q.id }))}>
            {busy ? "Claiming..." : "Claim reward"}
          </button>
        ) : (
          <>
            {game && (
              <Link href={game.route} className={BTN_GHOST}>
                Play {game.title}
              </Link>
            )}
            {scope === "daily" && canReroll && (
              <button
                type="button"
                className={BTN_GHOST}
                disabled={busy !== null}
                onClick={() => run("reroll", () => act({ action: "reroll", id: q.id }))}
                title="Swap this quest for another of the same tier (once a day)"
              >
                <SwapIcon size={14} /> Swap
              </button>
            )}
          </>
        )}
      </div>
      <ErrorNote error={error} />
    </li>
  );
}

export function TodayTab({ p }: { p: ClientProgress }) {
  const dailyDone = p.daily.items.filter((q) => q.claimed).length;
  const weeklyDone = p.weekly.items.filter((q) => q.claimed).length;
  return (
    <>
      <Section title="Daily check-in" aside={<Countdown to={p.today.resetAt} prefix="New day in" />}>
        <CheckIn p={p} />
      </Section>

      <Section
        title="Daily quests"
        aside={
          <span className="flex items-center gap-4">
            <span className="font-mono text-xs tabular-nums text-chalk-3">{dailyDone}/3 claimed</span>
            <Countdown to={p.today.resetAt} />
          </span>
        }
      >
        <ul className="grid gap-3 md:grid-cols-3">
          {p.daily.items.map((q) => (
            <QuestCard key={q.id} q={q} scope="daily" canReroll={!p.daily.rerolled} />
          ))}
        </ul>
        <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-chalk-3">
          <TargetIcon size={13} />
          Claim all three for a bonus of <Coins n={p.daily.bonus.coins} /> and {p.daily.bonus.xp} XP
          {p.daily.bonusClaimed && <CheckIcon size={13} className="text-chalk-2" />}
          <span className="text-chalk-3">· Plays today: {p.today.plays} · Play rewards {p.today.xpFromPlays}/600 XP</span>
        </p>
      </Section>

      <Section
        title="Weekly quests"
        aside={
          <span className="flex items-center gap-4">
            <span className="font-mono text-xs tabular-nums text-chalk-3">{weeklyDone}/5 claimed</span>
            <Countdown to={p.weekly.resetAt} />
          </span>
        }
      >
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {p.weekly.items.map((q) => (
            <QuestCard key={q.id} q={q} scope="weekly" canReroll={false} />
          ))}
        </ul>
        <div className={`${CARD} mt-3 flex flex-wrap items-center justify-between gap-3 px-4 py-3`}>
          <span className="flex items-center gap-2 text-sm text-chalk-2">
            <GiftIcon size={16} className="text-tape-gold" /> Weekly chest: every weekly quest claimed
          </span>
          <span className="flex items-center gap-3 text-xs">
            <Coins n={p.weekly.chest.coins} />
            <span className="font-mono tabular-nums text-chalk-3">+{p.weekly.chest.xp} XP · +1 freeze</span>
            {p.weekly.chestClaimed && <CheckIcon size={14} className="text-chalk-2" />}
          </span>
        </div>
      </Section>
    </>
  );
}
