"use client";

import type { CSSProperties } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FOCUS } from "@/components/wall/ui";
import { useTranslations } from "next-intl";

interface GameOverlayProps {
  status: "playing" | "won" | "lost";
  score: number;
  winTile?: number;
  onRestart: () => void;
  onContinue: () => void;
}

export function GameOverlay({
  status,
  score,
  winTile = 2048,
  onRestart,
  onContinue,
}: GameOverlayProps) {
  const t = useTranslations("play.2048");
  const tc = useTranslations("play.common");
  if (status === "playing") return null;

  return (
    <AnimatePresence>
      <motion.div
        key={status}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.4 }}
        className="absolute inset-0 z-20 flex items-center justify-center rounded-xl"
      >
        {/* Backdrop: a highlighter wash for a win, a dim for a loss */}
        <div
          className={`absolute inset-0 rounded-xl backdrop-blur-[1px] ${
            status === "won" ? "bg-[rgb(255_219_51/0.38)]" : "bg-[rgb(30_26_20/0.38)]"
          }`}
        />

        {/* The result, on a sticky note slapped onto the board */}
        <motion.div
          initial={{ scale: 0.8, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 25, delay: 0.1 }}
          className="sticky-note taped relative z-10 flex flex-col items-center gap-3 px-8 pb-6 pt-8 text-center [--note-rot:-1.5deg]"
          style={{ "--note-color": status === "won" ? "var(--sticky-green)" : "var(--sticky-pink)" } as CSSProperties}
          role="status"
        >
          <span
            aria-hidden="true"
            className="stamp stamp-in absolute -right-3 -top-4 h-14 w-14 bg-paper/85 text-[14px] tabular-nums [--stamp-delay:0.25s] [--stamp-rot:12deg]"
          >
            {status === "won" ? winTile.toLocaleString() : tc("overStamp")}
          </span>
          {status === "won" ? (
            <>
              <h2 className="font-hand text-[1.9rem] font-bold leading-none">
                {t.rich("reached", { tile: winTile.toLocaleString(), b: (c) => <span className="hl">{c}</span> })}
              </h2>
              <p className="text-sm text-[#5b5230]">
                {tc.rich("scoreLine", { score: score.toLocaleString(), b: (c) => <span className="font-mono font-bold tabular-nums text-[#2b2614]">{c}</span> })}
              </p>
              <div className="mt-1 flex gap-3">
                <button onClick={onContinue} className={`btn-ink h-11 px-5 text-[14px] ${FOCUS}`}>
                  {t("keepGoing")}
                </button>
                <button onClick={onRestart} className={`btn-pencil h-11 px-5 text-[14px] ${FOCUS}`}>
                  {tc("newGame")}
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className="font-hand text-[1.9rem] font-bold leading-none">{tc("gameOver")}</h2>
              <p className="text-sm text-[#5b5230]">
                {tc.rich("finalScore", { score: score.toLocaleString(), b: (c) => <span className="font-mono font-bold tabular-nums text-[#2b2614]">{c}</span> })}
              </p>
              <button onClick={onRestart} className={`btn-ink mt-1 h-11 px-6 text-[14px] ${FOCUS}`}>
                {tc("tryAgain")}
              </button>
            </>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
