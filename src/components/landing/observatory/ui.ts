// Shared class recipes for the landing "observatory" panels.

export const DISPLAY =
  'font-[family-name:var(--font-display)] font-extralight uppercase [font-stretch:118%]';

export const LABEL =
  'font-[family-name:var(--font-display)] text-[11px] font-normal uppercase tracking-[0.3em] [font-stretch:112%]';

// Cool hairline frame for content panels: neutral edges with a faint blue trace at the
// bottom-right (the gold frame without its warm corner). Drawn as a masked ::before so the
// gradient sits on the border only. The exclude operator lives in the `mask` shorthand
// itself, so utility ordering can't reset it.
const FRAME_COOL =
  "border-transparent before:pointer-events-none before:absolute before:inset-[-1px] before:rounded-[inherit] before:p-px before:content-[''] before:[background:linear-gradient(115deg,rgb(255_255_255/0.1)_0%,rgb(255_255_255/0.08)_40%,rgb(255_255_255/0.07)_70%,rgb(147_197_253/0.34)_100%)] before:[mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]";

export const PANEL = `relative rounded-[22px] border ${FRAME_COOL} bg-[#05070d]/80`;

export const FOCUS =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400';

export const BTN_PRIMARY = `inline-flex h-12 items-center justify-center gap-3 rounded-full bg-cta pl-7 pr-2 text-[12px] font-medium uppercase tracking-[0.28em] text-cta-foreground transition-colors duration-200 hover:bg-cta-hover font-[family-name:var(--font-display)] [font-stretch:112%] ${FOCUS}`;

export const BTN_GHOST = `inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/20 px-7 text-[12px] font-medium uppercase tracking-[0.28em] text-slate-200 transition-colors duration-200 hover:border-white/45 hover:text-white font-[family-name:var(--font-display)] [font-stretch:112%] ${FOCUS}`;

export function timeAgo(iso: string | Date): string {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hr ago`;
  const day = Math.floor(hr / 24);
  return `${day} ${day === 1 ? 'day' : 'days'} ago`;
}

export function playersLabel(min: number, max: number) {
  return min === max ? `${min}P` : `${min}–${max}P`;
}
