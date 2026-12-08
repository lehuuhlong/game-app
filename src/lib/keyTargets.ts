/**
 * Guards for window-level keyboard shortcuts: a key pressed in a text field, or Space / Enter on
 * a focused control, belongs to that element (the username prompt, a button), not to the game.
 */

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

/** Space / Enter on a focused button or link (or anything in a dialog) belongs to that element. */
export function isActivationTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('button, a[href], [role="dialog"]') !== null;
}
