/**
 * Chance card text in the interface language. The socket server sends each card's title and
 * description in English; the client looks them up here (exact lines first, then the lines that
 * carry a player or city name) and shows `play.monopoly.chance.*`, or the English line when it
 * is not in the catalog. Keep this in step with `socket-server/games/monopoly/resolveSpace.ts`
 * and `events.ts` when a card's wording changes.
 */

import { useCallback } from "react";
import { useTranslations } from "next-intl";

const TITLES: Record<string, string> = {
  "DEMOLISH CITY": "demolishCity",
  "DEMOLISH CARD!": "demolishCard",
  "DEMOLISH BONUS": "demolishBonus",
  "CITY BLACKOUT": "cityBlackout",
  "BLACKOUT CARD!": "blackoutCard",
  "BLACKOUT BONUS": "blackoutBonus",
  "DOWNGRADE BUILDING": "downgradeBuilding",
  "DOWNGRADE CARD!": "downgradeCard",
  "DOWNGRADE BONUS": "downgradeBonus",
  "ASSET SHIELD": "assetShield",
  "ASSET SHIELD CARD!": "assetShieldCard",
  "SHIELD BONUS": "shieldBonus",
  "FREE FLIGHT TICKET!": "freeFlight",
  "LOST AT SEA!": "lostAtSea",
  "TECH STOCK DIVIDEND": "dividend",
  "GRAND LOTTERY": "lottery",
  "FAMILY INHERITANCE": "inheritance",
  "CONSULTANCY DEAL": "consultancy",
  "MEDICAL & CLINIC BILLS": "medical",
  "SPEEDING TICKET": "speeding",
  "CITY RENOVATION TAX": "renovation",
  "SURPRISE BONUS": "surprise",
  "POWER RESTORED!": "powerRestored",
  "ASSET SHIELDED!": "shielded",
  "CITY DEMOLISHED!": "demolished",
  "BLACKOUT TRIGGERED!": "blackoutTriggered",
  "BUILDING DOWNGRADED!": "downgraded",
};

const DESCRIPTIONS: Record<string, string> = {
  "Click an opponent's highlighted city on the board to demolish it!": "pickDemolish",
  "No opponent cities to demolish — collected $200 bonus!": "bonusDemolish",
  "Click an opponent's city to cut power (Rent becomes $0 for 3 laps)!": "pickBlackout",
  "No opponent cities for blackout — collected $150 bonus!": "bonusBlackout",
  "Click an opponent's city with houses to downgrade by 1 level!": "pickDowngrade",
  "No opponent buildings to downgrade — collected $150 bonus!": "bonusDowngrade",
  "Click 1 of your cities to protect with an Energy Shield!": "pickShield",
  "No owned cities to shield — collected $200 bonus!": "bonusShield",
  "Overseas tech stocks skyrocketed! Collect $200": "dividend",
  "Won the mega lottery jackpot! Collect $300": "lottery",
  "Received an inheritance from abroad! Collect $250": "inheritance",
  "Signed a corporate advising contract! Collect $150": "consultancy",
  "Emergency dental and health checkup fees. Pay $150": "medical",
  "Caught speeding in a sports car. Pay $100": "speeding",
  "Municipal street & infrastructure fee. Pay $120": "renovation",
  "Collect $100": "surprise",
};

/** Lines with a name in them: pattern, key, and the names of the captured values. */
const PATTERNS: [RegExp, string, string[]][] = [
  [/^(.+) drew Demolish City card!$/, "drewDemolish", ["name"]],
  [/^(.+) drew City Blackout card!$/, "drewBlackout", ["name"]],
  [/^(.+) drew Downgrade Building card!$/, "drewDowngrade", ["name"]],
  [/^(.+) drew Asset Shield card!$/, "drewShield", ["name"]],
  [/^(.+) got a Free World Tour Flight ticket!$/, "freeFlight", ["name"]],
  [/^A sudden typhoon swept (.+) to Lost Island!$/, "lostAtSea", ["name"]],
  [/^(.+) visited (.+) — power restored!$/, "powerRestored", ["name", "city"]],
  [/^(.+) protected (.+) with Energy Shield!$/, "shielded", ["name", "city"]],
  [/^(.+) demolished (.+)'s (.+)!$/, "demolished", ["name", "owner", "city"]],
  [/^Power cut in (.+) \(Rent = \$0\) for 3 laps past START!$/, "blackoutTriggered", ["city"]],
  [/^(.+) downgraded to Lv\.(\d+)!$/, "downgraded", ["city", "level"]],
];

export function useChanceText() {
  const t = useTranslations("play.monopoly.chance");
  const tr = t as unknown as (key: string, values?: Record<string, string>) => string;

  const title = useCallback(
    (line: string | null | undefined): string => {
      if (!line) return "";
      const key = TITLES[line.trim()];
      return key ? tr(`titles.${key}`) : line;
    },
    [tr],
  );

  const description = useCallback(
    (line: string | null | undefined): string => {
      if (!line) return "";
      const text = line.trim();
      const key = DESCRIPTIONS[text];
      if (key) return tr(`desc.${key}`);
      for (const [pattern, k, names] of PATTERNS) {
        const m = pattern.exec(text);
        if (m) return tr(`desc.${k}`, Object.fromEntries(names.map((name, i) => [name, m[i + 1]])));
      }
      return line;
    },
    [tr],
  );

  return { title, description };
}
