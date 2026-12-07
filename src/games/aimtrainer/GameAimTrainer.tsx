'use client';

import { useAimTrainer } from './useAimTrainer';
import { motion, AnimatePresence } from 'framer-motion';

export function GameAimTrainer() {
  const {
    gameState,
    score,
    misses,
    timeLeft,
    target,
    startGame,
    handleTargetClick,
    handleMissClick,
    setGameState
  } = useAimTrainer();

  const totalShots = score + misses;
  const accuracy = totalShots > 0 ? Math.round((score / totalShots) * 100) : 0;

  return (
    <div className="flex flex-col items-center gap-6 max-w-5xl mx-auto w-full px-4 h-[calc(100vh-8rem)] min-h-[500px]">
      {/* Header */}
      <div className="w-full flex items-center justify-between shrink-0">
        <div>
          <h1 className="font-hand text-[clamp(2rem,4.4vw,2.75rem)] font-bold leading-tight tracking-[-0.005em] text-accent">
            Aim <span className="text-pen">Trainer</span>
          </h1>
          <p className="text-foreground-secondary text-sm">Improve your mouse precision and speed</p>
        </div>
        
        {gameState === 'playing' && (
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex min-w-[64px] flex-col items-center rounded-[6px] border border-border bg-surface px-3 py-1.5 shadow-surface-sm sm:min-w-[76px] sm:px-4">
              <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">Score</span>
              <span className="font-mono text-lg font-bold tabular-nums text-foreground">{score}</span>
            </div>
            <div className="flex min-w-[64px] flex-col items-center rounded-[6px] border border-border bg-surface px-3 py-1.5 shadow-surface-sm sm:min-w-[76px] sm:px-4">
              <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">Acc</span>
              <span className="font-mono text-lg font-bold tabular-nums text-accent">{accuracy}%</span>
            </div>
            <div className="flex min-w-[64px] flex-col items-center rounded-[6px] border border-border bg-surface px-3 py-1.5 shadow-surface-sm sm:min-w-[76px] sm:px-4">
              <span className="font-hand text-[12px] font-bold uppercase leading-tight tracking-[0.1em] text-pen">Time</span>
              <span className={`font-mono text-lg font-bold tabular-nums ${timeLeft <= 5 ? 'text-pen' : 'text-foreground'}`}>{timeLeft}s</span>
            </div>
          </div>
        )}
      </div>

      {/* Play Area */}
      <div 
        className="sheet relative w-full flex-1 cursor-crosshair select-none overflow-hidden rounded-[6px]"
        onMouseDown={handleMissClick}
      >
        <AnimatePresence mode="wait">
          {gameState === 'menu' && (
            <motion.div 
              key="menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-paper/50"
            >
              <button
                onClick={startGame}
                className="btn-ink h-14 px-8 text-[18px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Start Training
              </button>
            </motion.div>
          )}

          {gameState === 'finished' && (
            <motion.div 
              key="finished"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-paper/70 backdrop-blur-[1px]"
            >
              <div role="status" className="sticky-note taped relative mx-4 flex w-full max-w-sm flex-col items-center gap-3 px-8 pb-7 pt-9 [--note-rot:-1.2deg]">
                <span aria-hidden="true" className="stamp stamp-in absolute -right-3 -top-4 h-14 w-14 bg-paper/85 text-[14px] [--stamp-delay:0.2s] [--stamp-rot:12deg]">
                  Time!
                </span>
                <h2 className="font-hand text-[2rem] font-bold leading-none">Time&apos;s Up!</h2>

                <div className="my-2 grid w-full grid-cols-2 gap-3">
                  <div className="flex flex-col items-center rounded-[4px] border border-[#2b2614]/15 bg-paper/60 p-3">
                    <span className="font-hand text-[14px] font-bold text-[#5b5230]">Score</span>
                    <span className="font-mono text-3xl font-black tabular-nums text-[#2b2614]">{score}</span>
                  </div>
                  <div className="flex flex-col items-center rounded-[4px] border border-[#2b2614]/15 bg-paper/60 p-3">
                    <span className="font-hand text-[14px] font-bold text-[#5b5230]">Accuracy</span>
                    <span className="font-mono text-3xl font-black tabular-nums text-accent">{accuracy}%</span>
                  </div>
                </div>

                <div className="flex w-full gap-3">
                  <button
                    onClick={() => setGameState('menu')}
                    className="btn-pencil h-11 flex-1 px-4 text-[14px]"
                  >
                    Main Menu
                  </button>
                  <button
                    onClick={startGame}
                    className="btn-ink h-11 flex-1 px-4 text-[14px]"
                  >
                    Play Again
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Target */}
        <AnimatePresence>
          {gameState === 'playing' && target && (
            <motion.button
              key={target.id}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 25 }}
              onMouseDown={handleTargetClick}
              className="absolute z-0 -ml-5 -mt-5 h-10 w-10 rounded-full border-[3px] border-pen bg-surface shadow-surface-sm focus:outline-none sm:-ml-6 sm:-mt-6 sm:h-12 sm:w-12"
              style={{ left: `${target.x}%`, top: `${target.y}%` }}
            >
              <div className="absolute inset-[5px] rounded-full border-2 border-pen/80 sm:inset-[6px]" />
              <div className="absolute inset-[11px] rounded-full bg-pen sm:inset-[14px]" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
