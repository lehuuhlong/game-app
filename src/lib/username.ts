/**
 * Usernames: one place for cleaning, validating and comparing them.
 *
 * - `sanitizeUsername`: what is stored and shown (NFC, trimmed, single spaces, no invisible
 *   characters).
 * - `usernameKey`: what decides "same name" (`User.usernameKey`, unique). Case, compatibility
 *   forms (full-width letters) and common look-alike letters from other scripts fold to one
 *   key, so "Long", "long", "ＬＯＮＧ" and "Lоng" (Cyrillic о) cannot be four players.
 *   Vietnamese diacritics stay: "Long" and "Lòng" are different names.
 */

/** Zero-width and other invisible format characters. */
const INVISIBLE = /[­͏؜ᅟᅠ឴឵᠋-᠏​-‏‪-‮⁠-⁯ㅤ︀-️﻿ﾠ]/g;

/** Letters, combining marks, digits, spaces and . _ - only. */
const ALLOWED = /^[\p{L}\p{M}\p{N} ._-]+$/u;

/** Look-alike letters from Cyrillic and Greek, folded to the Latin letter they imitate (lowercase). */
const CONFUSABLES: Record<string, string> = {
  а: 'a', в: 'b', е: 'e', ё: 'e', к: 'k', м: 'm', н: 'h', о: 'o', р: 'p', с: 'c', т: 't', у: 'y', х: 'x',
  ѕ: 's', і: 'i', ї: 'i', ј: 'j', һ: 'h', ԁ: 'd', ԛ: 'q', ԝ: 'w', ӏ: 'l', ɡ: 'g',
  α: 'a', β: 'b', ε: 'e', η: 'n', ι: 'i', κ: 'k', ν: 'v', ο: 'o', ρ: 'p', τ: 't', υ: 'u', χ: 'x', ϲ: 'c',
  ı: 'i', ℓ: 'l',
};
const CONFUSABLE_RE = new RegExp(`[${Object.keys(CONFUSABLES).join('')}]`, 'g');

export const USERNAME_MIN = 2;
export const USERNAME_MAX = 30;

export function sanitizeUsername(username: unknown): string {
  if (typeof username !== 'string') return '';
  return username.normalize('NFC').replace(INVISIBLE, '').trim().replace(/\s+/g, ' ');
}

/** Error message for a name that cannot be registered, or null when it is fine. */
export function validateUsername(username: unknown): string | null {
  const u = sanitizeUsername(username);
  if (!u) return 'Username is required';
  if (u.length < USERNAME_MIN || u.length > USERNAME_MAX) {
    return `Username must be ${USERNAME_MIN}–${USERNAME_MAX} characters`;
  }
  if (!ALLOWED.test(u)) return 'Username may only use letters, numbers, spaces and . _ -';
  if (!/[\p{L}\p{N}]/u.test(u)) return 'Username needs at least one letter or number';
  return null;
}

/** The comparison key: equal keys mean the same name. */
export function usernameKey(username: unknown): string {
  return sanitizeUsername(username)
    .normalize('NFKC')
    .toLowerCase()
    .replace(CONFUSABLE_RE, (ch) => CONFUSABLES[ch] ?? ch)
    .normalize('NFC');
}

/** Escape a string for use inside a regular expression. */
export function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
