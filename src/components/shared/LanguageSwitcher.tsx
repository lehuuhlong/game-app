"use client";

/**
 * Interface language picker. Opens the same page under the chosen language's URL (`/vi/games`;
 * English has no prefix) and remembers the choice in the `NEXT_LOCALE` cookie, which the proxy
 * reads to send a bare URL to that language.
 *
 * - `menu`: a navbar button with a popover list (desktop).
 * - `list`: an inline row of languages (mobile menu, footer).
 */

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { LOCALES, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, LOCALE_NAMES, LOCALE_SHORT, type Locale } from "@/i18n/config";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** A hand-drawn globe: a wobbly circle with its meridian and two parallels. */
function GlobeIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.2c5 .1 8.8 4 8.7 8.9-.1 4.9-4 8.7-8.9 8.6-4.8-.1-8.6-4-8.5-8.9.1-4.8 4-8.7 8.7-8.6Z" />
      <path d="M12.1 3.4c-2.6 2.4-3.9 5.3-3.9 8.6 0 3.3 1.3 6.3 3.8 8.6M12.1 3.4c2.4 2.4 3.7 5.3 3.7 8.6 0 3.3-1.3 6.2-3.8 8.6" />
      <path d="M3.9 9.1c5.4-.5 10.8-.5 16.2 0M3.9 15c5.4.5 10.8.5 16.2 0" />
    </svg>
  );
}

/** Stores the language and opens this page in it (query string kept). */
function useSwitchLocale() {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const switchTo = (next: Locale) => {
    // Written first: the proxy sends a bare (English) URL to the cookie's language.
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax`;
    startTransition(() => router.replace(`${pathname}${window.location.search}`, { locale: next, scroll: false }));
  };
  return { switchTo, pending };
}

export function LanguageSwitcher({ variant = "menu", className = "" }: { variant?: "menu" | "list"; className?: string }) {
  return variant === "menu" ? <LanguageMenu className={className} /> : <LanguageList className={className} />;
}

function LanguageMenu({ className }: { className: string }) {
  const t = useTranslations("language");
  const locale = useLocale();
  const { switchTo, pending } = useSwitchLocale();
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={listId}
        aria-label={t("button", { name: LOCALE_NAMES[locale] })}
        title={t("label")}
        aria-busy={pending || undefined}
        className={`flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-[10px] border border-border bg-surface px-2.5 text-accent shadow-surface-sm transition-colors hover:border-accent ${FOCUS}`}
      >
        <GlobeIcon />
        <span className="font-hand text-[15px] font-bold leading-none">{LOCALE_SHORT[locale]}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={listId}
            aria-label={t("label")}
            initial={reduce ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: reduce ? 0.01 : 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 top-[calc(100%+0.5rem)] z-[60] w-48 rounded-[12px] border border-border bg-surface p-1.5 shadow-surface-xl"
          >
            {LOCALES.map((l) => {
              const active = l === locale;
              return (
                <li key={l}>
                  <button
                    type="button"
                    lang={l}
                    aria-current={active ? "true" : undefined}
                    onClick={() => {
                      setOpen(false);
                      if (!active) switchTo(l);
                    }}
                    className={`flex min-h-11 w-full items-center gap-3 rounded-[8px] px-3 text-left text-[15px] font-semibold transition-colors hover:bg-accent-light ${FOCUS} ${
                      active ? "text-foreground" : "text-foreground-secondary"
                    }`}
                  >
                    <span className="w-6 shrink-0 font-hand text-sm font-bold text-pen">{LOCALE_SHORT[l]}</span>
                    <span className={active ? "hl" : undefined}>{LOCALE_NAMES[l]}</span>
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

function LanguageList({ className }: { className: string }) {
  const t = useTranslations("language");
  const locale = useLocale();
  const { switchTo } = useSwitchLocale();
  return (
    <div role="group" aria-label={t("label")} className={`flex flex-wrap items-center gap-x-1 gap-y-1 ${className}`}>
      <span className="mr-1 text-foreground-muted">
        <GlobeIcon size={16} />
      </span>
      {LOCALES.map((l) => {
        const active = l === locale;
        return (
          <button
            key={l}
            type="button"
            lang={l}
            aria-pressed={active}
            onClick={() => !active && switchTo(l)}
            className={`inline-flex min-h-11 items-center rounded-[8px] px-2 text-sm font-semibold transition-colors ${FOCUS} ${
              active ? "text-foreground" : "text-foreground-secondary hover:text-accent"
            }`}
          >
            <span className={active ? "hl" : undefined}>{LOCALE_NAMES[l]}</span>
          </button>
        );
      })}
    </div>
  );
}
