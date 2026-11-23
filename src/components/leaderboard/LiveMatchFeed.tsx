'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { getGameSvgIcon } from '@/components/landing/GameIcons';
import {
  GAMES,
  isScoreBasedGame,
  isMultiplayerGame,
  getGameDisplayTitle,
} from '@/config/games';

interface LiveMatchFeedProps {
  onInspectH2H?: (p1: string, p2: string) => void;
  onOpenPlayer?: (username: string) => void;
}

function formatTime(seconds: number): string {
  if (!seconds || seconds <= 0) return '--:--';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function capitalize(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

const PAGE_SIZE = 10;

export function LiveMatchFeed({ onInspectH2H, onOpenPlayer }: LiveMatchFeedProps) {
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterGame, setFilterGame] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);

    async function fetchMatches() {
      try {
        let url = `/api/matches?limit=50`;
        if (filterGame !== 'all') url += `&gameType=${filterGame}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('Failed to fetch matches');
        const json = await res.json();
        if (active) {
          setMatches(json.matches || []);
          setCurrentPage(1);
        }
      } catch (err) {
        console.error('Error fetching match feed:', err);
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchMatches();

    const handleProfileUpdated = () => {
      fetchMatches();
    };
    window.addEventListener('userProfileUpdated', handleProfileUpdated);

    return () => {
      active = false;
      window.removeEventListener('userProfileUpdated', handleProfileUpdated);
    };
  }, [filterGame]);

  const totalPages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paginatedMatches = matches.slice(startIndex, startIndex + PAGE_SIZE);

  /** Helper to render clean, consistent outcome details for each game */
  const renderSinglePlayerOutcome = (m: any, p: any) => {
    const isWin = p.result === 'win';
    const isLoss = p.result === 'loss';
    const gameType = m.gameType;
    const gameData = m.gameData || {};

    // 1. Minesweeper & Sudoku (Logic puzzles)
    if (gameType === 'minesweeper' || gameType === 'sudoku') {
      const difficulty = capitalize(gameData.difficulty || 'Normal');
      if (isWin) {
        const timeVal = gameData.time || m.duration || p.score || 0;
        return (
          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Won ({difficulty}) • {formatTime(timeVal)}
          </span>
        );
      }
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
          Lost ({difficulty})
        </span>
      );
    }

    // 2. Wordle (Word puzzle)
    if (gameType === 'wordle') {
      const solution = gameData.solution ? `"${gameData.solution.toUpperCase()}"` : '';
      if (isWin) {
        const tries = gameData.guessesCount ? ` (${gameData.guessesCount}/6)` : '';
        return (
          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Won • {solution}
            {tries}
          </span>
        );
      }
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
          Lost • Word: {solution}
        </span>
      );
    }

    // 3. Score-based games: Strictly display score only (no "WIN" or "LOSS" label)
    if (gameType === 'spaceinvaders') {
      const score = (p.score ?? gameData.score ?? 0).toLocaleString();
      const wave = gameData.wave ? ` • Wave ${gameData.wave}` : '';
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20 font-mono">
          {score} pts{wave}
        </span>
      );
    }

    if (gameType === 'tankbattle') {
      const score = (p.score ?? gameData.score ?? 0).toLocaleString();
      const sector = gameData.level ? ` • Sector ${gameData.level}` : '';
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-500/10 text-accent border border-blue-500/20 font-mono tabular-nums">
          {score} pts{sector}
        </span>
      );
    }

    if (gameType === 'brickbreaker') {
      const score = (p.score ?? gameData.score ?? 0).toLocaleString();
      const lvl = gameData.level ? ` • Lvl ${gameData.level}` : '';
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 font-mono">
          {score} pts{lvl}
        </span>
      );
    }

    if (gameType === 'eggpop') {
      const score = (p.score ?? gameData.score ?? 0).toLocaleString();
      const lvl = gameData.level ? ` • Lvl ${gameData.level}` : '';
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-teal-500/10 text-teal-400 border border-teal-500/20 font-mono">
          {score} pts{lvl}
        </span>
      );
    }

    if (gameType === 'nonogram') {
      const score = (p.score ?? gameData.score ?? 0).toLocaleString();
      const timeVal = gameData.time || m.duration || 0;
      const timeStr = timeVal > 0 ? ` • ${formatTime(timeVal)}` : '';
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono">
          {score} pts{timeStr}
        </span>
      );
    }

    if (gameType === '2048') {
      const score = (p.score ?? gameData.score ?? 0).toLocaleString();
      const tile = gameData.highestTile ? ` • Tile ${gameData.highestTile}` : '';
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono">
          {score} pts{tile}
        </span>
      );
    }

    if (gameType === 'pikachu') {
      const score = (p.score ?? gameData.score ?? 0).toLocaleString();
      const lvl = gameData.level ? ` • Lvl ${gameData.level}` : '';
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono">
          {score} pts{lvl}
        </span>
      );
    }

    if (gameType === 'trex' || gameType === 'flappybird') {
      const score = (p.score ?? gameData.score ?? 0).toLocaleString();
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20 font-mono">
          {score} pts
        </span>
      );
    }

    if (gameType === 'neonsnake') {
      const score = (p.score ?? gameData.score ?? 0).toLocaleString();
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono">
          {score} pts
        </span>
      );
    }

    if (gameType === 'blockdrop') {
      const score = (p.score ?? gameData.score ?? 0).toLocaleString();
      const lines = gameData.lines !== undefined ? ` • ${gameData.lines} lines` : '';
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono">
          {score} pts{lines}
        </span>
      );
    }

    if (gameType === 'aimtrainer') {
      const score = (p.score ?? 0).toLocaleString();
      const acc = gameData.accuracy !== undefined ? ` • ${gameData.accuracy}% acc` : '';
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 font-mono">
          {score} pts{acc}
        </span>
      );
    }

    if (gameType === 'line98') {
      const score = (p.score ?? gameData.score ?? 0).toLocaleString();
      const moves = gameData.moveCount ? ` • ${gameData.moveCount} moves` : '';
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-violet-500/10 text-violet-400 border border-violet-500/20 font-mono">
          {score} pts{moves}
        </span>
      );
    }

    // Default fallback: If score game or any game with score, display only the score (no "WIN")
    const scoreVal = p.score ?? gameData.score;
    if (isScoreBasedGame(gameType) || (scoreVal !== undefined && scoreVal > 0)) {
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono">
          {(scoreVal || 0).toLocaleString()} pts
        </span>
      );
    }

    if (isWin) {
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
          WIN
        </span>
      );
    }
    if (isLoss) {
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-rose-500/10 text-rose-400 border border-rose-500/20 font-mono">
          LOSS
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-surface-hover text-foreground-secondary border border-border font-mono">
        Played
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-surface border border-border">
        <div className="flex items-center gap-2">
          <span className="font-[family-name:var(--font-display)] text-[11px] font-normal uppercase tracking-[0.28em] text-foreground-muted">Filter Activity:</span>
          <select
            value={filterGame}
            onChange={(e) => setFilterGame(e.target.value)}
            className="rounded-xl border border-border/70 bg-surface-hover/60 hover:bg-surface-hover hover:border-accent/40 px-3 py-1.5 text-xs font-semibold text-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/20 transition-all cursor-pointer"
          >
            <option value="all">All Games</option>
            {GAMES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title} {isMultiplayerGame(g.id) ? (g.id === 'monopoly' ? '(2-4p)' : '(1v1)') : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-foreground-secondary">
          Showing latest <strong className="text-foreground">{matches.length}</strong> recorded sessions (Page {currentPage} of {totalPages})
        </div>
      </div>

      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
          <p className="text-xs text-foreground-muted">Loading live activity feed...</p>
        </div>
      ) : matches.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-border bg-surface/50 text-foreground-muted space-y-2">
          <p className="text-sm font-semibold">No recent matches found for this filter.</p>
          <p className="text-xs">Play a match with your friends to see it live here!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {paginatedMatches.map((m: any, i: number) => {
            const is1v1 = isMultiplayerGame(m.gameType) && m.players && m.players.length === 2;
            const p1 = m.players?.[0];
            const p2 = m.players?.[1];
            const isBotMatch = m.players?.some((p: { isBot?: boolean }) => p.isBot) ?? false;

            return (
              <motion.div
                key={m._id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.02 }}
                className="p-4 rounded-2xl bg-surface border border-border shadow-sm hover:border-accent/40 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group"
              >
                {/* Game & Timestamp */}
                <div className="flex items-center gap-3 min-w-[150px]">
                  <div className="h-10 w-10 rounded-xl bg-background border border-border flex items-center justify-center text-foreground-secondary shrink-0 shadow-inner group-hover:text-accent group-hover:border-accent/40 transition-colors">
                    {getGameSvgIcon(m.gameType, 'text-foreground-secondary', 20)}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-foreground tracking-tight">
                      {getGameDisplayTitle(m.gameType)}
                    </h4>
                    <p className="text-[11px] text-foreground-muted">
                      {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} •{' '}
                      {new Date(m.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {/* Players Outcome Area */}
                <div className="flex-1 flex flex-wrap items-center gap-3">
                  {is1v1 ? (
                    <div className="flex items-center gap-2 text-xs">
                      {/* P1 */}
                      <button
                        type="button"
                        onClick={() => !p1.isBot && onOpenPlayer?.(p1.username)}
                        disabled={p1.isBot}
                        className="font-bold text-foreground enabled:hover:text-accent disabled:cursor-default transition-colors flex items-center gap-1.5"
                      >
                        <Avatar avatarUrl={p1.avatarUrl} username={p1.username} />
                        <span>{p1.username}</span>
                        {p1.score !== undefined && p1.score > 0 && (
                          <span className="font-mono text-[11px] text-amber-400 font-bold">({p1.score.toLocaleString()} pts)</span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] uppercase font-bold ${
                            p1.result === 'win'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : p1.result === 'draw'
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}
                        >
                          {p1.result}
                        </span>
                      </button>

                      <span className="text-foreground-muted font-bold text-xs">vs</span>

                      {/* P2 */}
                      <button
                        type="button"
                        onClick={() => !p2.isBot && onOpenPlayer?.(p2.username)}
                        disabled={p2.isBot}
                        className="font-bold text-foreground enabled:hover:text-accent disabled:cursor-default transition-colors flex items-center gap-1.5"
                      >
                        <Avatar avatarUrl={p2.avatarUrl} username={p2.username} />
                        <span>{p2.username}</span>
                        {p2.score !== undefined && p2.score > 0 && (
                          <span className="font-mono text-[11px] text-amber-400 font-bold">({p2.score.toLocaleString()} pts)</span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] uppercase font-bold ${
                            p2.result === 'win'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : p2.result === 'draw'
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}
                        >
                          {p2.result}
                        </span>
                      </button>
                      {isBotMatch && (
                        <span
                          className="px-2 py-0.5 rounded-md text-[10px] uppercase font-bold border border-border text-foreground-secondary"
                          title="Practice game against the bot. Not counted on the leaderboard."
                        >
                          Practice
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2.5 text-xs">
                      {m.players?.map((p: any, idx: number) => (
                        <div key={idx} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenPlayer?.(p.username)}
                            className="font-bold text-foreground hover:text-accent transition-colors flex items-center gap-1.5"
                          >
                            <Avatar avatarUrl={p.avatarUrl} username={p.username} />
                            <span>{p.username}</span>
                          </button>
                          {renderSinglePlayerOutcome(m, p)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Inspect H2H Action for 1v1 */}
                {is1v1 && !isBotMatch && onInspectH2H && (
                  <button
                    type="button"
                    onClick={() => onInspectH2H(p1.username, p2.username)}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-background hover:bg-surface-hover hover:border-accent/50 text-xs font-semibold text-foreground-secondary hover:text-foreground transition-all shadow-sm"
                  >
                    <span>View Rivalry</span>
                  </button>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Pagination Controls (5 pages max, 10 per page) */}
      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 px-1">
          <span className="text-xs text-foreground-muted font-medium">
            Showing {startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, matches.length)} of {matches.length} matches
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-foreground-secondary hover:text-foreground hover:bg-surface disabled:opacity-30 disabled:pointer-events-none transition-colors"
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => setCurrentPage(pageNum)}
                className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                  currentPage === pageNum
                    ? 'border border-amber-200/55 bg-amber-300/[0.07] text-amber-100'
                    : 'border border-border bg-surface text-foreground-secondary hover:text-foreground hover:bg-surface-hover'
                }`}
              >
                {pageNum}
              </button>
            ))}
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-foreground-secondary hover:text-foreground hover:bg-surface disabled:opacity-30 disabled:pointer-events-none transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Avatar({ avatarUrl, username }: { avatarUrl?: string | null; username: string }) {
  if (avatarUrl) {
    return <img src={avatarUrl} alt={username} className="h-5 w-5 rounded-full object-cover ring-1 ring-accent/20" />;
  }
  return (
    <div className="flex h-5 w-5 items-center justify-center rounded-full border border-white/25 text-[9px] text-slate-100">
      {username[0]?.toUpperCase()}
    </div>
  );
}
