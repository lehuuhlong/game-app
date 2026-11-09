export interface Point {
  r: number;
  c: number;
}

export interface PathResult {
  valid: boolean;
  path: Point[]; // Sequence of turning points and endpoints from start to end
}

export interface TileItem {
  id: string; // Unique instance id
  type: number; // 0 to N-1 identifier for matching
  name: string;
  emoji: string;
  glowColor: string;
  badgeBg: string;
}

export interface Cell {
  r: number;
  c: number;
  tile: TileItem | null; // null represents empty/cleared cell
  isSelected: boolean;
  isHinted: boolean;
  isRemoving: boolean;
}

export type GravityType =
  | 'none'
  | 'down'
  | 'up'
  | 'left'
  | 'right'
  | 'center-vertical'
  | 'center-horizontal';

export interface LevelConfig {
  level: number;
  name: string;
  description: string;
  rows: number;
  cols: number;
  uniqueTilesCount: number;
  timeLimit: number; // in seconds
  gravity: GravityType;
}

export interface ActivePathAnimation {
  id: string;
  path: Point[];
  color: string;
}

export interface PikachuSaveData {
  nextLevelIdx: number;        // 0-based level index to resume (e.g. 2 for Level 3)
  currentLevel: number;        // 1-based level number cleared (e.g. 2)
  score: number;               // Cumulative score achieved
  hintsLeft: number;           // Remaining hints
  accumulatedDuration: number; // Cumulative seconds actively played
  savedAt: number;             // Timestamp in milliseconds
  userId?: string | null;      // Associated user ID if logged in
}
