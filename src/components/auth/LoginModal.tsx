"use client";

import { useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { PortalDialog } from "@/components/shared/PortalDialog";
import { useAuth } from "./AuthProvider";
import { PinField } from "./PinField";
import { PenArrow } from "@/components/notebook/doodles";

export interface LoginModalProps {
  onSuccess?: () => void;
  onClose?: () => void;
  allowClose?: boolean;
  title?: string;
  subtitle?: string;
  /** Start at the PIN step for this account (re-sign-in after the cookie expired). */
  initialUsername?: string;
}

type Step = "name" | "pin" | "create" | "confirm";

const MIN_HANDLE_LENGTH = 2;
const MAX_HANDLE_LENGTH = 20;

function normalizeHandle(raw: string): string {
  return raw.normalize("NFC").trim().replace(/\s+/g, " ");
}

/** A "Hello, I'm …" name tag that fills in as the player types their name. */
function NameTagPreview({ handle }: { handle: string }) {
  const clean = normalizeHandle(handle);
  return (
    <div className="mx-auto mb-5 flex justify-center">
      <div className="sticky-note relative w-56 max-w-full px-4 pb-3 pt-2.5 text-center [--note-color:var(--sticky-blue)] [--note-rot:-2deg]">
        <span className="block font-hand text-[13px] font-bold uppercase tracking-[0.14em] text-pen">
          Hello, I&apos;m
        </span>
        <span
          className={`mt-0.5 block truncate font-hand text-[24px] font-bold leading-tight ${
            clean ? "text-accent" : "text-[#5b5230]/60"
          }`}
        >
          {clean || "New player"}
        </span>
        <span
          className={`absolute right-2.5 top-2.5 h-2 w-2 rounded-full ${
            clean.length >= MIN_HANDLE_LENGTH ? "bg-accent" : "bg-[#5b5230]/30"
          }`}
          aria-hidden="true"
        />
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
  initialUsername,
}: LoginModalProps) {
  const { login } = useAuth();
  const reduceMotion = useReducedMotion();
  const [username, setUsername] = useState(initialUsername ?? "");
  const [step, setStep] = useState<Step>(initialUsername ? "pin" : "name");
  const [pin, setPin] = useState("");
  const [firstPin, setFirstPin] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const pinRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const subtitleId = useId();
  const inputId = useId();
  const errorId = useId();
  const hintId = useId();

  const normalized = normalizeHandle(username);

  const goTo = (next: Step) => {
    setStep(next);
    setPin("");
    setError("");
    setTimeout(() => (next === "name" ? inputRef : pinRef).current?.focus(), 30);
  };

  const submitName = async () => {
    if (!normalized) {
      setError("Please enter a username.");
      inputRef.current?.focus();
      return;
    }
    if (normalized.length < MIN_HANDLE_LENGTH || normalized.length > MAX_HANDLE_LENGTH) {
      setError(`Username must be ${MIN_HANDLE_LENGTH}–${MAX_HANDLE_LENGTH} characters.`);
      inputRef.current?.focus();
      return;
    }
    setIsSubmitting(true);
    const result = await login(normalized);
    setIsSubmitting(false);
    if (result.error) {
      setError(result.error);
      inputRef.current?.focus();
    } else if (result.step) {
      goTo(result.step);
    } else {
      onSuccess?.();
    }
  };

  const submitPin = async (value: string) => {
    if (value.length !== 4) {
      setError("Enter all 4 digits.");
      pinRef.current?.focus();
      return;
    }
    if (step === "create") {
      setFirstPin(value);
      goTo("confirm");
      return;
    }
    if (step === "confirm" && value !== firstPin) {
      setFirstPin("");
      setStep("create");
      setPin("");
      setError("The PINs did not match. Choose your PIN again.");
      pinRef.current?.focus();
      return;
    }
    setIsSubmitting(true);
    const result = await login(normalized, value);
    setIsSubmitting(false);
    if (result.error) {
      setError(result.error);
      setPin("");
      pinRef.current?.focus();
    } else {
      onSuccess?.();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (step === "name") await submitName();
    else await submitPin(pin);
  };

  const heading =
    step === "pin" ? "Enter your PIN" : step === "create" ? "Protect your account" : step === "confirm" ? "Confirm your PIN" : title;
  const sub =
    step === "pin"
      ? `Welcome back, ${normalized}. Type your 4-digit PIN.`
      : step === "create"
      ? `New player "${normalized}": choose a 4-digit PIN so nobody else can use your name.`
      : step === "confirm"
      ? "Type the same 4 digits again."
      : subtitle;
  const cta =
    step === "name" ? "Continue" : step === "create" ? "Next" : step === "confirm" ? "Create account" : "Sign in";

  return (
    <PortalDialog
      open
      onClose={onClose}
      allowClose={allowClose}
      labelledBy={titleId}
      describedBy={subtitleId}
      initialFocusRef={step === "name" ? inputRef : pinRef}
      maxWidthClassName="max-w-sm"
      closeLabel="Close sign in dialog"
    >
      <div className="p-6 pt-8 sm:p-8">
        <NameTagPreview handle={username} />

        <h2
          id={titleId}
          className="text-center font-hand text-[1.75rem] font-bold leading-tight text-accent"
        >
          {heading}
        </h2>
        <p
          id={subtitleId}
          className="mt-1.5 mb-6 text-center text-sm text-foreground-secondary"
        >
          {sub}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {step === "name" ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor={inputId}
                className="font-hand text-[13px] font-bold uppercase tracking-[0.12em] text-pen"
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
              className="min-h-11 w-full rounded-[10px] border border-border bg-surface px-3.5 py-2.5 text-[15px] text-foreground shadow-surface-sm placeholder:text-foreground-muted transition-colors hover:border-border-hover focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />
          </div>
          ) : (
            <div className="space-y-3">
              <PinField
                key={step}
                ref={pinRef}
                label={step === "confirm" ? "Repeat PIN" : step === "create" ? "New PIN" : "PIN"}
                value={pin}
                onChange={(v) => {
                  setPin(v);
                  if (error) setError("");
                }}
                onComplete={(v) => void submitPin(v)}
                error={Boolean(error)}
                describedBy={error ? errorId : hintId}
                autoFocus
              />
              <button
                type="button"
                onClick={() => goTo("name")}
                className="font-hand text-[15px] font-bold text-foreground-secondary underline decoration-dashed underline-offset-4 hover:text-accent"
              >
                Use a different name
              </button>
            </div>
          )}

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
                  className="rounded-[4px] border border-pen/40 bg-pen-light px-4 py-2.5 font-hand text-[15px] font-bold text-pen"
                >
                  {error}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-ink h-11 w-full px-4 text-[14px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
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
              <>
                {cta}
                <PenArrow className="h-3 w-6" draw={false} />
              </>
            )}
          </button>
        </form>

        <p
          id={hintId}
          className="mt-4 text-center text-xs leading-relaxed text-foreground-muted"
        >
          {step === "name"
            ? "2–20 characters, case-sensitive (e.g. \"long\" and \"Long\" are separate accounts). New players pick a 4-digit PIN."
            : "Five wrong PINs lock the account for 15 minutes."}
        </p>
      </div>
    </PortalDialog>
  );
}
