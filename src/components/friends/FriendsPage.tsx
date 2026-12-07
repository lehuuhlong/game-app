"use client";

import { useState } from "react";
import { useAuth, LoginModal } from "@/components/auth";
import { Squiggle } from "@/components/notebook/doodles";
import { BTN_PRIMARY, HEADING, LABEL } from "@/components/wall/ui";
import { FriendsPanel } from "./FriendsPanel";

/** /friends: the full friends list (the navbar popover is the compact one). */
export function FriendsPage() {
  const { user, isLoading } = useAuth();
  const [login, setLogin] = useState(false);

  return (
    <div className="relative overflow-x-clip">
      <div className="mx-auto w-full max-w-2xl px-4 pb-20 pt-8 sm:pt-12">
        <p className={`${LABEL} text-pen`}>Classmates</p>
        <h1 className={`${HEADING} relative mt-1 inline-block text-[clamp(2.4rem,5vw,3.4rem)] leading-none`}>
          Friends
          <Squiggle className="absolute -bottom-3 left-0 h-3 w-full text-highlighter" draw={false} />
        </h1>
        <p className="mt-7 max-w-xl text-pretty text-[15px] leading-relaxed text-foreground-secondary">
          See who is online and what they play, invite friends into your room, or watch their matches.
        </p>

        {user ? (
          <div className="sheet taped relative mt-9 rounded-[4px] p-5 [--tape-rot:-2deg] [--tape-w:96px] sm:p-7">
            <FriendsPanel />
          </div>
        ) : isLoading ? (
          <p className="mt-9 font-hand text-[17px] text-foreground-muted motion-safe:animate-pulse">Loading…</p>
        ) : (
          <div className="sticky-note taped relative mt-10 max-w-md px-6 pb-6 pt-7 [--note-rot:-1.5deg] [--tape-w:72px]">
            <p className="font-hand text-[20px] font-bold leading-snug">Sign in to add friends.</p>
            <p className="mt-1 font-hand text-[16px] leading-snug opacity-80">
              Then you can see when they are online and invite them into your rooms.
            </p>
            <button type="button" onClick={() => setLogin(true)} className={`${BTN_PRIMARY} mt-5`}>
              Sign in
            </button>
          </div>
        )}
        {login && <LoginModal onClose={() => setLogin(false)} onSuccess={() => setLogin(false)} />}
      </div>
    </div>
  );
}
