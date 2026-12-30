'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Gate, Goat, Packet, Postcard, Tree } from '@/components/tet/Art';
import { Stats, TetGame, isTypingTarget, type RoundProps } from '@/components/tet/TetGame';
import { canMove, envelopes, garden, move, RESET, startTrail, UNDO } from './engine';

const keys: Record<string, number> = { ArrowDown: 5, ArrowUp: -5, ArrowLeft: -1, ArrowRight: 1 };

function GardenRound({ run, audio, finish }: RoundProps) {
  const t = useTranslations('play.goattrails');
  const [state, setState] = useState(() => startTrail(run.seed, run.started));
  const [log, setLog] = useState<number[]>([]);
  const [warning, setWarning] = useState('');
  const [cells] = garden(state);
  const current = state.path[state.path.length - 1];
  const count = envelopes(state);
  const stuck = !Object.values(keys).some((offset) => canMove(state, current + offset));

  function step(to: number) {
    const next = move(state, to);
    if (!next) {
      audio.playError();
      setWarning(cells[to] === 'G' && count < 3 ? t('locked') : t('invalid'));
      return;
    }
    const trail = [...log, to];
    if (next.level === 3) {
      audio.playSuccess();
      finish({
        score: next.score,
        data: { trail, moveCount: next.total },
        summary: t('summary', { count: next.total }),
      });
      return;
    }
    if (next.level !== state.level) audio.playSuccess();
    else if (cells[to] === '$') audio.playScore();
    else audio.playStep();
    setState(next);
    setLog(trail);
    setWarning('');
  }

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (isTypingTarget(e.target) || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    if (Object.hasOwn(keys, e.key) || e.key === 'Backspace') {
      e.preventDefault();
      if (e.key === 'Backspace') {
        step(UNDO);
      } else {
        // Off-board arrows must not turn into negative undo/reset commands.
        const to = current + keys[e.key];
        if (to >= 0 && to < 25) step(to);
      }
    }
  });
  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <Stats
        items={[
          [t('garden'), `${state.level + 1} / 3`],
          [t('gifts'), `${count} / 3`],
          [t('steps'), state.steps],
        ]}
      />
      <div className="relative mx-auto my-4 grid aspect-square w-full max-w-[min(55svh,27rem)] min-w-[230px] grid-cols-5 grid-rows-5 overflow-hidden rounded-lg border border-accent/50 bg-surface">
        <svg viewBox="0 0 50 50" aria-hidden="true" className="pointer-events-none absolute inset-0 size-full">
          <polyline
            points={state.path.map((p) => `${(p % 5) * 10 + 5},${Math.floor(p / 5) * 10 + 5}`).join(' ')}
            fill="none"
            stroke="#747fbb"
            strokeDasharray=".4 1.35"
            strokeWidth=".65"
            strokeLinecap="round"
          />
        </svg>
        {Array.from(cells, (cell, index) => {
          const visited = state.path.includes(index);
          const here = current === index;
          const label = here
            ? 'goat'
            : visited
              ? 'visited'
              : cell === '#'
                ? 'tree'
                : cell === '$'
                  ? 'gift'
                  : cell === 'G'
                    ? count < 3
                      ? 'locked'
                      : 'gate'
                    : 'empty';
          const possible = canMove(state, index);
          return (
            <button
              type="button"
              key={index}
              onClick={() => step(index)}
              aria-disabled={!possible}
              tabIndex={possible ? 0 : -1}
              aria-label={`${String.fromCharCode(65 + (index % 5))}${Math.floor(index / 5) + 1} · ${t(label)}`}
              className={`relative flex touch-manipulation items-center justify-center border-accent/25 focus-visible:-outline-offset-4 ${index % 5 !== 4 ? 'border-r' : ''} ${index < 20 ? 'border-b' : ''} ${visited ? 'bg-accent/5' : possible ? 'hover:bg-accent-light' : 'cursor-default'}`}
            >
              {here ? (
                <svg aria-hidden="true" className="size-[92%] rounded-lg bg-sticky" viewBox="-48 -49 96 96">
                  <Goat />
                </svg>
              ) : (
                <svg aria-hidden="true" className="size-[82%]" viewBox="-26 -26 52 52">
                  {cell === '#' && <Tree />}
                  {cell === 'G' &&
                    (count === 3 ? (
                      <g transform="scale(1.7)">
                        <Check />
                      </g>
                    ) : (
                      <Gate />
                    ))}
                  {cell === '$' &&
                    (visited ? (
                      <Check />
                    ) : (
                      <g transform="rotate(-8)">
                        <Packet />
                      </g>
                    ))}
                  {cell === 'S' && <circle r="5" fill="white" stroke="#26379a" strokeWidth="2" />}
                </svg>
              )}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button
          className="btn-pencil min-h-11 !px-1 text-sm"
          disabled={state.path.length === 1}
          onClick={() => step(UNDO)}
        >
          {t('undo')}
        </button>
        <button
          className="btn-pencil min-h-11 !px-1 text-sm"
          disabled={state.path.length === 1}
          onClick={() => step(RESET)}
        >
          {t('reset')}
        </button>
      </div>
      <p role="status" className="mt-3 text-center text-sm text-foreground-secondary">
        {stuck ? t('stuck') : warning || (count === 3 ? t('gate') : t('hint'))}
      </p>
    </>
  );
}

export function GameGoatTrails() {
  const t = useTranslations('play.goattrails');
  return (
    <TetGame
      game="goattrails"
      subtitle={t('subtitle')}
      artwork={<Postcard />}
      rules={[t('rule1'), t('rule2'), t('rule3')]}
      round={GardenRound}
    />
  );
}
