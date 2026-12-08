// Monopoly — what happens when a token lands on a board space.

import type { MonopolyGameState } from "../../types";
import { MONOPOLY_BOARD, getSaleValue } from "../../src/data/monopoly-board";
import type { GameIO } from "../../core/types";
import { mpLog, calculateRent, TAX_AMOUNTS } from "./rules";

/**
 * Resolve what happens when a player lands on a space.
 * Returns true if the player should be offered to buy (turn stays in 'action').
 */
export function resolveSpace(
  state: MonopolyGameState,
  player: typeof state.players[0],
  diceTotal: number,
  io: GameIO,
  roomId: string
): boolean {
  const space = MONOPOLY_BOARD[player.position];
  if (!space) return false;

  // World Tour (Space 24) — player stays here and flies next turn
  if (space.type === "world_tour") {
    mpLog(state, `✈️ ${player.username} arrived at World Tour! On their next turn, they can fly directly to any destination!`);
    return false;
  }

  // World Cup (Space 16) — host selection
  if (space.type === "world_cup") {
    if (player.ownedProperties.length > 0) {
      state.turnPhase = "world_cup";
      mpLog(
        state,
        `🏆 ${player.username} landed on World Cup! Select one of your properties on the board to host World Cup (2× Rent)!`
      );
      return true; // Stays in turn so player can select an on-board property
    } else {
      mpLog(
        state,
        `🏆 ${player.username} landed on World Cup but has no properties to host.`
      );
      return false; // Auto-pass
    }
  }

  // Lost Island / Jail (landing directly on space 8)
  if (space.type === "jail") {
    player.inJail = true;
    player.jailTurns = 0;
    player.doublesCount = 0;
    mpLog(state, `🏝️ ${player.username} landed on Lost Island and is now trapped!`);
    return false;
  }

  // Tax
  if (space.type === "tax") {
    const taxAmount = TAX_AMOUNTS[player.position] ?? 0;
    if (player.balance < taxAmount) {
      const totalAssetValue = player.ownedProperties.reduce((sum, idx) => {
        const sp = MONOPOLY_BOARD[idx];
        const hl = player.houseLevels[idx] ?? 0;
        return sum + getSaleValue(sp?.price ?? 0, hl);
      }, 0);

      if (player.balance + totalAssetValue >= taxAmount) {
        state.turnPhase = "debt";
        state.pendingDebt = {
          amount: taxAmount,
          creditorId: null,
          creditorName: "Bank",
          spaceName: space.name,
          type: "tax",
        };
        mpLog(state, `⚠️ ${player.username} owes $${taxAmount} in ${space.name} (has $${player.balance}). Sell properties to pay!`);
        return false;
      } else {
        player.balance = 0;
        player.isActive = false;
        player.ownedProperties = [];
        player.houseLevels = {};
        mpLog(state, `💀 ${player.username} cannot afford $${taxAmount} tax and went bankrupt!`);
        return false;
      }
    } else {
      player.balance -= taxAmount;
      mpLog(state, `💰 ${player.username} paid $${taxAmount} in ${space.name}.`);
      return false;
    }
  }

  // Chance space
  if (space.type === "chance") {
    if (!state.shieldedSpaces) state.shieldedSpaces = [];
    if (!state.blackoutSpaces) state.blackoutSpaces = [];

    const opponents = state.players.filter((p) => p.isActive && p.playerId !== player.playerId);
    const opponentProperties = opponents
      .flatMap((p) => p.ownedProperties)
      .filter((idx) => !state.shieldedSpaces?.includes(idx));
    const playerProperties = player.ownedProperties.filter((idx) => !state.shieldedSpaces?.includes(idx));

    // Weighted candidate pool prioritizing interactive gameplay
    const candidateCards: string[] = [];

    // If opponents have unshielded properties, heavily feature attack cards
    if (opponentProperties.length > 0) {
      candidateCards.push("demolish", "demolish", "blackout", "blackout");
      const hasHouses = opponents.some((o) =>
        opponentProperties.some((idx) => (o.houseLevels[idx] ?? 0) > 0)
      );
      if (hasHouses) {
        candidateCards.push("downgrade", "downgrade");
      }
    }

    // If player has unshielded properties, feature defense shield
    if (playerProperties.length > 0) {
      candidateCards.push("shield", "shield", "shield");
    }

    // Always include flight, jail, and cash cards
    candidateCards.push(
      "flight",
      "jail",
      "dividend",
      "lottery",
      "inheritance",
      "consultancy",
      "medical",
      "speeding",
      "renovation"
    );
    if (!player.inJail) {
      candidateCards.push("jail");
    }

    const chosenCard = candidateCards[Math.floor(Math.random() * candidateCards.length)];

    if (chosenCard === "demolish") {
      const targetable = opponents
        .flatMap((p) => p.ownedProperties)
        .filter((idx) => !state.shieldedSpaces?.includes(idx));

      if (targetable.length > 0) {
        state.turnPhase = "chance_target";
        state.pendingChanceTarget = {
          type: "demolish",
          title: "DEMOLISH CITY",
          description: "Click an opponent's highlighted city on the board to demolish it!",
        };
        state.lastChanceEvent = {
          title: "DEMOLISH CARD!",
          description: `${player.username} drew Demolish City card!`,
          icon: "bomb",
          timestamp: Date.now(),
        };
        mpLog(state, `❓💣 ${player.username} drew Demolish City card! Choosing a target...`);
        return false;
      } else {
        player.balance += 200;
        state.lastChanceEvent = {
          title: "DEMOLISH BONUS",
          description: `No opponent cities to demolish — collected $200 bonus!`,
          icon: "coins",
          timestamp: Date.now(),
        };
        mpLog(state, `❓💣 ${player.username} drew Demolish City card (No valid targets — received $200 bonus).`);
        return false;
      }
    }

    if (chosenCard === "blackout") {
      const targetable = opponents
        .flatMap((p) => p.ownedProperties)
        .filter((idx) => !state.shieldedSpaces?.includes(idx) && !state.blackoutSpaces?.includes(idx));

      if (targetable.length > 0) {
        state.turnPhase = "chance_target";
        state.pendingChanceTarget = {
          type: "blackout",
          title: "CITY BLACKOUT",
          description: "Click an opponent's city to cut power (Rent becomes $0 for 3 laps)!",
        };
        state.lastChanceEvent = {
          title: "BLACKOUT CARD!",
          description: `${player.username} drew City Blackout card!`,
          icon: "bolt",
          timestamp: Date.now(),
        };
        mpLog(state, `❓⚡ ${player.username} drew City Blackout card! Choosing a target...`);
        return false;
      } else {
        player.balance += 150;
        state.lastChanceEvent = {
          title: "BLACKOUT BONUS",
          description: `No opponent cities for blackout — collected $150 bonus!`,
          icon: "coins",
          timestamp: Date.now(),
        };
        mpLog(state, `❓⚡ ${player.username} drew City Blackout card (No valid targets — received $150 bonus).`);
        return false;
      }
    }

    if (chosenCard === "downgrade") {
      const targetable = opponents
        .flatMap((p) => p.ownedProperties)
        .filter((idx) => {
          const owner = opponents.find((o) => o.ownedProperties.includes(idx));
          const lvl = owner?.houseLevels[idx] ?? 0;
          return lvl > 0 && !state.shieldedSpaces?.includes(idx);
        });

      if (targetable.length > 0) {
        state.turnPhase = "chance_target";
        state.pendingChanceTarget = {
          type: "downgrade",
          title: "DOWNGRADE BUILDING",
          description: "Click an opponent's city with houses to downgrade by 1 level!",
        };
        state.lastChanceEvent = {
          title: "DOWNGRADE CARD!",
          description: `${player.username} drew Downgrade Building card!`,
          icon: "hammer",
          timestamp: Date.now(),
        };
        mpLog(state, `❓🔨 ${player.username} drew Downgrade Building card! Choosing a target...`);
        return false;
      } else {
        player.balance += 150;
        state.lastChanceEvent = {
          title: "DOWNGRADE BONUS",
          description: `No opponent buildings to downgrade — collected $150 bonus!`,
          icon: "coins",
          timestamp: Date.now(),
        };
        mpLog(state, `❓🔨 ${player.username} drew Downgrade Building card (No valid targets — received $150 bonus).`);
        return false;
      }
    }

    if (chosenCard === "shield") {
      const targetable = player.ownedProperties.filter((idx) => !state.shieldedSpaces?.includes(idx));

      if (targetable.length > 0) {
        state.turnPhase = "chance_target";
        state.pendingChanceTarget = {
          type: "shield",
          title: "ASSET SHIELD",
          description: "Click 1 of your cities to protect with an Energy Shield!",
        };
        state.lastChanceEvent = {
          title: "ASSET SHIELD CARD!",
          description: `${player.username} drew Asset Shield card!`,
          icon: "shield",
          timestamp: Date.now(),
        };
        mpLog(state, `❓🛡️ ${player.username} drew Asset Shield card! Choosing a city to protect...`);
        return false;
      } else {
        player.balance += 200;
        state.lastChanceEvent = {
          title: "SHIELD BONUS",
          description: `No owned cities to shield — collected $200 bonus!`,
          icon: "coins",
          timestamp: Date.now(),
        };
        mpLog(state, `❓🛡️ ${player.username} drew Asset Shield card (No owned cities — received $200 bonus).`);
        return false;
      }
    }

    if (chosenCard === "flight") {
      player.position = 24; // World Tour
      state.turnPhase = "world_tour";
      state.lastChanceEvent = {
        title: "FREE FLIGHT TICKET!",
        description: `${player.username} got a Free World Tour Flight ticket!`,
        icon: "plane",
        timestamp: Date.now(),
      };
      mpLog(state, `❓✈️ ${player.username} drew Free Flight Ticket — warped to World Tour!`);
      return false;
    }

    if (chosenCard === "jail") {
      player.position = 8;
      player.inJail = true;
      player.jailTurns = 0;
      player.doublesCount = 0;
      state.lastChanceEvent = {
        title: "LOST AT SEA!",
        description: `A sudden typhoon swept ${player.username} to Lost Island!`,
        icon: "island",
        timestamp: Date.now(),
      };
      mpLog(state, `❓🏝️ ${player.username} drew Lost at Sea — sent to Lost Island!`);
      return false;
    }

    // Cash events
    const cashEventsMap: Record<string, { title: string; desc: string; icon: string; amount: number }> = {
      dividend: { title: "TECH STOCK DIVIDEND", desc: "Overseas tech stocks skyrocketed! Collect $200", icon: "coins", amount: 200 },
      lottery: { title: "GRAND LOTTERY", desc: "Won the mega lottery jackpot! Collect $300", icon: "trophy", amount: 300 },
      inheritance: { title: "FAMILY INHERITANCE", desc: "Received an inheritance from abroad! Collect $250", icon: "gift", amount: 250 },
      consultancy: { title: "CONSULTANCY DEAL", desc: "Signed a corporate advising contract! Collect $150", icon: "briefcase", amount: 150 },
      medical: { title: "MEDICAL & CLINIC BILLS", desc: "Emergency dental and health checkup fees. Pay $150", icon: "medical", amount: -150 },
      speeding: { title: "SPEEDING TICKET", desc: "Caught speeding in a sports car. Pay $100", icon: "car", amount: -100 },
      renovation: { title: "CITY RENOVATION TAX", desc: "Municipal street & infrastructure fee. Pay $120", icon: "wrench", amount: -120 },
    };

    const cashEv = cashEventsMap[chosenCard] || { title: "SURPRISE BONUS", desc: "Collect $100", icon: "coins", amount: 100 };
    state.lastChanceEvent = {
      title: cashEv.title,
      description: cashEv.desc,
      icon: cashEv.icon,
      timestamp: Date.now(),
    };
    mpLog(state, `❓ ${player.username}: ${cashEv.title} — ${cashEv.desc}`);

    if (cashEv.amount < 0) {
      const penalty = Math.abs(cashEv.amount);
      if (player.balance < penalty) {
        const totalAssetValue = player.ownedProperties.reduce((sum, idx) => {
          const sp = MONOPOLY_BOARD[idx];
          const hl = player.houseLevels[idx] ?? 0;
          return sum + getSaleValue(sp?.price ?? 0, hl);
        }, 0);

        if (player.balance + totalAssetValue >= penalty) {
          state.turnPhase = "debt";
          state.pendingDebt = {
            amount: penalty,
            creditorId: null,
            creditorName: "Bank",
            spaceName: "Chance Card Fine",
            type: "fine",
          };
          mpLog(state, `⚠️ ${player.username} owes $${penalty} for fine (has $${player.balance}). Sell properties to pay!`);
          return false;
        } else {
          player.balance = 0;
          player.isActive = false;
          player.ownedProperties = [];
          player.houseLevels = {};
          mpLog(state, `💀 ${player.username} went bankrupt!`);
          return false;
        }
      } else {
        player.balance -= penalty;
      }
    } else {
      player.balance += cashEv.amount;
    }
    return false;
  }

  // Purchasable space (property, beach)
  if (space.type === "property" || space.type === "beach") {
    // Check if owned by anyone
    const owner = state.players.find((p) =>
      p.isActive && p.ownedProperties.includes(player.position)
    );

    if (owner && owner.playerId !== player.playerId) {
      // Pay rent to owner
      const rent = calculateRent(player.position, state, diceTotal);
      const houseLevel = owner.houseLevels[player.position] ?? 0;
      const levelStr = houseLevel > 0 ? ` (Lv.${houseLevel})` : "";

      if (player.balance < rent) {
        const totalAssetValue = player.ownedProperties.reduce((sum, idx) => {
          const sp = MONOPOLY_BOARD[idx];
          const hl = player.houseLevels[idx] ?? 0;
          return sum + getSaleValue(sp?.price ?? 0, hl);
        }, 0);

        if (player.balance + totalAssetValue >= rent) {
          state.turnPhase = "debt";
          state.pendingDebt = {
            amount: rent,
            creditorId: owner.playerId,
            creditorName: owner.username,
            spaceName: space.name,
            type: "rent",
          };
          mpLog(state, `⚠️ ${player.username} owes $${rent} rent to ${owner.username} for ${space.name}${levelStr} (has $${player.balance}). Sell properties to pay!`);
          return false;
        } else {
          // Bankrupt even after total liquidation
          owner.balance += player.balance;
          player.balance = 0;
          player.isActive = false;
          if (state.blackoutSpaces) {
            state.blackoutSpaces = state.blackoutSpaces.filter((idx) => !player.ownedProperties.includes(idx));
          }
          if (state.blackoutRemainingLaps) {
            player.ownedProperties.forEach((idx) => delete state.blackoutRemainingLaps![idx]);
          }
          if (state.shieldedSpaces) {
            state.shieldedSpaces = state.shieldedSpaces.filter((idx) => !player.ownedProperties.includes(idx));
          }
          player.ownedProperties = [];
          player.houseLevels = {};
          mpLog(state, `💀 ${player.username} cannot afford $${rent} rent and went bankrupt! All remaining cash given to ${owner.username}.`);
          return false;
        }
      } else {
        player.balance -= rent;
        owner.balance += rent;
        mpLog(state, `💸 ${player.username} paid $${rent} rent to ${owner.username} for ${space.name}${levelStr}.`);
        return false;
      }
    }

    if (owner && owner.playerId === player.playerId) {
      // Landing on own property — restore power if in blackout
      if (state.blackoutSpaces && state.blackoutSpaces.includes(player.position)) {
        state.blackoutSpaces = state.blackoutSpaces.filter((idx) => idx !== player.position);
        if (state.blackoutRemainingLaps) {
          delete state.blackoutRemainingLaps[player.position];
        }
        mpLog(state, `💡 Power restored in ${space.name}! Rent is active again.`);
        state.lastChanceEvent = {
          title: "POWER RESTORED!",
          description: `${player.username} visited ${space.name} — power restored!`,
          icon: "bulb",
          timestamp: Date.now(),
        };
      }

      // Landing on own property — offer upgrade if possible
      const currentLevel = owner.houseLevels[player.position] ?? 0;
      if (space.type === "property" && currentLevel < 4 && space.rentScale) {
        // Will be offered upgrade via "action" phase
        return true; // triggers action phase
      }
      return false;
    }

    if (!owner && space.price) {
      // Unowned — offer to buy
      return true;
    }

    // No price — nothing happens
    return false;
  }

  // GO, Free Parking — nothing special
  return false;
}
