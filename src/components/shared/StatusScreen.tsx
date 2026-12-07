import Link from "next/link";
import type { ReactNode } from "react";
import { PenCircle } from "@/components/notebook/doodles";

/**
 * Full-page status message for the 404 and error pages: an index card taped to the page, the
 * status code written large in red pen and circled, a sticker with the icon, a hand-lettered
 * title, one line of copy and up to two actions.
 */
export type StatusAction =
  | { label: string; href: string; primary?: boolean }
  | { label: string; onClick: () => void; primary?: boolean };

const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const PRIMARY = `btn-ink h-11 px-5 text-[14px] ${FOCUS}`;
const SECONDARY = `btn-pencil h-11 px-5 text-[14px] ${FOCUS}`;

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
    <section className="mx-auto flex min-h-[70vh] w-full max-w-lg flex-col items-center justify-center px-6 py-16 text-center">
      <div className="sheet taped relative w-full rotate-[-0.6deg] rounded-[4px] px-6 pb-9 pt-12 [--tape-rot:-3deg] [--tape-w:96px] sm:px-10">
        {/* A round sticker with the icon, stuck on the corner */}
        <span
          aria-hidden="true"
          className="absolute -right-3 -top-4 flex h-14 w-14 rotate-12 items-center justify-center rounded-full border-2 border-paper bg-sticky text-pen shadow-surface-md"
        >
          {icon}
        </span>
        <div className="relative mx-auto w-fit px-2">
          <p className="font-hand text-[clamp(3.4rem,10vw,4.6rem)] font-bold leading-none tabular-nums text-pen">{code}</p>
          <PenCircle className="pointer-events-none absolute -left-7 -top-5 h-[calc(100%+2.5rem)] w-[calc(100%+3.5rem)] text-pen/70" draw={false} />
        </div>
        <h1 className="mt-9 text-balance font-hand text-[clamp(1.6rem,4vw,2.1rem)] font-bold leading-tight text-accent">{title}</h1>
        <p className="mx-auto mt-3 max-w-sm text-pretty text-[15px] leading-relaxed text-foreground-secondary">{message}</p>
        <div className="mt-8 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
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
      </div>
    </section>
  );
}

/** Compass with a broken needle: "nothing here". */
export function LostIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5 13 13l-4.5 2.5L11 11z" />
    </svg>
  );
}

/** Triangle with an exclamation mark: "something broke". */
export function AlertIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}
