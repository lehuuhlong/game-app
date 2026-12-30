"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";

export interface AuthUser {
  id: string;
  username: string;
  /** False for accounts created before PINs existed (they are offered one). */
  hasPin?: boolean;
  avatarUrl: string | null;
  bestScore2048: number;
  highest2048Tile: number;
  caroWins: number;
  caroTotal: number;
  msBestBeginner?: number;
  msBestIntermediate?: number;
  msBestExpert?: number;
  wordleWins?: number;
  wordleTotal?: number;
  wordleGuesses1?: number;
  wordleGuesses2?: number;
  wordleGuesses3?: number;
  wordleGuesses4?: number;
  wordleGuesses5?: number;
  wordleGuesses6?: number;
  bestScoreTrex: number;
  bestScoreFlappy?: number;
  wordchainWins: number;
  wordchainTotal: number;
  sudokuBestEasy?: number;
  sudokuBestMedium?: number;
  sudokuBestHard?: number;
  chessWins?: number;
  chessTotal?: number;
  aimTrainerBestScore?: number;
  aimTrainerBestAccuracy?: number;
  battleshipWins?: number;
  battleshipTotal?: number;
  monopolyWins?: number;
  monopolyTotal?: number;
  billiardsWins?: number;
  billiardsTotal?: number;
  pikachuBestScore?: number;
  pikachuHighestLevel?: number;
  pikachuSavedGame?: {
    nextLevelIdx: number;
    currentLevel: number;
    score: number;
    hintsLeft: number;
    accumulatedDuration: number;
    savedAt: number;
  } | null;
  bestScoreLine98?: number;
  bestScoreNeonSnake?: number;
  bestScoreBlockDrop?: number;
  bestScoreTetTreats?: number;
  bestScoreGoatTrails?: number;
  bestScoreEggPop?: number;
  bestScoreNonogram?: number;
  bestScoreBrickBreaker?: number;
  bestScoreSpaceInvaders?: number;
  bestScoreTypeComet?: number;
  typecometWins?: number; // Keystroke Comet duel
  typecometTotal?: number;
  bestScoreTankBattle?: number;
  bestScoreMazeMuncher?: number;
  bestScoreLatticeBurst?: number;
  nonogramBestEasy?: number;
  nonogramBestMedium?: number;
  nonogramBestHard?: number;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  /** Sign in or register. Without a PIN the server may answer with the next step. */
  login: (username: string, pin?: string) => Promise<LoginResult>;
  logout: () => void;
  /** Set (or change, with the current PIN) the account's 4-digit PIN. */
  setPin: (newPin: string, currentPin?: string) => Promise<{ error?: string }>;
  /** Set when the server asked for the PIN again (expired cookie, PIN changed elsewhere). */
  reauthUsername: string | null;
  clearReauth: () => void;
  changeUsername: (newUsername: string) => Promise<{ error?: string }>;
  updateAvatar: (avatarUrl: string) => Promise<{ error?: string }>;
  refreshUser: (updates: Partial<AuthUser>) => void;
}

export interface LoginResult {
  error?: string;
  /** "pin": the account has a PIN; "create": new account, choose a PIN. */
  step?: "pin" | "create";
}

const AuthContext = createContext<AuthContextValue | null>(null);
const STORAGE_KEY = "game-portal-user";
/** Window focus re-checks the sign-in at most this often (every focus would flood the API). */
const FOCUS_SYNC_MS = 60_000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [reauthUsername, setReauthUsername] = useState<string | null>(null);

  useEffect(() => {
    let initialUser: AuthUser | null = null;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        initialUser = JSON.parse(stored);
        setUser(initialUser);
      }
    } catch { /* ignore */ }
    finally { setIsLoading(false); }

    let lastSync = 0;
    let inFlight = false;
    const syncWithServer = (targetUser?: AuthUser | null) => {
      const u = targetUser || (function() {
        try {
          const s = localStorage.getItem(STORAGE_KEY);
          return s ? JSON.parse(s) : null;
        } catch { return null; }
      })();
      if (!u || (!u.id && !u.username) || inFlight) return;
      inFlight = true;

      const param = u.id ? `id=${encodeURIComponent(u.id)}` : `username=${encodeURIComponent(u.username)}`;
      fetch(`/api/auth/login?${param}`)
        .then(async (r) => {
          if (r.status === 401) {
            const body = await r.json().catch(() => null);
            // No valid sign-in on this device for the account: sign out locally. A PIN account
            // is asked for its PIN again; an old account without one can no longer be opened here.
            setUser(null);
            try {
              localStorage.removeItem(STORAGE_KEY);
            } catch {}
            if (body?.requiresPin) {
              setReauthUsername(typeof body.username === "string" ? body.username : u.username);
            }
            return null;
          }
          return r.ok ? r.json() : null;
        })
        .then((data) => {
          if (data && data.user) {
            // Only a successful sync counts toward the focus throttle; a failed one retries.
            lastSync = Date.now();
            // The response also (re)set the sign-in cookie: anything that failed without it
            // (rewards loaded before the first sync) can retry now.
            window.dispatchEvent(new CustomEvent("authSynced"));
            setUser((current) => {
              if (!current || current.id === data.user.id || current.username === data.user.username) {
                try {
                  localStorage.setItem(STORAGE_KEY, JSON.stringify(data.user));
                } catch {}
                return data.user;
              }
              return current;
            });
          }
        })
        .catch(() => {})
        .finally(() => {
          inFlight = false;
        });
    };

    if (initialUser) {
      syncWithServer(initialUser);
    }

    const handleFocus = () => {
      if (Date.now() - lastSync < FOCUS_SYNC_MS) return;
      syncWithServer();
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        if (e.newValue) {
          try {
            setUser(JSON.parse(e.newValue));
          } catch {}
        } else {
          setUser(null);
        }
      }
    };

    const handleProfileUpdated = () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) setUser(JSON.parse(stored));
      } catch {}
      syncWithServer();
    };

    window.addEventListener("focus", handleFocus);
    window.addEventListener("storage", handleStorage);
    window.addEventListener("userProfileUpdated", handleProfileUpdated);
    return () => {
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("userProfileUpdated", handleProfileUpdated);
    };
  }, []);

  const persistUser = useCallback((u: AuthUser) => {
    setUser(u);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
    } catch {
      // Ignore storage quota or private browsing write failures
    }
  }, []);

  const login = useCallback(async (username: string, pin?: string): Promise<LoginResult> => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pin ? { username, pin } : { username }),
      });
      const data = await res.json();
      if (!res.ok) return { error: data.error || "Login failed" };
      if (data.step === "pin" || data.step === "create") return { step: data.step };
      persistUser(data.user);
      setReauthUsername(null);
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("authChanged"));
      return {};
    } catch {
      return { error: "Network error. Please try again." };
    }
  }, [persistUser]);

  const changeUsername = useCallback(async (newUsername: string): Promise<{ error?: string }> => {
    if (!user) return { error: "Not logged in" };
    try {
      const res = await fetch("/api/auth/login", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: user.id, newUsername }),
      });
      const data = await res.json();
      if (!res.ok) return { error: data.error || "Failed to change username" };
      persistUser(data.user);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("userProfileUpdated"));
      }
      return {};
    } catch {
      return { error: "Network error. Please try again." };
    }
  }, [user, persistUser]);

  const updateAvatar = useCallback(async (avatarUrl: string): Promise<{ error?: string }> => {
    if (!user) return { error: "Not logged in" };
    try {
      const res = await fetch(`/api/users/${user.id}/avatar`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl }),
      });
      const data = await res.json();
      if (!res.ok) return { error: data.error || "Failed to update avatar" };
      persistUser({ ...user, avatarUrl: data.avatarUrl });
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("userProfileUpdated"));
      }
      return {};
    } catch {
      return { error: "Network error. Please try again." };
    }
  }, [user, persistUser]);

  const refreshUser = useCallback((updates: Partial<AuthUser>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...updates };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("userProfileUpdated"));
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
    fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("authChanged"));
  }, []);

  const setPin = useCallback(async (newPin: string, currentPin?: string): Promise<{ error?: string }> => {
    if (!user) return { error: "Not logged in" };
    try {
      const res = await fetch("/api/auth/pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, newPin, currentPin }),
      });
      const data = await res.json();
      if (!res.ok) return { error: data.error || "Could not save the PIN" };
      persistUser({ ...user, hasPin: true });
      return {};
    } catch {
      return { error: "Network error. Please try again." };
    }
  }, [user, persistUser]);

  const clearReauth = useCallback(() => setReauthUsername(null), []);

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, logout, setPin, reauthUsername, clearReauth, changeUsername, updateAvatar, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
