"use client";

import { useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { PortalDialog } from "@/components/shared/PortalDialog";
import { useAuth } from "./AuthProvider";

export interface LoginModalProps {
  onSuccess?: () => void;
  onClose?: () => void;
  allowClose?: boolean;
  title?: string;
  subtitle?: string;
}

const MIN_HANDLE_LENGTH = 2;
const MAX_HANDLE_LENGTH = 20;

function normalizeHandle(raw: string): string {
  return raw.normalize("NFC").trim().replace(/\s+/g, " ");
}

function OrbitalMonogramPreview({ handle }: { handle: string }) {
  const clean = normalizeHandle(handle);
  const initial = Array.from(clean)[0]?.toUpperCase() ?? "";
  // Deterministic subtle orbital angle shift as the handle is typed
  const angleDeg = -35 + (clean.length % 12) * 14;
  const rad = (angleDeg * Math.PI) / 180;
  const satX = 32 + Math.cos(rad) * 26;
  const satY = 32 + Math.sin(rad) * 26;

  return (
    <div className="mx-auto mb-4 flex flex-col items-center gap-2">
      <div className="relative flex h-16 w-16 items-center justify-center">
        <svg
          width="64"
          height="64"
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className="absolute inset-0"
        >
          <circle
            cx="32"
            cy="32"
            r="26"
            stroke="rgba(226,232,240,0.45)"
            strokeWidth="1.2"
          />
          <circle
            cx="32"
            cy="32"
            r="19"
            stroke="rgba(80,112,184,0.45)"
            strokeWidth="1"
            strokeDasharray="2 4"
          />
          <circle cx={satX} cy={satY} r="4" fill="#05070d" />
          <circle cx={satX} cy={satY} r="2.6" fill="#93c5fd" />
        </svg>
        {initial ? (
          <span className="relative z-10 font-[family-name:var(--font-display)] text-xl font-light text-foreground">
            {initial}
          </span>
        ) : (
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            className="relative z-10 text-accent"
            aria-hidden="true"
          >
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        )}
      </div>
      <div className="inline-flex min-h-6 max-w-full items-center gap-1.5 rounded-full border border-border bg-background/80 px-3 py-0.5">
        <span
          className={`h-1.5 w-1.5 rounded-full ${clean.length >= MIN_HANDLE_LENGTH ? "bg-accent" : "bg-foreground-muted"}`}
          aria-hidden="true"
        />
        <span className="max-w-[13rem] truncate font-mono text-xs tabular-nums text-foreground-secondary">
          {clean || "New player"}
        </span>
      </div>
    </div>
  );
}

export function LoginModal({
  onSuccess,
  onClose,
  allowClose,
  title = "Enter your name",
  subtitle = "Choose a username to save your scores and appear on the leaderboard",
}: LoginModalProps) {
  const { login } = useAuth();
  const reduceMotion = useReducedMotion();
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const subtitleId = useId();
  const inputId = useId();
  const errorId = useId();
  const hintId = useId();

  const normalized = normalizeHandle(username);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!normalized) {
      setError("Please enter a username.");
      inputRef.current?.focus();
      return;
    }
    if (
      normalized.length < MIN_HANDLE_LENGTH ||
      normalized.length > MAX_HANDLE_LENGTH
    ) {
      setError(
        `Username must be ${MIN_HANDLE_LENGTH}–${MAX_HANDLE_LENGTH} characters.`,
      );
      inputRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    const result = await login(normalized);
    setIsSubmitting(false);

    if (result.error) {
      setError(result.error);
      inputRef.current?.focus();
    } else {
      onSuccess?.();
    }
  };

  return (
    <PortalDialog
      open
      onClose={onClose}
      allowClose={allowClose}
      labelledBy={titleId}
      describedBy={subtitleId}
      initialFocusRef={inputRef}
      maxWidthClassName="max-w-sm"
      closeLabel="Close sign in dialog"
    >
      <div className="h-0.5 w-full bg-cta" aria-hidden="true" />
      <div className="p-6 pt-8 sm:p-8">
        <OrbitalMonogramPreview handle={username} />

        <h2
          id={titleId}
          className="text-center text-xl font-bold tracking-tight text-foreground"
        >
          {title}
        </h2>
        <p
          id={subtitleId}
          className="mt-1.5 mb-6 text-center text-sm text-foreground-secondary"
        >
          {subtitle}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor={inputId}
                className="text-xs font-semibold uppercase tracking-wider text-foreground-secondary"
              >
                Username
              </label>
              <span className="font-mono text-xs tabular-nums text-foreground-muted">
                {normalized.length}/{MAX_HANDLE_LENGTH}
              </span>
            </div>
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (error) setError("");
              }}
              placeholder="Your username..."
              data-autofocus
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              minLength={MIN_HANDLE_LENGTH}
              maxLength={MAX_HANDLE_LENGTH}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${errorId} ${hintId}` : hintId}
              className="min-h-11 w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-foreground-muted transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                animate={reduceMotion ? { opacity: 1 } : { opacity: 1, height: "auto" }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                transition={{ duration: reduceMotion ? 0.01 : 0.16 }}
                className="overflow-hidden"
              >
                <div
                  id={errorId}
                  role="alert"
                  className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-400"
                >
                  {error}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-cta px-4 py-2.5 text-sm font-bold text-cta-foreground shadow-surface-sm transition-colors hover:bg-cta-hover active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60"
          >
            {isSubmitting ? (
              <span className="flex items-center justify-center gap-2">
                <span
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
                  aria-hidden="true"
                />
                Saving...
              </span>
            ) : (
              "Let's Play →"
            )}
          </button>
        </form>

        <p
          id={hintId}
          className="mt-4 text-center text-xs leading-relaxed text-foreground-muted"
        >
          2–20 characters, case-sensitive (e.g. &quot;long&quot; and &quot;Long&quot; are separate accounts). No password needed.
        </p>
      </div>
    </PortalDialog>
  );
}
