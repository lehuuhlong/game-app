'use client';

/** Language row + level chips, shared by the solo start screen and the duel lobby. */

import { LANGUAGES } from './words';
import type { Language, LanguageInfo } from './words';
import { FOCUS_RING, SEGMENTED, segmentButton } from './ui';

interface WordPickerProps {
  language: LanguageInfo;
  levelId: string;
  onSelect(lang: Language, levelId: string): void;
}

export function WordPicker({ language, levelId, onSelect }: WordPickerProps) {
  return (
    <>
      <div role="group" aria-label="Word language" className={`mt-3 grid-cols-3 ${SEGMENTED}`}>
        {LANGUAGES.map((l) => {
          const active = l.id === language.id;
          return (
            <button
              key={l.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(l.id, active ? levelId : l.levels[0].id)}
              className={segmentButton(active)}
            >
              {l.name}
            </button>
          );
        })}
      </div>
      <div role="group" aria-label={`${language.name} level`} className="mt-3 flex flex-wrap justify-center gap-1.5">
        {language.levels.map((lv) => {
          const active = lv.id === levelId;
          return (
            <button
              key={lv.id}
              type="button"
              aria-pressed={active}
              aria-label={lv.label}
              onClick={() => onSelect(language.id, lv.id)}
              className={`min-h-11 min-w-11 rounded-full border px-3 font-mono text-xs font-bold tabular-nums transition-colors duration-150 ${FOCUS_RING} ${
                active
                  ? 'border-accent/50 bg-accent/10 text-accent'
                  : 'border-border bg-background text-foreground-secondary hover:border-border-hover hover:text-foreground'
              }`}
            >
              {lv.short}
            </button>
          );
        })}
      </div>
    </>
  );
}

/** Solo / 1v1 Duel tabs at the top of the start card. */
export function ModeTabs({
  mode,
  onChange,
  disabled = false,
}: {
  mode: 'solo' | 'duel';
  onChange(mode: 'solo' | 'duel'): void;
  disabled?: boolean;
}) {
  return (
    <div role="group" aria-label="Game mode" className={`mb-3 grid-cols-2 ${SEGMENTED}`}>
      {(['solo', 'duel'] as const).map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={mode === m}
          disabled={disabled && mode !== m}
          onClick={() => onChange(m)}
          className={`${segmentButton(mode === m)} disabled:cursor-not-allowed disabled:opacity-40`}
        >
          {m === 'solo' ? 'Solo' : '1v1 Duel'}
        </button>
      ))}
    </div>
  );
}
