/** Keystroke Comet — shared Tailwind class recipes (solo screens + duel panel). */

export const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
export const BTN_PRIMARY = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cta px-5 text-sm font-semibold text-cta-foreground shadow-sm transition-[background-color,transform,opacity] duration-200 hover:bg-cta-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${FOCUS_RING}`;
export const BTN_SECONDARY = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-foreground-secondary transition-[background-color,border-color,color,transform,opacity] duration-200 hover:border-border-hover hover:bg-surface-hover hover:text-foreground active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border disabled:hover:bg-surface disabled:hover:text-foreground-secondary disabled:active:scale-100 ${FOCUS_RING}`;
// Safe centering: the card's auto margins centre it, and collapse when it is taller than the box,
// so a tall card (duel lobby on a 375 px phone) scrolls from its top instead of being clipped.
export const OVERLAY = 'absolute inset-0 z-10 flex justify-center overflow-y-auto bg-background/80 p-3 backdrop-blur-[3px] sm:p-4';
export const OVERLAY_CARD = 'my-auto w-full max-w-[340px] rounded-2xl border border-border bg-surface/95 p-4 text-center shadow-xl sm:p-5';
export const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

/** Segmented control (language row, assist row, Solo / Duel tabs). */
export const SEGMENTED = 'grid gap-1 rounded-xl border border-border bg-background-secondary p-1';
export const segmentButton = (active: boolean) =>
  `min-h-11 rounded-lg px-2 text-xs font-semibold transition-colors duration-150 ${FOCUS_RING} ${
    active ? 'bg-surface-hover text-foreground shadow-sm' : 'text-foreground-secondary hover:text-foreground'
  }`;
