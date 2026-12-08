"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";

interface ScoreBoardProps {
  score: number;
  bestScore: number;
  moveCount: number;
}

export function ScoreBoard({ score, bestScore, moveCount }: ScoreBoardProps) {
  const tc = useTranslations("play.common");
  return (
    <div className="flex items-center gap-3">
      <ScoreBox label={tc("score")} value={score} />
      <ScoreBox label={tc("best")} value={bestScore} accent />
      <ScoreBox label={tc("moves")} value={moveCount} />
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
    <div className="flex flex-col items-center rounded-[6px] border-[1.5px] border-pen/55 bg-paper/60 px-4 py-1.5 min-w-[80px]">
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
