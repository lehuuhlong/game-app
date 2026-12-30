/**
 * Progression copy (achievements, cosmetics, events, seasons, quests and reward notices) in
 * the interface language. The config files keep the English names for logs and the admin
 * pages; this module rebuilds each line from ids and numbers with the `progress` and `quests`
 * messages. The server uses it through `getProgressText()` (serialize.ts), the client through
 * `useProgressText()`.
 */

import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getGameDisplayTitle } from "@/config/games";
import { badgeTier, seasonBadge, type AchievementDef } from "@/config/progression/achievements";
import { getCosmetic } from "@/config/progression/cosmetics";
import type { ThemeId } from "@/config/progression/events";
import { isWeekKey, weekStartMs, weeklyRuleFor } from "@/config/weekly";

/** One piece of a notice line: a `progress.notices` message and/or a named thing. */
export interface NoticePart {
  /** Key under `progress.notices`; a referenced name below arrives as `{name}`. */
  k?: string;
  v?: Record<string, string | number>;
  /** Achievement name / achievement description. */
  a?: string;
  ad?: string;
  /** Cosmetic, event (id) and season (number) names. */
  c?: string;
  e?: string;
  s?: number;
  /** A trophy board, e.g. `season:s3`. */
  b?: string;
  /** A daily, weekly or discovered season quest. */
  q?: { kind: string; target: number; game?: string | null; secondGame?: string };
}

/** Title and detail of a notice, each joined with " · ". */
export interface NoticeMsg {
  t: NoticePart[];
  d?: NoticePart[];
}

type Values = Record<string, string | number>;
/** A translator over the whole message tree (keys checked by check_messages.py, not tsc). */
export interface LooseTranslator {
  (key: string, values?: Values): string;
  has(key: string): boolean;
}

const ACHIEVEMENT_ID = /^(.+)-(score|wins)-(\d)$/;

// Only the server supplies the rule lookup. A client can name an earned sticker by ID.
export function progressText(t: LooseTranslator, locale: string, lookup?: (id: string) => AchievementDef | undefined) {
  const num = (n: number) => new Intl.NumberFormat(locale).format(n);
  const tr = (key: string, values?: Values, fallback = "") => (t.has(key) ? t(key, values) : fallback);

  const cosmetic = (id: string | null | undefined): string | null => {
    const def = getCosmetic(id);
    if (!def || !id) return null;
    const season = /^s(\d{1,3})-(frame|title|champion)$/.exec(id);
    if (season) {
      const key = season[2] === "frame" ? "seasonRing" : season[2] === "champion" ? "seasonChampion" : "seasonVeteran";
      return tr(`progress.cosmetics.${key}`, { n: Number(season[1]) }, def.name);
    }
    return tr(`progress.cosmetics.${id}`, undefined, def.name);
  };

  const eventKey = (id: string, theme?: string) => {
    if (id === "tet-2027") return id;
    if (/^womensday-oct-/.test(id)) return "womensday-oct";
    return theme ?? id.replace(/-\d{4}$/, "");
  };
  const eventName = (ev: { id: string; theme?: string; name?: string }) =>
    tr(`progress.events.${eventKey(ev.id, ev.theme)}.name`, undefined, ev.name ?? ev.id);
  const eventTagline = (ev: { id: string; theme?: string; tagline?: string }) =>
    tr(`progress.events.${eventKey(ev.id, ev.theme)}.tagline`, undefined, ev.tagline ?? "");

  const season = (n: number) => tr("progress.season", { n }, `Season ${n}`);

  const achievementName = (id: string) => {
    const badge = seasonBadge(id);
    const name = tr(`progress.achievements.names.${badge?.nameKey ?? id}`, undefined, lookup?.(id)?.name ?? id);
    return badge ? `${season(badge.number)} · ${name}` : name;
  };

  const achievementDescription = (id: string) => {
    const def = lookup?.(id);
    if (!def) return "";
    const target = num(def.target);
    const game = def.game ? getGameDisplayTitle(def.game) : "";
    const base = "progress.achievements.desc";
    if (def.season) {
      const stat = def.stat.slice("season.".length);
      if (stat === "tier") return tr("progress.achievements.pass", { target }, def.description);
      if (stat === "secrets" || stat === "spring") return tr(`seasonConditions.${stat}`, undefined, def.description);
      const kind = { bestDayWins: "day_wins", bestVariety: "day_variety", chests: "week_chests" }[stat] ?? stat;
      return quest({ kind, target: def.target }, def.description);
    }
    if (def.secret) return tr(`seasonConditions.secret.${id}`, undefined, def.description);
    const meta = /^meta-(.+)-\d$/.exec(id);
    if (meta) return tr(`${base}.meta.${meta[1]}`, { target }, def.description);
    if (/-clear-/.test(id)) {
      const level = tr(`progress.achievements.levels.${def.stat}`, undefined, def.stat);
      return tr(`${base}.clear`, { game, level }, def.description);
    }
    const m = ACHIEVEMENT_ID.exec(id);
    if (m?.[2] === "score") return tr(`${base}.score`, { target, game }, def.description);
    if (m?.[2] === "wins") {
      if (def.game === "wordle") return tr(`${base}.winsWordle`, { target }, def.description);
      if (def.game === "typecomet") return tr(`${base}.winsTypecomet`, { target }, def.description);
      return tr(`${base}.wins`, { target, game }, def.description);
    }
    return def.description;
  };

  const quest = (q: NonNullable<NoticePart["q"]>, fallback = "") => {
    const game = q.game ? getGameDisplayTitle(q.game) : "";
    const count = q.target;
    switch (q.kind) {
      case "plays":
        return tr("quests.plays", { count }, fallback);
      case "plays_game":
        return tr("quests.playsGame", { count, game }, fallback);
      case "score":
        return tr("quests.score", { count: num(count), game }, fallback);
      case "distinct":
        return tr("quests.distinct", { count }, fallback);
      case "wins":
        return game ? tr("quests.winsGame", { game }, fallback) : tr("quests.wins", { count }, fallback);
      case "minutes":
        return tr("quests.minutes", { count }, fallback);
      case "day_wins":
        return tr("seasonConditions.wins", { count }, fallback);
      case "day_plays":
        return tr("seasonConditions.plays", { count }, fallback);
      case "week_chests":
        return tr("seasonConditions.chests", { count }, fallback);
      case "weekly_claims":
        return tr("quests.weeklyClaims", { count }, fallback);
      case "daily_claims":
        return tr("quests.dailyClaims", { count }, fallback);
      case "season_xp":
        return tr("quests.seasonXp", { count: num(count) }, fallback);
      case "day_variety":
        return tr("seasonConditions.variety", { count }, fallback);
      case "sweeps":
        return tr("seasonConditions.sweeps", { count }, fallback);
      case "pair":
        return tr("seasonConditions.pair", { game, other: getGameDisplayTitle(q.secondGame ?? "") }, fallback);
      case "daily_quests":
        return tr("quests.dailyQuests", { count }, fallback);
      case "checkins":
        return tr("quests.checkins", { count }, fallback);
      default:
        return fallback;
    }
  };

  const eventQuest = (q: { kind: string; target: number }, featuredGame: string, fallback: string) => {
    const base = "progress.eventQuests";
    if (q.kind === "plays") return tr(`${base}.plays`, { count: q.target }, fallback);
    if (q.kind === "checkins") return tr(`${base}.checkins`, { count: q.target }, fallback);
    if (q.kind === "daily_quests") return tr(`${base}.dailyQuests`, { count: q.target }, fallback);
    return tr(`${base}.featured`, { target: num(q.target), game: getGameDisplayTitle(featuredGame) }, fallback);
  };

  const board = (id: string, fallback: string) => {
    const [kind, key = ""] = id.split(":");
    if (kind === "season") {
      const n = Number(key.slice(1));
      return Number.isInteger(n) && n > 0 ? season(n) : fallback;
    }
    if (kind === "event") {
      const year = /-(\d{4})$/.exec(key)?.[1];
      return year ? tr("progress.boards.event", { name: eventName({ id: key }), year }, fallback) : fallback;
    }
    if (kind === "weekly" && isWeekKey(key)) {
      // The week's Monday, shown as a calendar day (the key is already a Vietnam date).
      const date = new Intl.DateTimeFormat(locale, { timeZone: "UTC", day: "numeric", month: "short" }).format(weekStartMs(key) + 7 * 3600000);
      return tr("progress.boards.weekly", { game: getGameDisplayTitle(weeklyRuleFor(key).id), date }, fallback);
    }
    return fallback;
  };

  const part = (p: NoticePart): string => {
    const ref =
      p.a !== undefined
        ? achievementName(p.a)
        : p.ad !== undefined
        ? achievementDescription(p.ad)
        : p.c !== undefined
        ? cosmetic(p.c) ?? p.c
        : p.e !== undefined
        ? eventName({ id: p.e })
        : p.s !== undefined
        ? season(p.s)
        : p.b !== undefined
        ? board(p.b, p.b)
        : p.q
        ? quest(p.q)
        : "";
    if (!p.k) return ref;
    const values: Values = { ...(p.v ?? {}) };
    if (ref) values.name = ref;
    return tr(`progress.notices.${p.k}`, values, ref);
  };
  const line = (parts: NoticePart[] | undefined) => (parts ?? []).map(part).filter(Boolean).join(" · ");

  return {
    num,
    cosmetic,
    eventName,
    eventTagline,
    chip: (theme: ThemeId, fallback: string) => tr(`progress.chips.${theme}`, undefined, fallback),
    season,
    achievementName,
    achievementDescription,
    secretName: () => tr("progress.secretName", undefined, "Secret achievement"),
    secretHint: (id: string) => tr(`seasonConditions.hints.${seasonBadge(id)?.nameKey ?? id}`, undefined, tr("progress.achievements.hidden")),
    badgeCaption: (id: string) => badgeTier(id) === "secret" ? tr("progress.secretName") : achievementDescription(id),
    rank: (rank: number) => tr("progress.notices.rank", { rank }, `#${rank}`),
    tier: (tier: string) => tr(`progress.achievements.tiers.${tier}`, undefined, tier),
    quest,
    eventQuest,
    board,
    notice: (msg: NoticeMsg) => ({ title: line(msg.t), detail: line(msg.d) || null }),
  };
}

export type ProgressText = ReturnType<typeof progressText>;

/** Client hook: the same helpers in the current interface language. */
export function useProgressText(): ProgressText {
  const t = useTranslations();
  const locale = useLocale();
  return useMemo(() => progressText(t as unknown as LooseTranslator, locale), [t, locale]);
}
