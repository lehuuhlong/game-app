"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth, LoginModal } from "@/components/auth";
import { StatusScreen, LostIcon } from "@/components/shared/StatusScreen";
import { Link } from "@/i18n/navigation";
import { AccountPanel } from "@/components/admin/AccountPanel";
import { BTN_PRIMARY, CARD, LABEL, Section, Tile, formatWhen, gameName, useKindLabel } from "@/components/admin/ui";
import { useLocale, useTranslations } from "next-intl";

type GameRow = {
  game: string;
  replayed: boolean;
  runs: number;
  replay_mismatch: number;
  score_rejected: number;
  match_rejected: number;
};
type EventRow = {
  id: string;
  kind: string;
  game: string | null;
  userId: string | null;
  reason: string;
  where: string | null;
  mode: string | null;
  digest: string | null;
  at: string;
};
type ActionRow = {
  id: string;
  admin: string;
  action: string;
  target: string;
  targetId: string;
  details: Record<string, unknown>;
  reason: string;
  at: string;
};
type Overview = {
  days: number;
  replayMode: string;
  legacyClaimUntil: string;
  accounts: { total: number; withoutPin: number; banned: number; newUsers: number };
  matches24h: number;
  byKind: Record<string, number>;
  games: GameRow[];
  recent: EventRow[];
  actions: ActionRow[];
};

const WINDOWS = [1, 7, 30];

export default function AdminPage() {
  const { user, isLoading } = useAuth();
  const [days, setDays] = useState(7);
  const [data, setData] = useState<Overview | null>(null);
  const [status, setStatus] = useState<"loading" | "ok" | "denied" | "error">("loading");
  const [selected, setSelected] = useState<string | null>(null);
  const t = useTranslations("admin");
  const locale = useLocale();
  const kindLabel = useKindLabel();

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/overview?days=${days}`, { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        setStatus("denied");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      setData(await res.json());
      setStatus("ok");
    } catch {
      setStatus("error");
    }
  }, [days]);

  useEffect(() => {
    if (isLoading || !user) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data on mount and on window change
    void load();
  }, [isLoading, user, load]);

  if (isLoading) return <div className="min-h-[70vh]" />;
  if (!user) {
    return (
      <>
        <StatusScreen
          code={t("code")}
          title={t("signIn.title")}
          message={t("signIn.message")}
          icon={<LostIcon />}
          actions={[{ label: t("home"), href: "/", primary: true }]}
        />
        <LoginModal allowClose title={t("signIn.modal")} />
      </>
    );
  }
  if (status === "denied") {
    return (
      <StatusScreen
        code="403"
        title={t("denied.title")}
        message={t("denied.message")}
        icon={<LostIcon />}
        actions={[{ label: t("home"), href: "/", primary: true }]}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{t("title")}</h1>
          <p className={`${LABEL} mt-1`}>{t("subtitle")}</p>
          {status === "ok" && <Link className={`${BTN_PRIMARY} mt-4`} href="/admin/events">{t("events.title")}</Link>}
        </div>
        <div className="flex items-center gap-3">
          <label htmlFor="admin-window" className="text-sm text-foreground-secondary">
            {t("window")}
          </label>
          <select
            id="admin-window"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-accent"
          >
            {WINDOWS.map((d) => (
              <option key={d} value={d}>
                {t("lastDays", { count: d })}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void load()}
            className="min-h-11 rounded-xl border border-border px-4 text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-accent"
          >
            {t("refresh")}
          </button>
        </div>
      </header>

      {status === "error" && (
        <p role="alert" className="mb-6 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground-secondary">
          {t("loadError")}
        </p>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Tile label={t("tiles.accounts")} value={data.accounts.total} note={t("tiles.new", { count: data.accounts.newUsers })} />
            <Tile
              label={t("tiles.withoutPin")}
              value={data.accounts.withoutPin}
              note={t("tiles.legacyEnds", { date: new Date(data.legacyClaimUntil).toLocaleDateString(locale) })}
            />
            <Tile label={t("tiles.suspended")} value={data.accounts.banned} />
            <Tile label={t("tiles.matches")} value={data.matches24h} />
            <Tile label={t("tiles.replayMode")} text={data.replayMode} note="REPLAY_MODE" />
            <Tile
              label={t("tiles.errors")}
              value={(data.byKind.server_error ?? 0) + (data.byKind.client_error ?? 0)}
              note={t("tiles.errorsNote", { server: data.byKind.server_error ?? 0, client: data.byKind.client_error ?? 0 })}
            />
          </div>

          <Section title={t("fairPlay.title")} hint={t("fairPlay.hint")}>
            <div className={`${CARD} overflow-x-auto`}>
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    {(["game", "runs", "mismatches", "rate", "scoreRejections", "matchRejections"] as const).map((k) => t(`fairPlay.columns.${k}`)).map((h) => (
                      <th key={h} scope="col" className={`${LABEL} px-4 py-3 font-semibold`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.games.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-foreground-secondary">
                        {t("fairPlay.empty")}
                      </td>
                    </tr>
                  )}
                  {data.games.map((g) => (
                    <tr key={g.game} className="border-b border-border last:border-0">
                      <th scope="row" className="px-4 py-3 font-semibold text-foreground">
                        {gameName(g.game)}
                        {g.replayed && <span className="ml-2 text-xs font-normal text-foreground-muted">{t("fairPlay.replayed")}</span>}
                      </th>
                      <Num value={g.runs} />
                      <Num value={g.replay_mismatch} warn={g.replay_mismatch > 0} />
                      <td className="px-4 py-3 font-mono tabular-nums text-foreground-secondary">
                        {g.replayed && g.runs > 0 ? `${((g.replay_mismatch / g.runs) * 100).toFixed(2)}%` : "—"}
                      </td>
                      <Num value={g.score_rejected} warn={g.score_rejected > 0} />
                      <Num value={g.match_rejected} warn={g.match_rejected > 0} />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <AccountPanel selected={selected} onSelect={setSelected} onChanged={() => void load()} />

          <Section title={t("recent.title")} hint={t("recent.hint")}>
            <ul className={`${CARD} divide-y divide-border`}>
              {data.recent.length === 0 && <li className="px-4 py-6 text-center text-sm text-foreground-secondary">{t("recent.empty")}</li>}
              {data.recent.map((e) => (
                <li key={e.id} className="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:items-baseline sm:gap-4">
                  <span className="w-40 shrink-0 font-mono text-xs tabular-nums text-foreground-muted">{formatWhen(e.at, locale)}</span>
                  <span className="w-36 shrink-0 font-semibold text-foreground">{kindLabel(e.kind)}</span>
                  <span className="min-w-0 flex-1 break-words text-foreground-secondary">
                    {e.game && <span className="text-foreground">{gameName(e.game)}: </span>}
                    {e.reason}
                    {e.where && <span className="text-foreground-muted"> · {e.where}</span>}
                    {e.digest && <span className="font-mono text-foreground-muted"> · {e.digest}</span>}
                  </span>
                  {e.userId && (
                    <button
                      type="button"
                      onClick={() => setSelected(e.userId)}
                      className="min-h-11 shrink-0 rounded-lg px-2 text-left text-sm font-semibold text-accent hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-accent sm:min-h-0"
                    >
                      {t("recent.open")}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </Section>

          <Section title={t("log.title")} hint={t("log.hint")}>
            <ul className={`${CARD} divide-y divide-border`}>
              {data.actions.length === 0 && <li className="px-4 py-6 text-center text-sm text-foreground-secondary">{t("log.empty")}</li>}
              {data.actions.map((a) => (
                <li key={a.id} className="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:items-baseline sm:gap-4">
                  <span className="w-40 shrink-0 font-mono text-xs tabular-nums text-foreground-muted">{formatWhen(a.at, locale)}</span>
                  <span className="min-w-0 flex-1 text-foreground-secondary">
                    <span className="font-semibold text-foreground">{a.admin}</span> {a.action}{" "}
                    <button type="button" onClick={() => setSelected(a.targetId)} className="font-semibold text-accent hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-accent">
                      {a.target}
                    </button>
                    {Object.keys(a.details).length > 0 && <span className="font-mono text-xs text-foreground-muted"> {JSON.stringify(a.details)}</span>}
                    <span className="block text-foreground-muted">{a.reason}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        </>
      )}
    </div>
  );
}

function Num({ value, warn = false }: { value: number; warn?: boolean }) {
  return <td className={`px-4 py-3 font-mono tabular-nums ${warn ? "font-semibold text-foreground" : "text-foreground-secondary"}`}>{value}</td>;
}
