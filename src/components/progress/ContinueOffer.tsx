"use client";

/**
 * Coin continue: when a signed-in player loses a run in a supported single-player game,
 * offer to keep going for coins, once per run. The price grows with the stage reached
 * (src/config/progression/continues.ts); the server charges it against the run's session
 * token and refuses a second continue for the same run.
 *
 * Integration (per game):
 *   const cont = useContinue("flappybird", Boolean(user));
 *   useEffect(() => { if (isGameOver) cont.offer({ stage, score, getToken, onRevive }); else cont.reset(); }, [isGameOver]);
 *   const runEnded = isGameOver && cont.settled;   // save scores / matches only on runEnded
 *   <ContinueOffer controller={cont} />
 */

import { Link } from "@/i18n/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CONTINUE_RULES, continueCost, normalizeStage } from "@/config/progression/continues";
import { useProgress } from "./ProgressProvider";
import { CoinIcon } from "./icons";
import { useDailyMode } from "@/components/daily/DailyContext";
import { useFormatter, useTranslations } from "next-intl";
import { useErrorText } from "@/i18n/errorText";

const OFFER_SECONDS = 10;
/** Keys held or mashed when the run ended (Space to jump, Enter to restart) never pay. */
const KEY_GRACE_MS = 700;
/** Longest taps and clicks are held back while a continue price is checked (stalled network). */
const POINTER_HOLD_MAX_MS = 4_000;

interface Quote {
  cost: number | null;
  used: number;
  max: number;
  stage: number;
  stageLabel: string;
  coins: number;
}

interface OfferArgs {
  stage?: number;
  score?: number;
  getToken: () => Promise<string | null> | string | null;
  onRevive: () => void;
}

type Phase = "idle" | "checking" | "offering" | "paying" | "settled";

/** Marks the extra history entry that keeps Back on the page while an offer is open. */
const GUARD_KEY = "gpContinueGuard";
let guardMounted = false;

export function useContinue(game: string, enabledByGame: boolean) {
  // No coin continues in the Daily Challenge: everyone gets the same single run.
  const daily = useDailyMode();
  const enabled = enabledByGame && !daily;
  const [phase, setPhase] = useState<Phase>("idle");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const args = useRef<(OfferArgs & { token: string }) | null>(null);
  /** Token of the run that already used its continue: its next game over ends the run at once. */
  const usedTokenRef = useRef<string | null>(null);
  const phaseRef = useRef<Phase>("idle");
  // Bumped by reset(): a quote still in flight for an older game over must not touch the new run.
  const genRef = useRef(0);
  const progressCtx = useProgress();
  const setCoins = progressCtx.setCoins;
  const progressRef = useRef(progressCtx.progress);
  useEffect(() => {
    progressRef.current = progressCtx.progress;
  }, [progressCtx.progress]);

  const set = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  const settle = useCallback(() => {
    args.current = null;
    set("settled");
  }, []);

  const offer = useCallback(
    async (a: OfferArgs) => {
      if (phaseRef.current !== "idle") return;
      const rule = CONTINUE_RULES[game];
      const p = progressRef.current;
      // Decide locally first: a player who can't afford even the cheapest continue for this
      // stage ends the run at once (no dialog, no network wait before the score is saved).
      const cheapest = rule ? continueCost(game, normalizeStage(rule, a.stage, a.score), 0) : null;
      if (!enabled || !rule || !p || cheapest === null || p.coins < cheapest) {
        set("settled");
        return;
      }
      set("checking");
      setError(null);
      const gen = genRef.current;
      try {
        const token = await a.getToken();
        if (gen !== genRef.current) return;
        if (!token || token === usedTokenRef.current) return settle();
        const res = await fetch("/api/progress/continue", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ game, sessionToken: token, stage: a.stage, score: a.score, quote: true }),
        });
        const data = await res.json().catch(() => null);
        const q: Quote | undefined = data?.quote;
        if (gen !== genRef.current) return;
        if (!res.ok || !q || q.cost === null || q.coins < q.cost || (phaseRef.current as Phase) !== "checking") return settle();
        args.current = { ...a, token };
        setQuote(q);
        set("offering");
      } catch {
        if (gen === genRef.current) settle();
      }
    },
    [enabled, game, settle],
  );

  const accept = useCallback(async () => {
    const a = args.current;
    if (!a || phaseRef.current !== "offering") return;
    set("paying");
    setError(null);
    try {
      const res = await fetch("/api/progress/continue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game, sessionToken: a.token, stage: a.stage, score: a.score }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Could not continue");
        set("offering");
        return;
      }
      if (typeof data?.coins === "number") setCoins(data.coins);
      usedTokenRef.current = a.token;
      args.current = null;
      set("idle");
      a.onRevive();
    } catch {
      setError("Network error. Please try again.");
      set("offering");
    }
  }, [game, setCoins]);

  // Only an open offer can be ended: a payment in flight finishes first, and a late timer
  // tick (exit animation) must not settle a run that has already moved on.
  const decline = useCallback(() => {
    if (phaseRef.current !== "offering") return;
    settle();
  }, [settle]);

  const reset = useCallback(() => {
    if (phaseRef.current === "paying") return;
    genRef.current += 1;
    args.current = null;
    setQuote(null);
    setError(null);
    set("idle");
  }, []);

  return {
    phase,
    quote,
    error,
    /** True once the run is really over (offer declined, unavailable or timed out). */
    settled: phase === "settled",
    offer,
    accept,
    decline,
    reset,
  };
}

export type ContinueController = ReturnType<typeof useContinue>;

/** Stage words in CONTINUE_RULES (`stageLabel`), each a `continueOffer.stage` select case. */
const STAGE_KINDS = ["Tier", "Level", "Stage", "Wave", "Sector", "Difficulty"];

export function ContinueOffer({ controller }: { controller: ContinueController }) {
  const { phase, quote, error, accept, decline } = controller;
  const t = useTranslations("continueOffer");
  const format = useFormatter();
  const errorText = useErrorText();
  const open = phase === "offering" || phase === "paying";
  const checking = phase === "checking";
  const reduce = useReducedMotion();
  const titleId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const payRef = useRef<HTMLButtonElement>(null);
  const canAfford = quote ? quote.cost !== null && quote.coins >= quote.cost : false;

  // Leaving while the offer is open would drop the run unsaved (games save once it settles).
  // Back ends the run on the page instead (one extra history entry absorbs it), and closing or
  // reloading the tab asks first.
  useEffect(() => {
    if (!open) return;
    guardMounted = true;
    if (!window.history.state?.[GUARD_KEY]) window.history.pushState({ [GUARD_KEY]: true }, "");
    let popped = false;
    const onPop = () => {
      popped = true;
      decline();
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      guardMounted = false;
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("beforeunload", onBeforeUnload);
      if (popped) return;
      // Offer closed normally: drop the guard entry. Deferred so a remount (Strict Mode) that
      // reuses the entry keeps it.
      setTimeout(() => {
        if (!guardMounted && window.history.state?.[GUARD_KEY]) window.history.back();
      }, 0);
    };
  }, [open, decline]);

  // While the price is checked, swallow keys, taps and clicks so a mashed restart key or the
  // next flap/jump tap can't start a new run before this one is saved (the game would drop
  // the finished run: no score, no match, no quest progress).
  useEffect(() => {
    if (!checking) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab") return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const onPointer = (e: Event) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const pointerEvents = ["pointerdown", "mousedown", "touchstart", "click"] as const;
    const releasePointer = () => {
      for (const type of pointerEvents) window.removeEventListener(type, onPointer, { capture: true });
    };
    window.addEventListener("keydown", onKey, true);
    for (const type of pointerEvents) window.addEventListener(type, onPointer, { capture: true, passive: false });
    // A stalled price check must not leave the page unclickable.
    const release = setTimeout(releasePointer, POINTER_HOLD_MAX_MS);
    return () => {
      clearTimeout(release);
      window.removeEventListener("keydown", onKey, true);
      releasePointer();
    };
  }, [checking]);

  // Keys go to the offer, not to the game underneath. After a short grace period a fresh press
  // (never a held key) of Enter/Space activates the focused control (End run, the coins link);
  // Enter pays only when focus is on the pay button or the card itself, so jump/restart keys
  // pressed as the run ended can't spend coins by accident.
  useEffect(() => {
    if (!open) return;
    cardRef.current?.focus();
    const openedAt = Date.now();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.key === "Escape") {
        decline();
        return;
      }
      const activates = e.key === "Enter" || e.key === " ";
      if (!activates || e.repeat || Date.now() - openedAt <= KEY_GRACE_MS) return;
      // The key is swallowed above, so activate a focused control in the card by hand.
      const active = document.activeElement;
      const control = active instanceof HTMLElement && cardRef.current?.contains(active) ? active.closest("button, a") : null;
      if (control instanceof HTMLElement && control !== payRef.current) control.click();
      else if ((control === payRef.current || e.key === "Enter") && canAfford) void accept();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, canAfford, accept, decline]);

  return (
    <AnimatePresence>
      {open && quote && (
        <motion.div
          key="continue"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0.01 : 0.15 }}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[rgb(30_26_20/0.5)] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            ref={cardRef}
            tabIndex={-1}
            className="sticky-note taped relative w-full max-w-xs px-6 pb-6 pt-7 text-center outline-none [--note-rot:-1deg]"
          >
            <CountdownRing onDone={decline} reduce={Boolean(reduce)} />
            <h2 id={titleId} className="font-hand text-[1.75rem] font-bold leading-tight">
              {t("title")}
            </h2>
            <p className="mt-1 text-sm text-[#5b5230]">
              {t.rich("stage", {
                kind: STAGE_KINDS.includes(quote.stageLabel) ? quote.stageLabel : "Stage",
                stage: quote.stage,
                n: (c) => <span className="font-mono tabular-nums">{c}</span>,
              })}
            </p>
            <p className="mt-3 inline-flex items-center gap-1.5 font-mono text-xs tabular-nums text-[#5b5230]">
              <CoinIcon size={12} /> {t("youHave", { coins: format.number(quote.coins) })}
            </p>
            {error && (
              <p role="alert" className="mt-3 rounded-[4px] border border-pen/40 bg-paper/70 px-3 py-2 font-hand text-[14px] font-bold text-pen">
                {errorText(error)}
              </p>
            )}
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                ref={payRef}
                onClick={() => void accept()}
                disabled={!canAfford || phase === "paying"}
                className="btn-ink h-11 gap-2 px-4 text-[14px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {phase === "paying" ? (
                  t("continuing")
                ) : (
                  <>
                    {t.rich("pay", {
                      cost: quote.cost ?? 0,
                      coin: () => <CoinIcon size={14} />,
                      n: (c) => <span className="font-mono tabular-nums">{c}</span>,
                    })}
                  </>
                )}
              </button>
              {!canAfford && (
                <Link href="/rewards" className="font-hand text-[14px] font-bold text-accent underline decoration-dashed underline-offset-4 hover:decoration-solid">
                  {t("notEnough")}
                </Link>
              )}
              <button
                type="button"
                onClick={decline}
                className="btn-pencil h-11 px-4 text-[14px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {t("end")}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Ring countdown; mounted with the dialog so every offer starts from a full ring. The
 *  offer ends on its own so a run is never left hanging. */
function CountdownRing({ onDone, reduce }: { onDone: () => void; reduce: boolean }) {
  const [left, setLeft] = useState(OFFER_SECONDS);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const started = Date.now();
    const t = setInterval(() => {
      const remaining = OFFER_SECONDS - Math.floor((Date.now() - started) / 1000);
      setLeft(Math.max(0, remaining));
      // Keeps firing at 0: ending is ignored while a payment is in flight, then goes through.
      if (remaining <= 0) doneRef.current();
    }, 250);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="relative mx-auto mb-4 h-16 w-16" aria-hidden="true">
      <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
        <circle cx="32" cy="32" r="28" fill="none" stroke="rgb(43 38 20 / 0.15)" strokeWidth="4" />
        <circle
          cx="32"
          cy="32"
          r="28"
          fill="none"
          stroke="var(--pen)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={2 * Math.PI * 28}
          strokeDashoffset={2 * Math.PI * 28 * (1 - left / OFFER_SECONDS)}
          style={{ transition: reduce ? undefined : "stroke-dashoffset 250ms linear" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-hand text-2xl font-bold tabular-nums text-pen">{left}</span>
    </div>
  );
}
