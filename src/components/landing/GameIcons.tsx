import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
}

/**
 * Premium authored SVG icons for all games in the portal.
 * Adheres to consistent 2px stroke weight, clean geometric curves, and dark-mode neon accents.
 */
export function ChessIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M8 20l8 0" />
      <path d="M9 20l1 -3l4 0l1 3" />
      <path d="M10 17l-1 -5l1 -3l4 -2l3 3l-1 2l-1 5" />
      <path d="M12 9l2 0" />
      <circle cx="14" cy="7" r="1" fill="currentColor" />
    </svg>
  );
}

export function MonopolyIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18" />
      <path d="M9 21V9" />
      <path d="M15 9v12" />
      <circle cx="6" cy="6" r="1" fill="currentColor" />
      <circle cx="18" cy="6" r="1" fill="currentColor" />
      <circle cx="12" cy="15" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function CaroIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M3 9h18" />
      <path d="M3 15h18" />
      <path d="M9 3v18" />
      <path d="M15 3v18" />
      {/* X in top-left */}
      <path d="M5 5l2 2m0-2l-2 2" stroke="currentColor" strokeWidth="1.75" />
      {/* O in center */}
      <circle cx="12" cy="12" r="1.5" stroke="currentColor" strokeWidth="1.75" />
      {/* X in bottom-right */}
      <path d="M17 17l2 2m0-2l-2 2" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}

export function BattleshipIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M2 19l2.5-3h15L22 19H2z" />
      <path d="M6 16V9l6-3v10" />
      <path d="M12 11h4l2 5" />
      <circle cx="9" cy="8" r="1" fill="currentColor" />
      <line x1="12" y1="3" x2="12" y2="6" />
    </svg>
  );
}

export function Puzzle2048Icon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="3" width="8" height="8" rx="2" />
      <rect x="13" y="3" width="8" height="8" rx="2" />
      <rect x="3" y="13" width="8" height="8" rx="2" />
      <rect x="13" y="13" width="8" height="8" rx="2" />
      <path d="M7 6l0 2" strokeWidth="2.5" />
      <path d="M16 6h2v2h-2v2h2" strokeWidth="1.5" />
    </svg>
  );
}

export function WordleIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="4" width="5" height="5" rx="1" />
      <rect x="9.5" y="4" width="5" height="5" rx="1" />
      <rect x="16" y="4" width="5" height="5" rx="1" />
      <rect x="3" y="10.5" width="5" height="5" rx="1" />
      <rect x="9.5" y="10.5" width="5" height="5" rx="1" fill="currentColor" fillOpacity="0.25" />
      <rect x="16" y="10.5" width="5" height="5" rx="1" />
      <rect x="3" y="17" width="5" height="5" rx="1" />
      <rect x="9.5" y="17" width="5" height="5" rx="1" />
      <rect x="16" y="17" width="5" height="5" rx="1" />
    </svg>
  );
}

export function AimTrainerIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
      <line x1="12" y1="2" x2="12" y2="5" />
      <line x1="12" y1="19" x2="12" y2="22" />
      <line x1="2" y1="12" x2="5" y2="12" />
      <line x1="19" y1="12" x2="22" y2="12" />
    </svg>
  );
}

export function MinesweeperIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="6" />
      <line x1="12" y1="2" x2="12" y2="6" />
      <line x1="12" y1="18" x2="12" y2="22" />
      <line x1="2" y1="12" x2="6" y2="12" />
      <line x1="18" y1="12" x2="22" y2="12" />
      <line x1="4.93" y1="4.93" x2="7.76" y2="7.76" />
      <line x1="16.24" y1="16.24" x2="19.07" y2="19.07" />
      <line x1="4.93" y1="19.07" x2="7.76" y2="16.24" />
      <line x1="16.24" y1="7.76" x2="19.07" y2="4.93" />
      <circle cx="10" cy="10" r="1.25" fill="currentColor" />
    </svg>
  );
}

export function SudokuIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="9" y1="3" x2="9" y2="21" strokeWidth="2.5" />
      <line x1="15" y1="3" x2="15" y2="21" strokeWidth="2.5" />
      <line x1="3" y1="9" x2="21" y2="9" strokeWidth="2.5" />
      <line x1="3" y1="15" x2="21" y2="15" strokeWidth="2.5" />
      <circle cx="6" cy="6" r="0.75" fill="currentColor" />
      <circle cx="12" cy="12" r="0.75" fill="currentColor" />
      <circle cx="18" cy="18" r="0.75" fill="currentColor" />
    </svg>
  );
}

export function TRexIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M14 4h6v5h-4v2h4v2h-3v3h-2v4h-2v-4h-2v3H9v-3H7v-2h2v-2H5v-2h2V9h2V7h5V4z" />
      <rect x="17" y="5" width="1.5" height="1.5" fill="currentColor" />
      <path d="M3 21h18" strokeDasharray="3 3" />
    </svg>
  );
}

export function FlappyBirdIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M4 13c0-4 3-7 7-7 3.6 0 6.3 2.2 7 5.3L22 13l-4 2c-1.1 2.4-3.5 4-6.5 4C7.4 19 4 16.6 4 13z" />
      <path d="M5 14c-1.5 0-2.5-.7-3-2 1.4-.5 2.8-.4 4 .3" />
      <path d="M8 14c1.8 0 3.4 1 4.2 2.5" />
      <circle cx="14.5" cy="10.5" r="1" fill="currentColor" />
    </svg>
  );
}

export function BilliardsIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Cue ball */}
      <circle cx="8" cy="14" r="4" />
      {/* 8-ball */}
      <circle cx="16" cy="10" r="4" />
      <circle cx="16" cy="10" r="1.5" fill="currentColor" />
      {/* Cue stick */}
      <line x1="2" y1="22" x2="6" y2="18" strokeWidth="1.5" />
    </svg>
  );
}

export function WordChainIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

export function PikachuIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

export function Line98Icon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Grid hint */}
      <rect x="2" y="2" width="20" height="20" rx="3" />
      {/* Row of 5 balls — the core mechanic */}
      <circle cx="6" cy="12" r="2.2" fill="currentColor" />
      <circle cx="10" cy="12" r="2.2" fill="currentColor" />
      <circle cx="14" cy="12" r="2.2" fill="currentColor" />
      <circle cx="18" cy="12" r="2.2" fill="currentColor" />
      {/* Single ball above — next move */}
      <circle cx="10" cy="7" r="1.8" />
      {/* Connecting line for matched row */}
      <line x1="4" y1="12" x2="20" y2="12" strokeDasharray="1.5 1" opacity="0.5" />
    </svg>
  );
}

export function NeonSnakeIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M19 7a3 3 0 0 0-3-3H8a4 4 0 0 0-4 4v1a4 4 0 0 0 4 4h8a4 4 0 0 1 4 4v1a4 4 0 0 1-4 4H7" />
      <circle cx="19" cy="7" r="1.5" fill="currentColor" />
      <circle cx="5" cy="19" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function BlockDropIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="9" y="3" width="6" height="6" rx="1" />
      <rect x="3" y="9" width="6" height="6" rx="1" />
      <rect x="9" y="9" width="6" height="6" rx="1" />
      <rect x="15" y="9" width="6" height="6" rx="1" />
      <rect x="3" y="15" width="6" height="6" rx="1" />
      <rect x="9" y="15" width="6" height="6" rx="1" />
      <rect x="15" y="15" width="6" height="6" rx="1" />
    </svg>
  );
}

export function DinoEggPopIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="6.5" r="4" />
      <circle cx="6" cy="16" r="3.5" />
      <circle cx="18" cy="16" r="3.5" />
      <path d="M12 17v4" />
      <path d="M10 21h4" />
      <circle cx="11" cy="5.5" r="0.8" fill="currentColor" />
      <circle cx="5" cy="15" r="0.8" fill="currentColor" />
      <circle cx="17" cy="15" r="0.8" fill="currentColor" />
    </svg>
  );
}

export function NonogramIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18" />
      <path d="M3 15h18" />
      <path d="M9 3v18" />
      <path d="M15 3v18" />
      <rect x="10" y="4" width="4" height="4" fill="currentColor" stroke="none" />
      <rect x="4" y="10" width="4" height="4" fill="currentColor" stroke="none" />
      <rect x="16" y="10" width="4" height="4" fill="currentColor" stroke="none" />
      <path d="M10.5 16.5l3 3M13.5 16.5l-3 3" strokeWidth="1.5" />
    </svg>
  );
}

export function BrickBreakerIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Bricks */}
      <rect x="3" y="3" width="5" height="3" rx="0.5" />
      <rect x="9.5" y="3" width="5" height="3" rx="0.5" />
      <rect x="16" y="3" width="5" height="3" rx="0.5" />
      <rect x="6" y="7.5" width="5" height="3" rx="0.5" />
      <rect x="12.5" y="7.5" width="5" height="3" rx="0.5" />
      {/* Ball */}
      <circle cx="12" cy="14" r="1.5" fill="currentColor" stroke="none" />
      {/* Paddle */}
      <rect x="6" y="19" width="12" height="2.5" rx="1.25" fill="currentColor" />
    </svg>
  );
}

export function SpaceInvadersIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Space Invader Antennae */}
      <path d="M7 3l2 3M17 3l-2 3" />
      {/* Invader Hull */}
      <rect x="5" y="6" width="14" height="10" rx="2" fill="currentColor" fillOpacity="0.2" />
      {/* Eyes */}
      <circle cx="9" cy="10" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="15" cy="10" r="1.5" fill="currentColor" stroke="none" />
      {/* Tentacles */}
      <path d="M7 16v3M10 16v2M14 16v2M17 16v3" />
    </svg>
  );
}

export function TypeCometIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Comet head */}
      <circle cx="15.5" cy="8.5" r="4.5" fill="currentColor" fillOpacity="0.2" />
      {/* Tail streaks */}
      <path d="M12.3 11.7L4 20" />
      <path d="M11 8.5L6.5 13" />
      <path d="M15.5 13L11 17.5" />
      {/* Typing caret */}
      <path d="M15 21h6" />
    </svg>
  );
}

export function TankBattleIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Hover hull */}
      <rect x="3" y="10" width="14" height="10" rx="2" fill="currentColor" fillOpacity="0.2" />
      {/* Turret */}
      <circle cx="10" cy="15" r="2.5" />
      {/* Barrel aimed up-right */}
      <path d="M12 13l7.5-7.5" />
      {/* Hover skirt */}
      <path d="M4 22h12" />
    </svg>
  );
}

export function MazeMuncherIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Maze corners */}
      <path d="M3 9V3h7M14 3h7v6M3 15v6h7M21 15v6h-7" />
      {/* Hex muncher drone */}
      <polygon points="8.5 8.5 11.5 10.25 11.5 13.75 8.5 15.5 5.5 13.75 5.5 10.25" fill="currentColor" fillOpacity="0.2" />
      {/* Pellets ahead */}
      <circle cx="15" cy="12" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="18.5" cy="12" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function LatticeBurstIcon({ className = '', size = 20 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Lattice frame */}
      <rect x="3" y="3" width="18" height="18" rx="2.5" />
      {/* Filled row about to burst */}
      <rect x="6" y="13" width="12" height="4" rx="1" fill="currentColor" fillOpacity="0.2" />
      {/* Hook piece dropping in */}
      <g fill="currentColor" stroke="none">
        <rect x="6" y="6" width="3.5" height="3.5" rx="0.8" />
        <rect x="10.25" y="6" width="3.5" height="3.5" rx="0.8" />
        <rect x="10.25" y="10.25" width="3.5" height="1.5" rx="0.6" fillOpacity="0.5" />
      </g>
    </svg>
  );
}

/** * Returns the matching SVG icon for any game ID
 */
export function getGameSvgIcon(id: string, className = '', size = 20) {
  switch (id) {
    case 'spaceinvaders':
      return <SpaceInvadersIcon className={className} size={size} />;
    case 'tankbattle':
      return <TankBattleIcon className={className} size={size} />;
    case 'mazemuncher':
      return <MazeMuncherIcon className={className} size={size} />;
    case 'latticeburst':
      return <LatticeBurstIcon className={className} size={size} />;
    case 'typecomet':
      return <TypeCometIcon className={className} size={size} />;
    case 'brickbreaker':
      return <BrickBreakerIcon className={className} size={size} />;
    case 'pikachu':
      return <PikachuIcon className={className} size={size} />;
    case 'chess':
      return <ChessIcon className={className} size={size} />;
    case 'monopoly':
      return <MonopolyIcon className={className} size={size} />;
    case 'caro':
      return <CaroIcon className={className} size={size} />;
    case 'battleship':
      return <BattleshipIcon className={className} size={size} />;
    case '2048':
      return <Puzzle2048Icon className={className} size={size} />;
    case 'wordle':
      return <WordleIcon className={className} size={size} />;
    case 'tettreats':
      return (
        <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M2 11h20q-2 9-10 9T2 11ZM8 21h8" />
          <circle cx="6" cy="8" r="3" /><circle cx="12" cy="6" r="3" /><circle cx="18" cy="8" r="3" />
        </svg>
      );
    case 'goattrails':
      return (
        <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
          <path d="M7 7Q4 5 6 2l4 4m7 1q3-2 1-5l-4 4M6 8Q3 6 1 9l4 3m13-4q3-2 5 1l-4 3M5 11Q5 6 12 6t7 5l-2 6q-5 6-10 0ZM9 12v1m6-1v1m-4 3h2m-3 4 2 2 2-2" />
        </svg>
      );
    case 'aimtrainer':
      return <AimTrainerIcon className={className} size={size} />;
    case 'minesweeper':
      return <MinesweeperIcon className={className} size={size} />;
    case 'sudoku':
      return <SudokuIcon className={className} size={size} />;
    case 'trex':
      return <TRexIcon className={className} size={size} />;
    case 'flappybird':
      return <FlappyBirdIcon className={className} size={size} />;
    case 'wordchain':
      return <WordChainIcon className={className} size={size} />;
    case 'billiards':
      return <BilliardsIcon className={className} size={size} />;
    case 'line98':
      return <Line98Icon className={className} size={size} />;
    case 'neonsnake':
      return <NeonSnakeIcon className={className} size={size} />;
    case 'blockdrop':
      return <BlockDropIcon className={className} size={size} />;
    case 'eggpop':
      return <DinoEggPopIcon className={className} size={size} />;
    case 'nonogram':
      return <NonogramIcon className={className} size={size} />;
    default:
      return <Puzzle2048Icon className={className} size={size} />;
  }
}


