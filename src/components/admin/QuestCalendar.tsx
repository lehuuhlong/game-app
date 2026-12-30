'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { EventOverview } from '@/app/api/admin/events/route';
import { dailyQuests, weeklyQuests, questReward, type QuestDef } from '@/config/progression/quests';
import { getActiveEvent } from '@/config/progression/events';
import { DAY_MS } from '@/config/tet2027';
import { useProgressText } from '@/i18n/progressText';
import { VN_OFFSET_MS, vnDayKey, vnDayStartMs, vnWeekKey } from '@/lib/vnTime';
import { Coins } from '@/components/rewards/ui';
import { BTN_SECONDARY, CARD, INPUT } from './ui';

type Season = EventOverview['seasons'][number];
type Group = { id: string; title: string; start: number; end: number; quests: Season['quests'] };

// A fixed local timestamp keeps the calendar and CSV identical in every browser time zone.
function stamp(ms: number) {
  return new Date(ms + VN_OFFSET_MS).toISOString().slice(0, 16).replace('T', ' ');
}

function download(rows: (string | number)[][], year: string) {
  const csv = rows.map((row) => row.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `quests-${year}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function QuestCalendar({ data }: { data: EventOverview }) {
  const t = useTranslations('admin.events.plan');
  const rewards = useTranslations('rewards');
  const text = useProgressText();
  const [selected, setSelected] = useState('');
  const today = vnDayKey(data.now);
  const day = selected || (today < '2027-01-01' ? '2027-01-01' : today);
  const year = day.slice(0, 4);
  const start = vnDayStartMs(day);
  const season = data.seasons.find((s) => start >= s.start && start < s.end)!;
  const lastDay = `${Math.max(2027, Number(today.slice(0, 4)))}-12-31`;

  function standard(q: QuestDef) {
    return { id: q.id, description: text.quest(q), reward: questReward(q.tier), secret: false };
  }

  function groups(at: number, s: Season): Group[] {
    const week = vnWeekKey(at);
    const monday = vnDayStartMs(week);
    const list: Group[] = [
      { id: s.id, title: text.season(s.number), start: s.start, end: s.end, quests: s.quests },
      { id: 'daily', title: rewards('today.dailyQuests'), start: at, end: at + DAY_MS, quests: dailyQuests(vnDayKey(at)).map(standard) },
      { id: 'weekly', title: rewards('today.weeklyQuests'), start: monday, end: monday + 7 * DAY_MS, quests: weeklyQuests(week).map(standard) },
    ];
    const ev = getActiveEvent(at);
    if (ev) {
      // The scoring window can be shorter than the advertised event (e.g. Valentine's Week).
      const scoring = data.schedule.find((e) => e.id === ev.id)?.scoringStart;
      list.push({
        id: ev.id, title: text.eventName(ev), start: scoring ?? ev.start, end: ev.end,
        quests: ev.quests.map((q) => ({
          id: q.id, description: text.eventQuest(q, ev.featuredGame, q.id),
          reward: { coins: q.coins, xp: 0 }, secret: false,
        })),
      });
    }
    return list;
  }

  function exportYear() {
    const rows: (string | number)[][] = [
      [t('group'), t('start'), t('end'), 'ID', t('objective'), rewards('season.secret'), t('coins'), 'XP'],
    ];
    const seen = new Set<string>();
    const end = vnDayStartMs(`${Number(year) + 1}-01-01`);
    for (let at = vnDayStartMs(`${year}-01-01`); at < end; at += DAY_MS) {
      const s = data.seasons.find((item) => at >= item.start && at < item.end)!;
      for (const group of groups(at, s)) {
        // Keep one row per quest, even for boards carried in from last year.
        const key = `${group.id}:${group.start}`;
        if (seen.has(key)) continue;
        seen.add(key);
        for (const q of group.quests) {
          rows.push([group.title, stamp(group.start), stamp(group.end), q.id, q.description,
            q.secret ? rewards('season.secret') : '', q.reward.coins, q.reward.xp]);
        }
      }
    }
    download(rows, year);
  }

  return (
    <details className={`${CARD} mt-6 px-5 py-2`}>
      <summary className="cursor-pointer py-3 font-bold text-accent">{t('title', { year })}</summary>
      <p className="text-sm text-foreground-secondary">{t('note')}</p>
      <div className="my-4 flex flex-wrap items-end gap-3">
        <label className="grid max-w-full gap-1 text-sm font-semibold">
          {rewards('season.quests')}
          <select
            className={INPUT}
            value={season.id}
            onChange={(e) => {
              const next = data.seasons.find((s) => s.id === e.target.value)!;
              setSelected(vnDayKey(Math.max(next.start, vnDayStartMs('2027-01-01'))));
            }}
          >
            {data.seasons.map((s) => (
              <option key={s.id} value={s.id}>
                {text.season(s.number)} · {vnDayKey(s.start)} – {vnDayKey(s.end - 1)}
              </option>
            ))}
          </select>
        </label>
        <label className="grid max-w-full gap-1 text-sm font-semibold">
          {t('day')}
          <input type="date" className={INPUT} value={day} min="2027-01-01" max={lastDay}
            onChange={(e) => { if (e.target.validity.valid) setSelected(e.target.value); }} />
        </label>
        {selected && <button type="button" className={BTN_SECONDARY} onClick={() => setSelected('')}>{t('reset')}</button>}
        <button type="button" className={BTN_SECONDARY} onClick={exportYear}>{t('export', { year })}</button>
      </div>
      <div className="grid items-start gap-x-8 gap-y-5 pb-4 lg:grid-cols-2">
        {groups(start, season).map((group, i) => (
          <div key={group.id} className={i === 0 ? 'lg:row-span-3' : ''}>
            <h3 className="font-bold">{group.title} · {group.quests.length}</h3>
            <p className="my-1 font-mono text-xs text-foreground-muted">{stamp(group.start)} – {stamp(group.end)}</p>
            <ol className="divide-y divide-border">
              {group.quests.map((q) => (
                <li key={q.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span>
                    {q.secret && <strong className="mr-2 text-pen">{rewards('season.secret')}</strong>}
                    {q.description}
                  </span>
                  <span className="inline-flex items-center gap-3 font-mono text-xs tabular-nums">
                    <Coins n={q.reward.coins} />
                    {q.reward.xp > 0 && <span>+{q.reward.xp} XP</span>}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      <h3 className="mt-4 font-bold">{rewards('achievements.seasonTitle')} · {season.achievements.length}</h3>
      <ul className="divide-y divide-border">
        {season.achievements.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
            <div>
              <p className="font-bold">{a.name} · {a.tier}</p>
              <p className="text-foreground-secondary">{a.description}</p>
            </div>
            <span className="inline-flex items-center gap-3 font-mono text-xs tabular-nums">
              <Coins n={a.reward.coins} /> +{a.reward.xp} XP
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
