"use client";

/**
 * Global account helpers mounted once in the root layout:
 * - asks for the PIN again when the server signed this device out of a protected account;
 * - an account created before PINs existed cannot save anything until it has one, so it is
 *   asked for a PIN at once (set one or sign out);
 * - opens the change-PIN dialog on request (profile page, rewards page).
 */

import { useEffect, useState } from "react";
import { useAuth } from "./AuthProvider";
import { LoginModal } from "./LoginModal";
import { PinDialog } from "./PinDialog";

export function AccountGuards() {
  const { user, reauthUsername, clearReauth } = useAuth();
  const [showPin, setShowPin] = useState(false);

  // External "open PIN dialog" requests (profile page, rewards page).
  useEffect(() => {
    const open = () => setShowPin(true);
    window.addEventListener("openPinDialog", open);
    return () => window.removeEventListener("openPinDialog", open);
  }, []);

  const pinRequired = Boolean(user && user.hasPin === false);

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
      {user && (showPin || pinRequired) && (
        <PinDialog required={pinRequired} onClose={() => setShowPin(false)} />
      )}
    </>
  );
}
