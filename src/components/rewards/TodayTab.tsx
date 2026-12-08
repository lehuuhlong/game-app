"use client";

import { Link } from "@/i18n/navigation";
import type { CSSProperties } from "react";
import type { ClientProgress } from "@/lib/progression/serialize";
import { useProgress, CheckIcon, CoinIcon, FlameIcon, GiftIcon, SnowflakeIcon, SwapIcon, TargetIcon } from "@/components/progress";
import { PrizeDoodle } from "@/components/notebook/Prize";
import { FOCUS } from "@/components/wall/ui";
import { getGameById } from "@/config/games";
import { BTN, BTN_GHOST, Bar, CARD, Coins, Countdown, DoneStamp, ErrorNote, LABEL, Section, TIER_COLOR, TIER_NOTE, useAction } from "./ui";

type Quest = ClientProgress["daily"]["items"][number];
type WeeklyPrize = ClientProgress["weeklyPrizes"][number];

const TAPES = ["var(--tape)", "var(--tape-pink)", "var(--tape-blue)", "var(--tape-mint)"];

function CheckIn({ p }: { p: ClientProgress }) {
  const { act } = useProgress();
  const { busy, error, run } = useAction();
  const ci = p.checkIn;
  const doneThisCycle = ci.checkedInToday ? ci.cycleDay : ci.cycleDay - 1;

  return (
    <div className={`${CARD} taped p-5 [--tape-rot:-2deg] [--tape-w:96px] sm:p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 -rotate-6 items-center justify-center rounded-full border-2 border-pen bg-pen-light text-pen">
            <FlameIcon size={22} />
          </span>
          <div>
            <p className="font-hand text-[30px] font-bold leading-none tabular-nums text-accent">
              {ci.streak} <span className="text-[17px] text-foreground-secondary">day streak</span>
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-foreground-muted">
              <SnowflakeIcon size={13} className="text-genre-strategy" />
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
          {!ci.checkedInToday && !ci.canCheckIn && <span className="font-hand text-[14px] text-foreground-muted">Finish one game today to unlock</span>}
        </div>
      </div>
      <ErrorNote error={error} />

      {/* Seven stamp slots: each day's check-in presses a red stamp into its slot. */}
      <ol className="mt-7 grid grid-cols-7 gap-1.5 sm:gap-2.5" aria-label="7-day check-in rewards">
        {ci.cycle.map((c, i) => {
          const day = i + 1;
          const done = day <= doneThisCycle;
          const next = !ci.checkedInToday && day === ci.cycleDay;
          const chest = day === 7;
          return (
            <li
              key={day}
              aria-label={`Day ${day}: ${c.coins} coins${done ? ", collected" : next ? ", next" : ""}`}
              className={`relative flex min-h-[5.5rem] flex-col items-center gap-1 rounded-[6px] border-[1.5px] px-1 pb-2 pt-2 text-center ${
                done
                  ? "border-solid border-border bg-surface"
                  : next
                    ? "border-solid border-accent bg-[rgb(255_219_51/0.35)]"
                    : chest
                      ? "border-dashed border-tape-gold bg-[color-mix(in_srgb,var(--tape-gold)_10%,transparent)]"
                      : "border-dashed border-border-hover"
              }`}
            >
              <span className="font-hand text-[12px] font-bold text-foreground-muted sm:text-[13px]">Day {day}</span>
              {chest ? <GiftIcon size={18} className="text-[#a77c0d]" /> : <span className="h-[18px]" aria-hidden="true" />}
              <Coins n={c.coins} className="text-[11px] sm:text-[12px]" />
              {done && (
                <span
                  aria-hidden="true"
                  className="stamp absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 border-[2.5px] bg-paper/70 sm:h-12 sm:w-12"
                  style={{ "--stamp-rot": `${i % 2 ? 12 : -12}deg` } as CSSProperties}
                >
                  <CheckIcon size={18} />
                </span>
              )}
            </li>
          );
        })}
      </ol>

      <div className="mt-8 grid gap-7 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div>
          <p className={LABEL}>This month</p>
          {/* A wall calendar: checked-in days are circled in red pen, today is highlighted. */}
          <div className="mt-3 grid max-w-sm grid-cols-7 gap-1 sm:gap-1.5" aria-label="Days checked in this month">
            {Array.from({ length: ci.daysInMonth }, (_, i) => {
              const d = i + 1;
              const done = ci.monthDays.includes(d);
              const today = d === ci.dayOfMonth;
              return (
                <span
                  key={d}
                  className={`flex aspect-square items-center justify-center font-hand text-[14px] font-bold tabular-nums ${
                    done
                      ? "rounded-full border-2 border-pen text-pen"
                      : today
                        ? "rounded-[6px] bg-[rgb(255_219_51/0.7)] text-foreground"
                        : d < ci.dayOfMonth
                          ? "text-foreground-muted/45"
                          : "text-foreground-muted"
                  }`}
                  style={done ? { rotate: `${((d % 3) - 1) * 5}deg` } : undefined}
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
          <ul className="mt-3">
            {ci.milestones.map((m) => (
              <li key={m.days} className="flex items-center gap-3 border-b border-[color:var(--rule-major)] py-2.5 text-[14px]">
                <span
                  aria-hidden="true"
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border-[1.5px] ${m.reached ? "border-pen text-pen" : "border-border-hover"}`}
                >
                  {m.reached && <CheckIcon size={14} />}
                </span>
                <span className={`min-w-0 flex-1 ${m.reached ? "text-foreground-muted line-through decoration-pen/60" : "text-foreground-secondary"}`}>
                  <span className="font-hand text-[15px] font-bold">{m.days} days</span>
                  {m.cosmetic ? ` · ${m.cosmetic}` : ""}
                  <span className="sr-only">{m.reached ? ", reached" : ""}</span>
                </span>
                {!m.reached && <Coins n={m.coins} className="text-[13px]" />}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/**
 * A quest written on a sticky note in its tier's color, taped to the page at a slight angle.
 * Claiming it presses a red "Done!" stamp onto the note.
 */
function QuestCard({ q, scope, canReroll, index }: { q: Quest; scope: "daily" | "weekly"; canReroll: boolean; index: number }) {
  const { act } = useProgress();
  const { busy, error, run } = useAction();
  const done = q.progress >= q.target;
  const game = q.game ? getGameById(q.game) : null;
  const tier = q.featured ? "featured" : q.tier;
  const style = {
    "--note-color": q.featured ? "var(--sticky)" : TIER_NOTE[q.tier] ?? "var(--sticky)",
    "--note-rot": `${index % 2 ? 0.9 : -1.1}deg`,
    "--tape-color": TAPES[index % TAPES.length],
    "--tape-rot": `${index % 2 ? 3 : -3}deg`,
  } as CSSProperties;
  return (
    <li className="sticky-note taped relative flex flex-col p-4 pt-5" style={style}>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="inline-flex items-center gap-1.5 font-hand text-[12px] font-bold uppercase tracking-[0.14em]" style={{ color: q.featured ? "#b4542c" : TIER_COLOR[q.tier] }}>
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: "currentColor" }} aria-hidden="true" />
          {tier === "featured" ? "Daily challenge" : q.tier}
        </span>
        <span className="flex items-center gap-2 text-[12px]">
          <Coins n={q.reward.coins} />
          <span className="whitespace-nowrap font-mono font-semibold tabular-nums text-[#5b5230]">+{q.reward.xp} XP</span>
        </span>
      </div>
      <p className={`mt-3 flex-1 font-hand text-[17px] font-bold leading-snug text-[#2b2614] ${q.claimed ? "line-through decoration-pen/70 decoration-2" : ""}`}>{q.description}</p>
      <div className="mt-4 flex items-center gap-3">
        <Bar value={q.progress} max={q.target} />
        <span className="shrink-0 font-mono text-[12px] font-semibold tabular-nums text-[#5b5230]">
          {q.progress.toLocaleString("en-US")}/{q.target.toLocaleString("en-US")}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {q.claimed ? (
          <span className="inline-flex min-h-10 items-center gap-1.5 font-hand text-[15px] font-bold text-pen">
            <CheckIcon size={15} /> Claimed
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
      {q.claimed && <DoneStamp className="absolute -right-2 -top-3" />}
      <ErrorNote error={error} />
    </li>
  );
}

/**
 * A closed week's Weekly Tournament prize, on a sticky note with the place's cup. Claiming it
 * pays the coins (plus the trophy and the champion title when earned) and the note leaves.
 */
function WeeklyPrizeCard({ w, index }: { w: WeeklyPrize; index: number }) {
  const { act } = useProgress();
  const { busy, error, run } = useAction();
  const extras = [w.title ? "the “Weekly Champion” title" : "", w.trophy ? "a profile trophy" : ""].filter(Boolean).join(" and ");
  const style = {
    "--note-color": w.rank <= 3 ? "var(--sticky)" : "var(--sticky-green)",
    "--note-rot": `${index % 2 ? 1 : -1.2}deg`,
    "--tape-color": w.rank === 1 ? "var(--tape-gold)" : TAPES[index % TAPES.length],
  } as CSSProperties;
  return (
    <li className="sticky-note taped relative flex flex-col p-4 pt-5" style={style}>
      <div className="flex items-start gap-3">
        {w.rank <= 3 ? (
          <PrizeDoodle place={w.rank} className="h-14 w-12 shrink-0" />
        ) : (
          <span aria-hidden="true" className="flex h-14 w-12 shrink-0 items-center justify-center text-[#5b5230]">
            <CoinIcon size={26} />
          </span>
        )}
        <div className="min-w-0">
          <p className="font-hand text-[12px] font-bold uppercase tracking-[0.14em] text-[#5b5230]">{w.label}</p>
          <p className="mt-1 font-hand text-[20px] font-bold leading-snug text-[#2b2614]">
            You finished <span className="tabular-nums">#{w.rank}</span>
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[13px] text-[#5b5230]">
            <Coins n={w.coins} />
            {extras && <span>and {extras}</span>}
          </p>
        </div>
      </div>
      <div className="mt-4">
        <button
          type="button"
          className={BTN}
          disabled={busy !== null}
          onClick={() => run("claim", () => act({ action: "claimWeekly", board: w.board }))}
        >
          {busy ? "Claiming..." : "Claim prize"}
        </button>
      </div>
      <ErrorNote error={error} />
    </li>
  );
}

export function TodayTab({ p }: { p: ClientProgress }) {
  const dailyDone = p.daily.items.filter((q) => q.claimed).length;
  const weeklyDone = p.weekly.items.filter((q) => q.claimed).length;
  const weeklyPrizes = p.weeklyPrizes ?? [];
  return (
    <>
      {weeklyPrizes.length > 0 && (
        <Section
          title="Tournament prizes"
          aside={
            <Link href="/weekly" className={`scribble-link font-hand text-[15px] font-bold text-accent ${FOCUS}`}>
              This week’s tournament
            </Link>
          }
        >
          <ul className="grid gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
            {weeklyPrizes.map((w, i) => (
              <WeeklyPrizeCard key={w.board} w={w} index={i} />
            ))}
          </ul>
        </Section>
      )}

      <Section title="Daily check-in" aside={<Countdown to={p.today.resetAt} prefix="New day in" />}>
        <CheckIn p={p} />
      </Section>

      <Section
        title="Daily quests"
        aside={
          <span className="flex items-center gap-4">
            <span className="font-hand text-[14px] text-foreground-muted">
              <span className="font-bold tabular-nums text-pen">{dailyDone}/3</span> claimed
            </span>
            <Countdown to={p.today.resetAt} />
          </span>
        }
      >
        <ul className="grid gap-x-5 gap-y-7 md:grid-cols-3">
          {p.daily.items.map((q, i) => (
            <QuestCard key={q.id} q={q} scope="daily" canReroll={!p.daily.rerolled} index={i} />
          ))}
        </ul>
        <p className="mt-5 flex flex-wrap items-center gap-2 font-hand text-[15px] text-foreground-secondary">
          <TargetIcon size={14} className="text-pen" />
          Claim all three for a bonus of <Coins n={p.daily.bonus.coins} className="font-sans text-[13px]" /> and {p.daily.bonus.xp} XP
          {p.daily.bonusClaimed && <CheckIcon size={14} className="text-pen" />}
          <span className="text-foreground-muted">
            · Plays today: {p.today.plays} · Play rewards {p.today.xpFromPlays}/600 XP
          </span>
        </p>
      </Section>

      <Section
        title="Weekly quests"
        aside={
          <span className="flex items-center gap-4">
            <span className="font-hand text-[14px] text-foreground-muted">
              <span className="font-bold tabular-nums text-pen">{weeklyDone}/5</span> claimed
            </span>
            <Countdown to={p.weekly.resetAt} />
          </span>
        }
      >
        <ul className="grid gap-x-4 gap-y-7 sm:grid-cols-2 lg:grid-cols-5">
          {p.weekly.items.map((q, i) => (
            <QuestCard key={q.id} q={q} scope="weekly" canReroll={false} index={i + 1} />
          ))}
        </ul>
        <div className={`${CARD} mt-6 flex flex-wrap items-center justify-between gap-3 px-4 py-3`}>
          <span className="flex items-center gap-2 font-hand text-[16px] font-bold text-foreground">
            <GiftIcon size={18} className="text-[#a77c0d]" /> Weekly chest: every weekly quest claimed
          </span>
          <span className="flex items-center gap-3 text-[13px]">
            <Coins n={p.weekly.chest.coins} />
            <span className="font-mono tabular-nums text-foreground-muted">+{p.weekly.chest.xp} XP · +1 freeze</span>
            {p.weekly.chestClaimed && <CheckIcon size={15} className="text-pen" />}
          </span>
        </div>
      </Section>
    </>
  );
}
