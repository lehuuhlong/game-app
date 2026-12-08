"use client";

import { Link } from "@/i18n/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { BTN_PRIMARY, BTN_SECONDARY, CARD, INPUT, LABEL, Section, formatWhen, gameName, useKindLabel } from "./ui";
import { useLocale, useTranslations } from "next-intl";
import { useErrorText } from "@/i18n/errorText";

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
  const t = useTranslations("admin.accounts");
  const locale = useLocale();
  const errorText = useErrorText();
  const kindLabel = useKindLabel();
  const day = (iso: string) => new Date(iso).toLocaleDateString(locale);

  const search = async (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const res = await fetch(`/api/admin/users?q=${encodeURIComponent(q)}`, { cache: "no-store" });
    const json = await res.json().catch(() => ({}));
    setResults(res.ok ? json.users : []);
    if (!res.ok) setMessage(json.error ?? t("searchFailed"));
  };

  const loadDetail = useCallback(async (id: string) => {
    const res = await fetch(`/api/admin/users/${id}`, { cache: "no-store" });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      setDetail(json);
      setMessage(null);
    } else {
      setDetail(null);
      setMessage(json.error ?? t("loadFailed"));
    }
  }, [t]);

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
        ? t("confirm.ban", { name })
        : action === "unban"
          ? t("confirm.unban", { name })
          : action === "reset"
            ? t("confirm.reset", { name, field })
            : t("confirm.rename", { name, newName: newName.trim() });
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
        setMessage(json.error ?? t("actionFailed"));
        return;
      }
      setMessage(t("saved"));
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
    <Section title={t("title")} hint={t("hint")}>
      <form onSubmit={search} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="admin-search" className="sr-only">
          {t("query")}
        </label>
        <input id="admin-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("query")} className={INPUT} />
        <button type="submit" className={BTN_PRIMARY}>
          {t("search")}
        </button>
      </form>

      {results && (
        <ul className={`${CARD} mt-3 divide-y divide-border`}>
          {results.length === 0 && <li className="px-4 py-4 text-sm text-foreground-secondary">{t("noResults")}</li>}
          {results.map((u) => (
            <li key={u.id}>
              <button
                type="button"
                onClick={() => onSelect(u.id)}
                className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-2 text-left text-sm hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span className="font-semibold text-foreground">{u.username}</span>
                <span className="text-xs text-foreground-muted">
                  {u.banned ? `${t("suspended")} · ` : ""}
                  {u.hasPin ? t("pin") : t("noPin")} · {t("joined", { date: day(u.createdAt) })}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {message && (
        <p role="status" className="mt-3 text-sm text-foreground-secondary">
          {errorText(message)}
        </p>
      )}

      {a && detail && (
        <div className={`${CARD} mt-4 p-5`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold text-foreground">{a.username}</h3>
              <p className="mt-1 font-mono text-xs text-foreground-muted">{a.id}</p>
              <p className="mt-2 text-sm text-foreground-secondary">
                {a.banned ? t("suspendedFor", { reason: a.bannedReason ?? t("noReason") }) : t("active")} · {a.hasPin ? t("pinSet") : t("noPin")} ·{" "}
                {t("joined", { date: day(a.createdAt) })}
              </p>
            </div>
            <div className="flex gap-2">
              <Link href={`/players/${encodeURIComponent(a.username)}`} className={BTN_SECONDARY}>
                {t("profile")}
              </Link>
              <button type="button" onClick={() => onSelect(null)} className={BTN_SECONDARY}>
                {t("close")}
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <div>
              <p className={LABEL}>{t("stats")}</p>
              <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
                {Object.keys(a.stats).length === 0 && <dd className="col-span-2 text-foreground-secondary">{t("noStats")}</dd>}
                {Object.entries(a.stats).map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="font-mono text-xs text-foreground-secondary">{k}</dt>
                    <dd className="text-right font-mono tabular-nums text-foreground">{v.toLocaleString(locale)}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="flex flex-col gap-3">
              <label htmlFor="admin-reason" className={LABEL}>
                {t("reason")}
              </label>
              <input
                id="admin-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={300}
                placeholder={t("reasonPlaceholder")}
                className={INPUT}
              />

              <div className="flex flex-wrap gap-2">
                {a.banned ? (
                  <button type="button" disabled={busy || !reasonOk} onClick={() => void act("unban")} className={BTN_SECONDARY}>
                    {t("restore")}
                  </button>
                ) : (
                  <button type="button" disabled={busy || !reasonOk} onClick={() => void act("ban")} className={BTN_SECONDARY}>
                    {t("suspend")}
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <label htmlFor="admin-field" className="sr-only">
                  {t("statToReset")}
                </label>
                <select id="admin-field" value={field} onChange={(e) => setField(e.target.value)} className={INPUT}>
                  <option value="">{t("statToResetPick")}</option>
                  {detail.statFields.map((f) => (
                    <option key={f} value={f}>
                      {f}
                      {a.stats[f] ? ` (${a.stats[f]})` : ""}
                    </option>
                  ))}
                </select>
                <button type="button" disabled={busy || !reasonOk || !field} onClick={() => void act("reset")} className={BTN_SECONDARY}>
                  {t("reset")}
                </button>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <label htmlFor="admin-rename" className="sr-only">
                  {t("newName")}
                </label>
                <input id="admin-rename" value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={20} placeholder={t("newName")} className={INPUT} />
                <button type="button" disabled={busy || !reasonOk || newName.trim().length < 2} onClick={() => void act("rename")} className={BTN_SECONDARY}>
                  {t("rename")}
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <div>
              <p className={LABEL}>{t("events")}</p>
              <ul className="mt-2 space-y-2 text-sm">
                {detail.events.length === 0 && <li className="text-foreground-secondary">{t("noEvents")}</li>}
                {detail.events.map((e) => (
                  <li key={e.id} className="text-foreground-secondary">
                    <span className="font-mono text-xs tabular-nums text-foreground-muted">{formatWhen(e.at, locale)}</span>{" "}
                    <span className="font-semibold text-foreground">{kindLabel(e.kind)}</span>
                    {e.game && ` · ${gameName(e.game)}`} · {e.reason}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className={LABEL}>{t("actions")}</p>
              <ul className="mt-2 space-y-2 text-sm">
                {detail.actions.length === 0 && <li className="text-foreground-secondary">{t("none")}</li>}
                {detail.actions.map((x) => (
                  <li key={x.id} className="text-foreground-secondary">
                    <span className="font-mono text-xs tabular-nums text-foreground-muted">{formatWhen(x.at, locale)}</span>{" "}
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
