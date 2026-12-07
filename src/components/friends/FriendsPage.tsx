"use client";

import { useState } from "react";
import { useAuth, LoginModal } from "@/components/auth";
import { FriendsPanel } from "./FriendsPanel";

/** /friends: the full friends list (the navbar popover is the compact one). */
export function FriendsPage() {
  const { user, isLoading } = useAuth();
  const [login, setLogin] = useState(false);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:py-14">
      <h1 className="text-3xl font-extrabold text-foreground sm:text-4xl">Friends</h1>
      <p className="mt-2 text-sm text-foreground-secondary">
        See who is online and what they play, invite friends into your room, or watch their matches.
      </p>

      <div className="mt-8 rounded-2xl border border-border bg-surface p-5 sm:p-6">
        {user ? (
          <FriendsPanel />
        ) : isLoading ? (
          <p className="text-sm text-foreground-muted">Loading…</p>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-foreground-secondary">Sign in to add friends.</p>
            <button
              type="button"
              onClick={() => setLogin(true)}
              className="inline-flex h-10 items-center rounded-lg bg-cta px-4 text-sm font-semibold text-cta-foreground transition-colors hover:bg-cta-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              Sign in
            </button>
          </div>
        )}
      </div>
      {login && <LoginModal onClose={() => setLogin(false)} onSuccess={() => setLogin(false)} />}
    </div>
  );
}
