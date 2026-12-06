"use client";

/**
 * Global account helpers mounted once in the root layout:
 * - asks for the PIN again when the server signed this device out of a protected account;
 * - nudges legacy accounts (created before PINs) to add one, at most every 3 days.
 */

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { LoginModal } from "./LoginModal";
import { PinDialog } from "./PinDialog";
import { LockIcon } from "@/components/progress/icons";

const NUDGE_KEY = "gp-pin-nudge-dismissed";
const NUDGE_SNOOZE_MS = 3 * 24 * 60 * 60 * 1000;
const NUDGE_EVENT = "gp-pin-nudge";

function subscribeNudge(cb: () => void) {
  window.addEventListener(NUDGE_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(NUDGE_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

function readSnoozed() {
  try {
    return Date.now() - Number(localStorage.getItem(NUDGE_KEY) || 0) < NUDGE_SNOOZE_MS;
  } catch {
    return false;
  }
}

function snoozeNudge() {
  try {
    localStorage.setItem(NUDGE_KEY, String(Date.now()));
  } catch {}
  window.dispatchEvent(new Event(NUDGE_EVENT));
}

export function AccountGuards() {
  const { user, reauthUsername, clearReauth } = useAuth();
  const pathname = usePathname() ?? "/";
  const [showPin, setShowPin] = useState(false);
  // Server render: treat as snoozed so the banner never flashes before hydration.
  const snoozed = useSyncExternalStore(subscribeNudge, readSnoozed, () => true);

  // External "open PIN dialog" requests (profile page, rewards page).
  useEffect(() => {
    const open = () => setShowPin(true);
    window.addEventListener("openPinDialog", open);
    return () => window.removeEventListener("openPinDialog", open);
  }, []);

  const inArena = /^\/games\/.+/.test(pathname);
  // /rewards shows its own PIN note and button, so the floating nudge would only cover content there.
  const onRewards = pathname === "/rewards";
  const nudge = user && user.hasPin === false && !snoozed && !inArena && !onRewards && !showPin;

  return (
    <>
      {reauthUsername && !user && (
        <LoginModal
          initialUsername={reauthUsername}
          allowClose
          onClose={clearReauth}
          onSuccess={clearReauth}
        />
      )}
      {nudge && (
        <div className="fixed inset-x-3 bottom-3 z-[80] sm:inset-x-auto sm:left-4 sm:bottom-4 sm:w-[24rem]">
          <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface/95 p-4 shadow-surface-lg backdrop-blur webkit:backdrop-blur-none">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-accent">
              <LockIcon />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">Add a PIN to your account</p>
              <p className="mt-0.5 text-xs leading-relaxed text-foreground-secondary">
                Right now anyone who types &ldquo;{user.username}&rdquo; can play as you and spend your coins. A 4-digit PIN keeps it yours.
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowPin(true)}
                  className="inline-flex min-h-9 items-center rounded-lg bg-cta px-3.5 text-xs font-bold text-cta-foreground hover:bg-cta-hover"
                >
                  Set PIN
                </button>
                <button
                  type="button"
                  onClick={snoozeNudge}
                  className="inline-flex min-h-9 items-center rounded-lg border border-border px-3.5 text-xs font-semibold text-foreground-secondary hover:text-foreground"
                >
                  Later
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {showPin && user && <PinDialog onClose={() => setShowPin(false)} />}
    </>
  );
}
