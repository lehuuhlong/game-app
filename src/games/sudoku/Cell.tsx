import { SelectedCell, NotesBoard } from "./useSudoku";
import { EMPTY_CELL } from "./utils";

interface CellProps {
  value: number;
  row: number;
  col: number;
  isInitial: boolean;
  isSelected: boolean;
  isConflict: boolean;
  isHighlighted: boolean; // same row/col/box as selected
  isSameValue: boolean;   // same number as selected (if not 0)
  notes: Set<number>;
  onClick: (row: number, col: number) => void;
}

export function Cell({
  value,
  row,
  col,
  isInitial,
  isSelected,
  isConflict,
  isHighlighted,
  isSameValue,
  notes,
  onClick,
}: CellProps) {
  const displayValue = value === EMPTY_CELL ? "" : value;

  // Ink lines: bold between the 3×3 boxes, light between cells (clearly darker than the page ruling).
  let borderClasses = "";
  if (col === 2 || col === 5) borderClasses += "border-r-2 border-r-accent ";
  else if (col < 8) borderClasses += "border-r border-r-accent/30 ";

  if (row === 2 || row === 5) borderClasses += "border-b-2 border-b-accent ";
  else if (row < 8) borderClasses += "border-b border-b-accent/30 ";

  // Givens in pencil-black, the player's digits in ink; the selected cell is highlighted,
  // its row, column and box get an ink wash, a mistake is marked in red pen.
  const entered = !isInitial && value !== EMPTY_CELL;
  let bgClass = "hover:bg-accent-light";
  let textClass = entered ? "text-accent font-semibold" : "text-foreground font-semibold";

  if (isConflict) {
    bgClass = "bg-pen-light";
    textClass = "text-pen font-bold";
  } else if (isSelected) {
    bgClass = "bg-highlighter";
    textClass = entered ? "text-accent font-bold" : "text-foreground font-bold";
  } else if (isSameValue && value !== EMPTY_CELL) {
    bgClass = "bg-accent/15";
  } else if (isHighlighted) {
    bgClass = "bg-accent-light";
  }

  const hasNotes = notes && notes.size > 0;

  return (
    <button
      onClick={() => onClick(row, col)}
      className={`
        relative aspect-square flex items-center justify-center text-lg sm:text-xl transition-all duration-100
        ${borderClasses}
        ${bgClass} ${textClass}
        focus:outline-none
      `}
    >
      {hasNotes && value === EMPTY_CELL ? (
        <div className="grid grid-cols-3 w-full h-full p-0.5">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <span
              key={n}
              className={`flex items-center justify-center text-[8px] sm:text-[9px] leading-none font-medium ${
                notes.has(n)
                  ? "text-accent/75"
                  : "text-transparent"
              }`}
            >
              {n}
            </span>
          ))}
        </div>
      ) : (
        displayValue
      )}
    </button>
  );
}
