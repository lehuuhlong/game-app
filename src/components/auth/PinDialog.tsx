"use client";

import { useId, useRef, useState } from "react";
import { PortalDialog } from "@/components/shared/PortalDialog";
import { useAuth } from "./AuthProvider";
import { PinField } from "./PinField";
import { PenArrow } from "@/components/notebook/doodles";
import { useTranslations } from "next-intl";
import { useErrorText } from "@/i18n/errorText";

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
  const t = useTranslations("auth.pin");
  const errorText = useErrorText();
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
      setError(t("errorDigits"));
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
      setError(t("errorMismatch"));
      next("new");
      return;
    }
    setBusy(true);
    const res = await setPin(v, hasPin ? current : undefined);
    setBusy(false);
    if (res.error) {
      setError(errorText(res.error));
      next(hasPin ? "current" : "new");
      return;
    }
    setDone(true);
    onDone?.();
  };

  const title = done ? t("savedTitle") : hasPin ? t("changeTitle") : t("protectTitle");
  const desc = done
    ? t("savedDesc")
    : stage === "current"
    ? t("currentDesc")
    : stage === "new"
    ? hasPin
      ? t("newDesc")
      : required
      ? t("requiredDesc")
      : t("protectDesc")
    : t("confirmDesc");

  return (
    <PortalDialog open onClose={onClose} allowClose={!required || done} labelledBy={titleId} describedBy={descId} initialFocusRef={pinRef} maxWidthClassName="max-w-sm" closeLabel={t("close")}>
      <div className="p-6 pt-8 sm:p-8">
        <h2 id={titleId} className="text-center font-hand text-[1.75rem] font-bold leading-tight text-accent">
          {title}
        </h2>
        <p id={descId} className="mt-1.5 mb-6 text-center text-sm text-foreground-secondary">
          {desc}
        </p>
        {done ? (
          <button type="button" onClick={onClose} className="btn-ink h-11 w-full px-4 text-[14px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
            {t("done")}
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
              label={stage === "current" ? t("currentPin") : stage === "new" ? t("newPin") : t("repeatPin")}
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
              <p id={errorId} role="alert" className="rounded-[4px] border border-pen/40 bg-pen-light px-4 py-2.5 font-hand text-[15px] font-bold text-pen">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="btn-ink h-11 w-full px-4 text-[14px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {busy ? (
                t("saving")
              ) : stage === "confirm" ? (
                t("save")
              ) : (
                <>
                  {t("next")}
                  <PenArrow className="h-3 w-6" draw={false} />
                </>
              )}
            </button>
            {required && (
              <button
                type="button"
                onClick={logout}
                className="btn-pencil h-11 w-full px-4 text-[14px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {t("signOut")}
              </button>
            )}
          </form>
        )}
      </div>
    </PortalDialog>
  );
}
