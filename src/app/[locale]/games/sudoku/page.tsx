import { GameSudoku } from "@/games/sudoku";
import { gameMetadata } from "@/i18n/metadata";

export const generateMetadata = gameMetadata("sudoku");

export default function SudokuPage() {
  return (
    <div className="w-full animate-in fade-in duration-500">
      <GameSudoku />
    </div>
  );
}
