import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Full-page status message for the 404 and error pages: an icon ring, a mono status code,
 * a title, one line of copy and up to two actions. Neutral tokens only, so it reads on every
 * surface the Navbar picks for the URL (observatory, wall or arena).
 */
export type StatusAction =
  | { label: string; href: string; primary?: boolean }
  | { label: string; onClick: () => void; primary?: boolean };

const BUTTON =
  "inline-flex min-h-11 items-center justify-center rounded-xl px-5 text-sm font-semibold transition-colors duration-150 active:scale-95 motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const PRIMARY = `${BUTTON} bg-cta text-cta-foreground hover:bg-cta-hover`;
const SECONDARY = `${BUTTON} border border-border text-foreground hover:border-border-hover hover:bg-surface-hover`;

export function StatusScreen({
  code,
  title,
  message,
  icon,
  actions,
  footnote,
}: {
  code: string;
  title: string;
  message: string;
  icon: ReactNode;
  actions: StatusAction[];
  footnote?: ReactNode;
}) {
  return (
    <section className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col items-center justify-center px-6 py-16 text-center">
      <div
        aria-hidden="true"
        className="mb-6 flex h-14 w-14 items-center justify-center rounded-full border border-border text-accent"
      >
        {icon}
      </div>
      <p className="font-mono text-xs font-semibold uppercase tabular-nums tracking-[0.2em] text-foreground-muted">
        {code}
      </p>
      <h1 className="mt-3 text-2xl font-bold text-foreground sm:text-3xl">{title}</h1>
      <p className="mt-3 text-sm leading-relaxed text-foreground-secondary">{message}</p>
      <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        {actions.map((action) => {
          const className = action.primary ? PRIMARY : SECONDARY;
          return "href" in action ? (
            <Link key={action.label} href={action.href} className={className}>
              {action.label}
            </Link>
          ) : (
            <button key={action.label} type="button" onClick={action.onClick} className={className}>
              {action.label}
            </button>
          );
        })}
      </div>
      {footnote ? <p className="mt-6 font-mono text-xs tabular-nums text-foreground-muted">{footnote}</p> : null}
    </section>
  );
}

/** Compass with a broken needle: "nothing here". */
export function LostIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5 13 13l-4.5 2.5L11 11z" />
    </svg>
  );
}

/** Triangle with an exclamation mark: "something broke". */
export function AlertIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}
