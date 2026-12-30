'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Citrus, Coconut, Ginger, Lotus, Melon, Peanut } from '@/components/tet/Art';
import { Stats, TetGame, isTypingTarget, type RoundProps } from '@/components/tet/TetGame';
import { kitchen, ROUND_MS, serve, SNACKS } from './engine';

const pictures = [Coconut, Ginger, Lotus, Melon, Citrus, Peanut];

function KitchenRound({ run, audio, finish }: RoundProps) {
  const t = useTranslations('play.tettreats');
  const common = useTranslations('play.common');
  const [state, setState] = useState(() => kitchen(run.seed));
  const [selected, setSelected] = useState(0);
  const [mistake, setMistake] = useState(false);
  const [left, setLeft] = useState(60);
  const trays = useRef<number[]>([]);
  const deadline = useRef(0);
  const done = useRef(false);
  const names = (mask: number) =>
    SNACKS.filter((_, i) => mask & (1 << i))
      .map((name) => t(name))
      .join(', ');

  function tick() {
    if (done.current) return false;
    const remaining = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
    setLeft(remaining);
    if (remaining > 0) return true;
    done.current = true;
    audio.playOver();
    finish({
      score: state.score,
      data: { trays: trays.current, served: state.served, longest: state.longest },
      summary: t('summary', { count: state.served, streak: state.longest }),
    });
    return false;
  }
  function toggle(i: number) {
    if (!tick()) return;
    audio.playClick();
    setMistake(false);
    setSelected((mask) => mask ^ (1 << i));
  }
  function submit() {
    if (!selected || !tick()) return;
    const correct = selected === state.order;
    if (correct) {
      audio.playScore();
      setSelected(0);
    } else {
      audio.playError();
    }
    trays.current.push(selected);
    setState(serve(run.seed, state, selected));
    setMistake(!correct);
  }
  const onTick = useEffectEvent(() => {
    tick();
  });
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (isTypingTarget(e.target) || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    if (/^[1-6]$/.test(e.key)) toggle(Number(e.key) - 1);
    if (e.key === 'Enter' && !(e.target instanceof HTMLElement && e.target.closest('a,button:not([data-treat])'))) {
      e.preventDefault();
      submit();
    }
  });
  useEffect(() => {
    deadline.current = Date.now() + ROUND_MS;
    const timer = setInterval(onTick, 150);
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onTick);
    return () => {
      clearInterval(timer);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onTick);
    };
  }, []);

  const missing = names(state.order & ~selected);
  const extra = names(selected & ~state.order);
  return (
    <>
      <Stats
        items={[
          [t('left'), left === 60 ? '01:00' : `00:${String(left).padStart(2, '0')}`],
          [common('score'), state.score],
          [t('streak'), state.streak],
        ]}
      />
      <div
        className="sheet taped my-5 flex min-h-28 flex-col justify-center p-3 text-center [--tape-color:var(--tape-mint)]"
        aria-live="polite"
      >
        <p className="border-b border-dashed border-border-hover pb-1 font-hand text-lg font-bold tabular-nums text-accent">
          {t('guest', { count: state.served + 1 })}
        </p>
        <p className="mt-2 font-bold">{names(state.order)}</p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {pictures.map((Picture, i) => {
          const picked = Boolean(selected & (1 << i));
          return (
            <button
              type="button"
              key={i}
              data-treat
              aria-pressed={picked}
              onClick={() => toggle(i)}
              className={`relative flex min-h-[84px] touch-manipulation flex-col items-center justify-center rounded-lg border-2 px-1 py-2 text-sm transition-colors active:bg-accent-light ${picked ? 'border-accent bg-sticky font-bold text-accent' : 'border-border-hover bg-surface'}`}
            >
              {picked && (
                <svg aria-hidden="true" viewBox="-11 -11 22 22" className="absolute right-1 top-1 size-5">
                  <Check />
                </svg>
              )}
              <svg viewBox="-28 -24 56 48" className="h-12 w-14" aria-hidden="true">
                <Picture />
              </svg>
              {t(SNACKS[i])}
            </button>
          );
        })}
      </div>
      <button data-treat type="button" disabled={!selected} className="btn-ink mt-4 w-full" onClick={submit}>
        {t('serve')}
      </button>
      <p className="mt-3 text-center text-sm text-foreground-secondary" role="status">
        {mistake
          ? [extra && t('extra', { items: extra }), missing && t('missing', { items: missing })]
              .filter(Boolean)
              .join(' · ')
          : t('hint')}
      </p>
    </>
  );
}

export function GameTetTreats() {
  const t = useTranslations('play.tettreats');
  return (
    <TetGame
      game="tettreats"
      subtitle={t('subtitle')}
      rules={[t('rule1'), t('rule2'), t('rule3')]}
      artwork={
        <svg viewBox="-118 -70 236 140" aria-hidden="true" className="w-full max-w-72">
          <ellipse rx="111" ry="65" fill="#c9694f" stroke="#583e48" strokeWidth="2" />
          <ellipse rx="104" ry="59" fill="#fff1cf" stroke="#f4bb4c" strokeWidth="3" />
          {pictures.map((Picture, i) => (
            <g key={i} transform={`translate(${((i % 3) - 1) * 64} ${i < 3 ? -24 : 24})`}>
              <Picture />
            </g>
          ))}
        </svg>
      }
      round={KitchenRound}
    />
  );
}
