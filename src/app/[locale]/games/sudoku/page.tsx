import { GameSudoku } from "@/games/sudoku";
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("sudoku");

export default function SudokuPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      <GameSudoku />
    </div>
  );
}
