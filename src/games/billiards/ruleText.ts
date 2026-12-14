/**
 * 8 Ball Pool rule lines in the interface language. The rules engine (`useBilliardsRules.ts`)
 * writes its turn, foul and win lines in English, and online games send them to the opponent and
 * the match record as they are; the client looks them up here at display time and shows
 * `play.billiards.rules.*`, or the English line when it is not in the catalog. Keep this in step
 * with the engine when a line's wording changes.
 */

import { useCallback } from "react";
import { useTranslations } from "next-intl";

const EXACT: Record<string, string> = {
  "8-ball potted on break! Foul — opponent gets ball-in-hand.": "eightOnBreakFoul",
  "Scratch! Cue ball potted. Opponent gets ball in hand.": "scratch",
  "Foul! Must hit the 8-ball first. Opponent gets ball in hand.": "mustHitEight",
  "Foul! Cannot hit the 8-ball first on an open table. Opponent gets ball in hand.": "openTableEight",
  "No balls potted on break. Switching turns.": "noBreakPot",
  "No balls potted. Switching turns.": "noPot",
  "Opponent left the match — you win!": "opponentLeftWin",
  "You left the match.": "youLeft",
  "The rack result could not be confirmed, so nothing was recorded.": "unconfirmed",
};

/** Lines with values: pattern, key, and the names of the captured values. */
const PATTERNS: [RegExp, string, string[]][] = [
  [/^Player (\d) potted the 8-ball on break!$/, "winEightOnBreak", ["n"]],
  [/^Player (\d) potted the 8-ball too early!$/, "eightTooEarly", ["n"]],
  [/^Player (\d) scratched while potting the 8-ball!$/, "scratchOnEight", ["n"]],
  [/^Player (\d) legally potted the 8-ball!$/, "legalEight", ["n"]],
  [/^Player (\d) potted the 8-ball before clearing their group!$/, "eightBeforeClear", ["n"]],
  [/^Foul! Player (\d) missed all balls\. Opponent gets ball in hand\.$/, "missedAll", ["n"]],
  [/^Foul! Hit a (8-ball|Solid|Stripe) ball first \(needed (Solids|Stripes)\)\. Opponent gets ball in hand\.$/, "wrongBallFirst", ["wrong", "needed"]],
  [/^Player (\d) potted a solid — Player 1: (Solids|Stripes), Player 2: (Solids|Stripes)!$/, "assignedBySolid", ["n", "p1", "p2"]],
  [/^Player (\d) potted a stripe — Player 1: (Solids|Stripes), Player 2: (Solids|Stripes)!$/, "assignedByStripe", ["n", "p1", "p2"]],
  [/^Groups assigned — Player 1: (Solids|Stripes), Player 2: (Solids|Stripes)!$/, "assigned", ["p1", "p2"]],
  [/^Nice break! Player (\d) potted (\d+) ball\(s\)\. Continue!$/, "niceBreak", ["n", "count"]],
  [/^Player (\d) potted (\d+) ball\(s\)\. Continue!$/, "pottedContinue", ["n", "count"]],
  [/^Player (\d) potted opponent's ball\(s\)\. Switching turns\.$/, "pottedOpponent", ["n"]],
  [/^Player (\d) potted a ball\. Continue!$/, "pottedOne", ["n"]],
];

/** The tail the engine adds when a player also sank opponent balls. */
const ALSO_POTTED = /^(.*) \(Also potted (\d+) opponent ball\(s\)\)$/;

/** Ball-group words inside a line, as `play.billiards.rules.words` keys. */
const WORDS: Record<string, string> = {
  "8-ball": "eightBall",
  Solid: "solid",
  Stripe: "stripe",
  Solids: "solids",
  Stripes: "stripes",
};

export function useRuleText() {
  const t = useTranslations("play.billiards.rules");
  const tr = t as unknown as (key: string, values?: Record<string, string | number>) => string;

  const translate = useCallback(
    (line: string | null | undefined): string => {
      if (!line) return "";
      let text = line.trim();
      let tail = "";
      const also = ALSO_POTTED.exec(text);
      if (also) {
        text = also[1];
        tail = " " + tr("alsoPotted", { count: Number(also[2]) });
      }
      const key = EXACT[text];
      if (key) return tr(key) + tail;
      for (const [pattern, k, names] of PATTERNS) {
        const m = pattern.exec(text);
        if (!m) continue;
        const values = Object.fromEntries(
          names.map((name, i) => {
            const raw = m[i + 1];
            if (WORDS[raw]) return [name, tr(`words.${WORDS[raw]}`)];
            return [name, /^\d+$/.test(raw) ? Number(raw) : raw];
          }),
        );
        return tr(k, values) + tail;
      }
      return line;
    },
    [tr],
  );

  return translate;
}
