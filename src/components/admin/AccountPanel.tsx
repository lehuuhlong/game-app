"use client";

import { Link } from "@/i18n/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { BTN_PRIMARY, BTN_SECONDARY, CARD, INPUT, KIND_LABEL, LABEL, Section, formatWhen, gameName } from "./ui";

type Found = { id: string; username: string; createdAt: string; hasPin: boolean; banned: boolean };
type Account = {
  id: string;
  username: string;
  createdAt: string;
  updatedAt: string;
  hasPin: boolean;
  banned: boolean;
  bannedReason: string | null;
  stats: Record<string, number>;
};
type Detail = {
  account: Account;
  statFields: string[];
  events: { id: string; kind: string; game: string | null; reason: string; where: string | null; at: string }[];
  actions: { id: string; admin: string; action: string; details: Record<string, unknown>; reason: string; at: string }[];
};

/** Search accounts, then suspend, restore, reset a stat or rename, always with a reason. */
export function AccountPanel({
  selected,
  onSelect,
  onChanged,
}: {
  selected: string | null;
  onSelect: (id: string | null) => void;
  onChanged: () => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Found[] | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState("");
  const [field, setField] = useState("");
  const [newName, setNewName] = useState("");

  const search = async (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const res = await fetch(`/api/admin/users?q=${encodeURIComponent(q)}`, { cache: "no-store" });
    const json = await res.json().catch(() => ({}));
    setResults(res.ok ? json.users : []);
    if (!res.ok) setMessage(json.error ?? "Search failed");
  };

  const loadDetail = useCallback(async (id: string) => {
    const res = await fetch(`/api/admin/users/${id}`, { cache: "no-store" });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      setDetail(json);
      setMessage(null);
    } else {
      setDetail(null);
      setMessage(json.error ?? "Could not load the account");
    }
  }, []);

  useEffect(() => {
    if (!selected) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load the account the page selected
    void loadDetail(selected);
  }, [selected, loadDetail]);

  const act = async (action: "ban" | "unban" | "reset" | "rename") => {
    if (!detail) return;
    const name = detail.account.username;
    const question =
      action === "ban"
        ? `Suspend ${name}? They leave every leaderboard and cannot save scores.`
        : action === "unban"
          ? `Restore ${name}?`
          : action === "reset"
            ? `Reset ${field} for ${name} to 0? This cannot be undone.`
            : `Rename ${name} to ${newName.trim()}?`;
    if (!window.confirm(question)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${detail.account.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason, field, newUsername: newName.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(json.error ?? "The action failed");
        return;
      }
      setMessage("Saved.");
      setReason("");
      setField("");
      setNewName("");
      await loadDetail(detail.account.id);
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const reasonOk = reason.trim().length >= 3;
  const a = detail?.account;

  return (
    <Section title="Accounts" hint="Find a player by name or id. Every change needs a reason and is written to the admin log.">
      <form onSubmit={search} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="admin-search" className="sr-only">
          Name or account id
        </label>
        <input id="admin-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name or account id" className={INPUT} />
        <button type="submit" className={BTN_PRIMARY}>
          Search
        </button>
      </form>

      {results && (
        <ul className={`${CARD} mt-3 divide-y divide-border`}>
          {results.length === 0 && <li className="px-4 py-4 text-sm text-foreground-secondary">No account found.</li>}
          {results.map((u) => (
            <li key={u.id}>
              <button
                type="button"
                onClick={() => onSelect(u.id)}
                className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-2 text-left text-sm hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span className="font-semibold text-foreground">{u.username}</span>
                <span className="text-xs text-foreground-muted">
                  {u.banned ? "Suspended · " : ""}
                  {u.hasPin ? "PIN" : "No PIN"} · joined {new Date(u.createdAt).toLocaleDateString()}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {message && (
        <p role="status" className="mt-3 text-sm text-foreground-secondary">
          {message}
        </p>
      )}

      {a && detail && (
        <div className={`${CARD} mt-4 p-5`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold text-foreground">{a.username}</h3>
              <p className="mt-1 font-mono text-xs text-foreground-muted">{a.id}</p>
              <p className="mt-2 text-sm text-foreground-secondary">
                {a.banned ? `Suspended: ${a.bannedReason ?? "no reason recorded"}` : "Active"} · {a.hasPin ? "PIN set" : "No PIN"} · joined{" "}
                {new Date(a.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div className="flex gap-2">
              <Link href={`/players/${encodeURIComponent(a.username)}`} className={BTN_SECONDARY}>
                Profile
              </Link>
              <button type="button" onClick={() => onSelect(null)} className={BTN_SECONDARY}>
                Close
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <div>
              <p className={LABEL}>Stats (non-zero)</p>
              <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
                {Object.keys(a.stats).length === 0 && <dd className="col-span-2 text-foreground-secondary">No stats yet.</dd>}
                {Object.entries(a.stats).map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="font-mono text-xs text-foreground-secondary">{k}</dt>
                    <dd className="text-right font-mono tabular-nums text-foreground">{v.toLocaleString()}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="flex flex-col gap-3">
              <label htmlFor="admin-reason" className={LABEL}>
                Reason (required)
              </label>
              <input
                id="admin-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={300}
                placeholder="e.g. impossible 2048 score, replay mismatch"
                className={INPUT}
              />

              <div className="flex flex-wrap gap-2">
                {a.banned ? (
                  <button type="button" disabled={busy || !reasonOk} onClick={() => void act("unban")} className={BTN_SECONDARY}>
                    Restore account
                  </button>
                ) : (
                  <button type="button" disabled={busy || !reasonOk} onClick={() => void act("ban")} className={BTN_SECONDARY}>
                    Suspend account
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <label htmlFor="admin-field" className="sr-only">
                  Stat to reset
                </label>
                <select id="admin-field" value={field} onChange={(e) => setField(e.target.value)} className={INPUT}>
                  <option value="">Stat to reset…</option>
                  {detail.statFields.map((f) => (
                    <option key={f} value={f}>
                      {f}
                      {a.stats[f] ? ` (${a.stats[f]})` : ""}
                    </option>
                  ))}
                </select>
                <button type="button" disabled={busy || !reasonOk || !field} onClick={() => void act("reset")} className={BTN_SECONDARY}>
                  Reset to 0
                </button>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <label htmlFor="admin-rename" className="sr-only">
                  New name
                </label>
                <input id="admin-rename" value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={20} placeholder="New name" className={INPUT} />
                <button type="button" disabled={busy || !reasonOk || newName.trim().length < 2} onClick={() => void act("rename")} className={BTN_SECONDARY}>
                  Rename
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <div>
              <p className={LABEL}>Events for this account</p>
              <ul className="mt-2 space-y-2 text-sm">
                {detail.events.length === 0 && <li className="text-foreground-secondary">None in the last 30 days.</li>}
                {detail.events.map((e) => (
                  <li key={e.id} className="text-foreground-secondary">
                    <span className="font-mono text-xs tabular-nums text-foreground-muted">{formatWhen(e.at)}</span>{" "}
                    <span className="font-semibold text-foreground">{KIND_LABEL[e.kind] ?? e.kind}</span>
                    {e.game && ` · ${gameName(e.game)}`} · {e.reason}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className={LABEL}>Admin actions on this account</p>
              <ul className="mt-2 space-y-2 text-sm">
                {detail.actions.length === 0 && <li className="text-foreground-secondary">None.</li>}
                {detail.actions.map((x) => (
                  <li key={x.id} className="text-foreground-secondary">
                    <span className="font-mono text-xs tabular-nums text-foreground-muted">{formatWhen(x.at)}</span>{" "}
                    <span className="font-semibold text-foreground">
                      {x.admin} {x.action}
                    </span>{" "}
                    {Object.keys(x.details).length > 0 && <span className="font-mono text-xs">{JSON.stringify(x.details)} </span>}· {x.reason}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}
