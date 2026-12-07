"use client";

import type { CSSProperties } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FOCUS } from "@/components/wall/ui";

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
            {status === "won" ? winTile.toLocaleString() : "Over"}
          </span>
          {status === "won" ? (
            <>
              <h2 className="font-hand text-[1.9rem] font-bold leading-none">
                You reached <span className="hl">{winTile.toLocaleString()}</span>!
              </h2>
              <p className="text-sm text-[#5b5230]">
                Score: <span className="font-mono font-bold tabular-nums text-[#2b2614]">{score.toLocaleString()}</span>
              </p>
              <div className="mt-1 flex gap-3">
                <button onClick={onContinue} className={`btn-ink h-11 px-5 text-[14px] ${FOCUS}`}>
                  Keep Going
                </button>
                <button onClick={onRestart} className={`btn-pencil h-11 px-5 text-[14px] ${FOCUS}`}>
                  New Game
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className="font-hand text-[1.9rem] font-bold leading-none">Game Over</h2>
              <p className="text-sm text-[#5b5230]">
                Final score: <span className="font-mono font-bold tabular-nums text-[#2b2614]">{score.toLocaleString()}</span>
              </p>
              <button onClick={onRestart} className={`btn-ink mt-1 h-11 px-6 text-[14px] ${FOCUS}`}>
                Try Again
              </button>
            </>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
