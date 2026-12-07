"use client";

import { motion } from "framer-motion";

interface ScoreBoardProps {
  score: number;
  bestScore: number;
  moveCount: number;
}

export function ScoreBoard({ score, bestScore, moveCount }: ScoreBoardProps) {
  return (
    <div className="flex items-center gap-3">
      <ScoreBox label="Score" value={score} />
      <ScoreBox label="Best" value={bestScore} accent />
      <ScoreBox label="Moves" value={moveCount} />
    </div>
  );
}

function ScoreBox({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: number;
  accent?: boolean;
}) {
  return (
    <div className="flex flex-col items-center rounded-[6px] border border-border bg-surface px-4 py-1.5 min-w-[80px] shadow-surface-sm">
      <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">
        {label}
      </span>
      <motion.span
        key={value}
        initial={{ scale: 1.3, opacity: 0.7 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        className={`font-mono text-lg sm:text-xl font-bold tabular-nums ${accent ? "text-accent" : "text-foreground"}`}
      >
        {value.toLocaleString()}
      </motion.span>
    </div>
  );
}
