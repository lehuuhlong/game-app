"use client";

import { useId, useRef, useState } from "react";
import { PortalDialog } from "@/components/shared/PortalDialog";
import { useAuth } from "./AuthProvider";
import { PinField } from "./PinField";

type Stage = "current" | "new" | "confirm";

/**
 * Set a PIN (legacy accounts) or change it (asks for the current one first). `required`: an
 * account without a PIN cannot save anything, so the dialog cannot be dismissed; the player
 * sets a PIN or signs out.
 */
export function PinDialog({
  onClose,
  onDone,
  required = false,
}: {
  onClose: () => void;
  onDone?: () => void;
  required?: boolean;
}) {
  const { user, setPin, logout } = useAuth();
  const hasPin = Boolean(user?.hasPin);
  const [stage, setStage] = useState<Stage>(hasPin ? "current" : "new");
  const [value, setValue] = useState("");
  const [current, setCurrent] = useState("");
  const [first, setFirst] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const pinRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const descId = useId();
  const errorId = useId();

  const next = (s: Stage) => {
    setStage(s);
    setValue("");
    setTimeout(() => pinRef.current?.focus(), 30);
  };

  const submit = async (v: string) => {
    if (v.length !== 4) {
      setError("Enter all 4 digits.");
      return;
    }
    setError("");
    if (stage === "current") {
      setCurrent(v);
      next("new");
      return;
    }
    if (stage === "new") {
      setFirst(v);
      next("confirm");
      return;
    }
    if (v !== first) {
      setError("The PINs did not match. Try again.");
      next("new");
      return;
    }
    setBusy(true);
    const res = await setPin(v, hasPin ? current : undefined);
    setBusy(false);
    if (res.error) {
      setError(res.error);
      next(hasPin ? "current" : "new");
      return;
    }
    setDone(true);
    onDone?.();
  };

  const title = done ? "PIN saved" : hasPin ? "Change your PIN" : "Protect your account";
  const desc = done
    ? "From now on, signing in as this player needs your PIN. Other devices were signed out."
    : stage === "current"
    ? "Type your current PIN."
    : stage === "new"
    ? hasPin
      ? "Choose a new 4-digit PIN."
      : required
      ? "Your account has no PIN yet, so nothing can be saved to it. Choose a 4-digit PIN to keep playing as yourself."
      : "Anyone who types your username can play as you. Add a 4-digit PIN so only you can."
    : "Type the same 4 digits again.";

  return (
    <PortalDialog open onClose={onClose} allowClose={!required || done} labelledBy={titleId} describedBy={descId} initialFocusRef={pinRef} maxWidthClassName="max-w-sm" closeLabel="Close PIN dialog">
      <div className="h-0.5 w-full bg-cta" aria-hidden="true" />
      <div className="p-6 pt-8 sm:p-8">
        <h2 id={titleId} className="text-center text-xl font-bold tracking-tight text-foreground">
          {title}
        </h2>
        <p id={descId} className="mt-1.5 mb-6 text-center text-sm text-foreground-secondary">
          {desc}
        </p>
        {done ? (
          <button type="button" onClick={onClose} className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-cta px-4 text-sm font-bold text-cta-foreground hover:bg-cta-hover">
            Done
          </button>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit(value);
            }}
            className="space-y-4"
            noValidate
          >
            <PinField
              key={stage}
              ref={pinRef}
              label={stage === "current" ? "Current PIN" : stage === "new" ? "New PIN" : "Repeat PIN"}
              value={value}
              onChange={(v) => {
                setValue(v);
                if (error) setError("");
              }}
              onComplete={(v) => void submit(v)}
              error={Boolean(error)}
              describedBy={error ? errorId : undefined}
              autoFocus
            />
            {error && (
              <p id={errorId} role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-400">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-cta px-4 text-sm font-bold text-cta-foreground hover:bg-cta-hover disabled:opacity-60"
            >
              {busy ? "Saving..." : stage === "confirm" ? "Save PIN" : "Next →"}
            </button>
            {required && (
              <button
                type="button"
                onClick={logout}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-border px-4 text-sm font-semibold text-foreground-secondary hover:text-foreground"
              >
                Sign out
              </button>
            )}
          </form>
        )}
      </div>
    </PortalDialog>
  );
}
