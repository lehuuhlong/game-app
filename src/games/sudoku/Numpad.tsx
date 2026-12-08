import { useTranslations } from "next-intl";
import { FOCUS } from "@/components/wall/ui";

/** A key drawn on the paper: ink outline, a light ink wash under the pointer. */
const KEY = `border-[1.5px] bg-paper transition-[background-color,border-color,translate] duration-150 motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 ${FOCUS}`;

interface NumpadProps {
  onInput: (value: number) => void;
  onErase: () => void;
  onToggleNote: () => void;
  noteMode: boolean;
  remainingCounts: number[]; // how many of each digit remain to be placed (index 0 unused)
}

const PencilIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
    <path d="m15 5 4 4"/>
  </svg>
);

const EraseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 5H9l-7 7 7 7h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2Z"/>
    <line x1="18" y1="9" x2="12" y2="15"/>
    <line x1="12" y1="9" x2="18" y2="15"/>
  </svg>
);

export function Numpad({ onInput, onErase, onToggleNote, noteMode, remainingCounts }: NumpadProps) {
  const t = useTranslations("play.sudoku.pad");
  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  return (
    <div className="w-full max-w-[460px] mx-auto mt-4 space-y-3">
      {/* Action buttons */}
      <div className="flex items-center gap-2 justify-center">
        {/* Erase */}
        <button
          onClick={onErase}
          className={`flex flex-col items-center gap-1 rounded-[6px] px-5 py-2 border-accent/35 text-accent hover:border-accent hover:bg-accent-light ${KEY}`}
          aria-label={t("erase")}
        >
          <EraseIcon />
          <span className="font-hand text-[12px] font-bold leading-none">{t("erase")}</span>
        </button>

        {/* Notes toggle */}
        <button
          onClick={onToggleNote}
          className={`flex flex-col items-center gap-1 rounded-[6px] px-5 py-2 text-accent ${KEY} ${
            // Notes on: highlighted, like every "on / now" state in the notebook.
            noteMode ? "border-accent !bg-highlighter" : "border-accent/35 hover:border-accent hover:bg-accent-light"
          }`}
          aria-label={t("toggleNotes")}
          aria-pressed={noteMode}
        >
          <PencilIcon />
          <span className="font-hand text-[12px] font-bold leading-none">{noteMode ? t("notesOn") : t("notesOff")}</span>
        </button>
      </div>

      {/* Number buttons */}
      <div className="grid grid-cols-9 gap-1 sm:gap-1.5">
        {numbers.map((num) => {
          const remaining = remainingCounts[num] ?? 9;
          const isCompleted = remaining <= 0;
          return (
            <button
              key={num}
              onClick={() => onInput(num)}
              disabled={isCompleted}
              className={`relative flex flex-col items-center justify-center rounded-[6px] px-0 py-2 ${
                isCompleted
                  ? `cursor-not-allowed border-[1.5px] border-dashed border-border-hover text-foreground-muted opacity-40 ${FOCUS}`
                  : `${KEY} border-accent/30 text-accent hover:border-accent hover:bg-accent-light`
              }`}
            >
              <span className="font-mono text-base font-bold leading-none tabular-nums sm:text-lg">{num}</span>
              {/* How many are still to place, in red pen; a finished digit shows none. */}
              <span className="mt-1 h-2.5 font-mono text-[10px] font-bold leading-none tabular-nums text-pen/80">{isCompleted ? "" : remaining}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
