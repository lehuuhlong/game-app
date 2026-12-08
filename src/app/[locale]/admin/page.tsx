"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth, LoginModal } from "@/components/auth";
import { StatusScreen, LostIcon } from "@/components/shared/StatusScreen";
import { AccountPanel } from "@/components/admin/AccountPanel";
import { CARD, LABEL, Section, Tile, formatWhen, gameName, KIND_LABEL } from "@/components/admin/ui";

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
          code="Admin"
          title="Sign in to continue"
          message="The admin page is open to listed admin accounts with a PIN."
          icon={<LostIcon />}
          actions={[{ label: "Home", href: "/", primary: true }]}
        />
        <LoginModal allowClose title="Admin sign-in" />
      </>
    );
  }
  if (status === "denied") {
    return (
      <StatusScreen
        code="403"
        title="Admin access only"
        message="This account is not an admin, or it needs a PIN and a fresh sign-in."
        icon={<LostIcon />}
        actions={[{ label: "Home", href: "/", primary: true }]}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Admin</h1>
          <p className={`${LABEL} mt-1`}>Operations</p>
        </div>
        <div className="flex items-center gap-3">
          <label htmlFor="admin-window" className="text-sm text-foreground-secondary">
            Window
          </label>
          <select
            id="admin-window"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-accent"
          >
            {WINDOWS.map((d) => (
              <option key={d} value={d}>
                Last {d} day{d > 1 ? "s" : ""}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void load()}
            className="min-h-11 rounded-xl border border-border px-4 text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-accent"
          >
            Refresh
          </button>
        </div>
      </header>

      {status === "error" && (
        <p role="alert" className="mb-6 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground-secondary">
          Could not load the overview. Check the database, then refresh.
        </p>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Tile label="Accounts" value={data.accounts.total} note={`${data.accounts.newUsers} new`} />
            <Tile
              label="Without PIN"
              value={data.accounts.withoutPin}
              note={`name sign-in ends ${new Date(data.legacyClaimUntil).toLocaleDateString()}`}
            />
            <Tile label="Suspended" value={data.accounts.banned} />
            <Tile label="Matches, 24 h" value={data.matches24h} />
            <Tile label="Replay mode" text={data.replayMode} note="REPLAY_MODE" />
            <Tile
              label="Errors"
              value={(data.byKind.server_error ?? 0) + (data.byKind.client_error ?? 0)}
              note={`${data.byKind.server_error ?? 0} server · ${data.byKind.client_error ?? 0} client`}
            />
          </div>

          <Section title="Fair play by game" hint="Counted runs come from the rewards log (signed-in players). A replayed game with no mismatches over many runs is ready for REPLAY_MODE=enforce.">
            <div className={`${CARD} overflow-x-auto`}>
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    {["Game", "Counted runs", "Replay mismatches", "Mismatch rate", "Score rejections", "Match rejections"].map((h) => (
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
                        No runs or rejections in this window.
                      </td>
                    </tr>
                  )}
                  {data.games.map((g) => (
                    <tr key={g.game} className="border-b border-border last:border-0">
                      <th scope="row" className="px-4 py-3 font-semibold text-foreground">
                        {gameName(g.game)}
                        {g.replayed && <span className="ml-2 text-xs font-normal text-foreground-muted">replayed</span>}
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

          <Section title="Recent events" hint="Newest first, kept 30 days.">
            <ul className={`${CARD} divide-y divide-border`}>
              {data.recent.length === 0 && <li className="px-4 py-6 text-center text-sm text-foreground-secondary">Nothing recorded yet.</li>}
              {data.recent.map((e) => (
                <li key={e.id} className="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:items-baseline sm:gap-4">
                  <span className="w-40 shrink-0 font-mono text-xs tabular-nums text-foreground-muted">{formatWhen(e.at)}</span>
                  <span className="w-36 shrink-0 font-semibold text-foreground">{KIND_LABEL[e.kind] ?? e.kind}</span>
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
                      Open account
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Admin log" hint="Every change made from this page.">
            <ul className={`${CARD} divide-y divide-border`}>
              {data.actions.length === 0 && <li className="px-4 py-6 text-center text-sm text-foreground-secondary">No admin actions yet.</li>}
              {data.actions.map((a) => (
                <li key={a.id} className="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:items-baseline sm:gap-4">
                  <span className="w-40 shrink-0 font-mono text-xs tabular-nums text-foreground-muted">{formatWhen(a.at)}</span>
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
