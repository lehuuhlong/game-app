import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { getGameDisplayTitle } from "@/config/games";

/** Neutral admin-page primitives: slate surfaces, hairline borders, mono figures. */
export const CARD = "rounded-2xl border border-border bg-surface";
export const LABEL = "text-xs uppercase tracking-[0.12em] text-foreground-muted";
export const INPUT =
  "min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground placeholder:text-foreground-muted focus:border-accent focus-visible:outline-2 focus-visible:outline-accent";
export const BTN_PRIMARY =
  "inline-flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-cta px-4 text-sm font-semibold text-cta-foreground transition-colors duration-150 hover:bg-cta-hover active:scale-95 motion-reduce:active:scale-100 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
export const BTN_SECONDARY =
  "inline-flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-xl border border-border px-4 text-sm font-semibold text-foreground transition-colors duration-150 hover:border-border-hover hover:bg-surface-hover active:scale-95 motion-reduce:active:scale-100 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const KINDS = new Set(["replay_mismatch", "score_rejected", "match_rejected", "server_error", "client_error", "account_claim"]);

/** The readable name of an ops event kind (`admin.kinds.<kind>`), or the raw kind. */
export function useKindLabel() {
  const t = useTranslations("admin.kinds");
  return (kind: string) => (KINDS.has(kind) ? t(kind as "server_error") : kind);
}

export function gameName(id: string): string {
  return getGameDisplayTitle(id);
}

export function formatWhen(at: string | Date, locale?: string): string {
  const d = new Date(at);
  return d.toLocaleString(locale, { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-lg font-bold text-foreground">{title}</h2>
      {hint && <p className="mt-1 text-sm text-foreground-secondary">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Tile({ label, value, text, note }: { label: string; value?: number; text?: string; note?: string }) {
  return (
    <div className={`${CARD} px-4 py-4`}>
      <p className={LABEL}>{label}</p>
      <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">{text ?? value?.toLocaleString()}</p>
      {note && <p className="mt-1 text-xs text-foreground-muted">{note}</p>}
    </div>
  );
}
