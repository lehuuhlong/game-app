// Monopoly — socket events (dice, buying, upgrades, selling, debt, World Tour, World Cup, Chance).

import { MONOPOLY_BOARD, getSaleValue } from "../../src/data/monopoly-board";
import type { GameIO, GameSocket } from "../../core/types";
import { rooms, clearRoomStartTimer } from "../../core/rooms";
import type { GameEventContext } from "../types";
import { mpStates, createInitialMonopolyState, MONOPOLY_MIN_PLAYERS } from "./state";
import {
  mpLog,
  advanceMonopolyTurn,
  handlePlayerPassedStart,
  checkAndNotifyMonopolyCompleted,
  armMonopolyTurnTimer,
  resetMonopolyTurnClock,
  isWorldTourTargetValid,
} from "./rules";
import { resolveSpace } from "./resolveSpace";
import { beginSignedMatch } from "../../core/matchSignature";

export function registerMonopolyEvents(socket: GameSocket, io: GameIO, ctx: GameEventContext) {
  // ── Monopoly: manual start (host triggers when 2-4 players are in) ─
  socket.on("mp_start_game", ({ roomId }) => {
    const room = rooms.get(roomId);
    if (!room || room.gameType !== "monopoly" || room.status !== "waiting") return;

    if (room.players.length < MONOPOLY_MIN_PLAYERS) {
      socket.emit("error", { message: `Need at least ${MONOPOLY_MIN_PLAYERS} players to start.` });
      return;
    }

    // Only the first player (host) can start
    if (room.players[0].socketId !== socket.id) {
      socket.emit("error", { message: "Only the host can start the game." });
      return;
    }

    room.status = "playing";
    clearRoomStartTimer(roomId);
    const gameState = createInitialMonopolyState(
      room.players.map((p) => ({ id: p.id, username: p.username }))
    );
    mpStates.set(roomId, gameState);
    beginSignedMatch(room);
    resetMonopolyTurnClock(roomId);
    armMonopolyTurnTimer(room, gameState, io);
    io.to(roomId).emit("mp_game_started", { room, gameState });
    ctx.broadcastLobbies();
    console.log(`🎩 Monopoly started in room ${roomId} with ${room.players.length} players`);
  });

  socket.on("mp_roll_dice", ({ roomId }) => {
    const room = rooms.get(roomId);
    const state = mpStates.get(roomId);
    if (!room || !state || room.status !== "playing" || room.gameType !== "monopoly") return;

    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player) return;

    const mpPlayer = state.players.find((p) => p.playerId === player.id);
    if (!mpPlayer || !mpPlayer.isActive) return;

    if (player.id !== state.currentTurnPlayerId || state.turnPhase !== "roll") {
      socket.emit("error", { message: "Not your turn or can't roll now." });
      return;
    }

    // Roll 2 dice
    const die1 = Math.floor(Math.random() * 6) + 1;
    const die2 = Math.floor(Math.random() * 6) + 1;
    const diceTotal = die1 + die2;
    const isDoubles = die1 === die2;

    state.lastDice = [die1, die2];
    state.rollCount = (state.rollCount || 0) + 1;
    mpLog(state, `🎲 ${mpPlayer.username} rolled ${die1} + ${die2} = ${diceTotal}${isDoubles ? " (Doubles!)" : ""}`);

    io.to(roomId).emit("mp_dice_rolled", {
      playerId: player.id,
      username: mpPlayer.username,
      dice: [die1, die2],
      diceTotal,
      isDoubles,
    });

    // ── Jail logic ──────────────────────────────────────────────
    if (mpPlayer.inJail) {
      if (isDoubles) {
        mpPlayer.inJail = false;
        mpPlayer.jailTurns = 0;
        mpPlayer.doublesCount = 0;
        mpLog(state, `🔓 ${mpPlayer.username} rolled doubles and escaped Lost Island!`);
      } else {
        mpPlayer.jailTurns++;
        if (mpPlayer.jailTurns >= 3) {
          // Must pay $100 bail after 3 failed turns
          if (mpPlayer.balance >= 100) {
            mpPlayer.balance -= 100;
            mpPlayer.inJail = false;
            mpPlayer.jailTurns = 0;
            mpPlayer.doublesCount = 0;
            mpLog(state, `💵 ${mpPlayer.username} paid $100 bail after 3 turns on Lost Island.`);
          } else {
            const totalAssetValue = mpPlayer.ownedProperties.reduce((sum, idx) => {
              const sp = MONOPOLY_BOARD[idx];
              const hl = mpPlayer.houseLevels[idx] ?? 0;
              return sum + getSaleValue(sp?.price ?? 0, hl);
            }, 0);

            if (mpPlayer.balance + totalAssetValue >= 100) {
              mpPlayer.inJail = false;
              mpPlayer.jailTurns = 0;
              mpPlayer.doublesCount = 0;
              state.turnPhase = "debt";
              state.pendingDebt = {
                amount: 100,
                creditorId: null,
                creditorName: "Bank",
                spaceName: "Lost Island Bail",
                type: "fine",
              };
              mpLog(state, `⚠️ ${mpPlayer.username} owes $100 bail on Lost Island (has $${mpPlayer.balance}). Sell properties to pay!`);
              io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
              return;
            } else {
              mpPlayer.balance = 0;
              mpPlayer.isActive = false;
              mpPlayer.ownedProperties = [];
              mpPlayer.houseLevels = {};
              mpLog(state, `💀 ${mpPlayer.username} cannot afford $100 bail on Lost Island and went bankrupt!`);
              advanceMonopolyTurn(state, player.id, room, io, roomId);
              return;
            }
          }
        } else {
          mpLog(state, `🔒 ${mpPlayer.username} is still trapped on Lost Island (turn ${mpPlayer.jailTurns}/3).`);
          advanceMonopolyTurn(state, player.id, room, io, roomId);
          return;
        }
      }
    } else {
      // Not in jail — track doubles
      if (isDoubles) {
        mpPlayer.doublesCount++;
        if (mpPlayer.doublesCount >= 3) {
          // 3 doubles in a row → go to Lost Island
          mpPlayer.position = 8;
          mpPlayer.inJail = true;
          mpPlayer.jailTurns = 0;
          mpPlayer.doublesCount = 0;
          mpLog(state, `🏝️ ${mpPlayer.username} rolled 3 doubles in a row — sent to Lost Island!`);
          advanceMonopolyTurn(state, player.id, room, io, roomId);
          return;
        }
      } else {
        mpPlayer.doublesCount = 0;
      }
    }

    // ── Move player ─────────────────────────────────────────────
    const oldPosition = mpPlayer.position;
    mpPlayer.position = (mpPlayer.position + diceTotal) % MONOPOLY_BOARD.length;

    // Check if passed or landed on START
    if (mpPlayer.position < oldPosition && mpPlayer.position !== 0) {
      mpPlayer.balance += 250;
      mpLog(state, `💵 ${mpPlayer.username} passed START — collected $250!`);
      handlePlayerPassedStart(state, mpPlayer);
    } else if (mpPlayer.position === 0 && oldPosition !== 0) {
      mpPlayer.balance += 250;
      mpLog(state, `💵 ${mpPlayer.username} landed on START — collected $250!`);
      handlePlayerPassedStart(state, mpPlayer);
    }

    const landedSpace = MONOPOLY_BOARD[mpPlayer.position];
    mpLog(state, `📍 ${mpPlayer.username} landed on ${landedSpace?.name || "unknown"}.`);

    // ── Resolve the space ───────────────────────────────────────
    const shouldOfferBuy = resolveSpace(state, mpPlayer, diceTotal, io, roomId);

    // Check if player went bankrupt from space resolution
    if (!mpPlayer.isActive) {
      advanceMonopolyTurn(state, player.id, room, io, roomId);
      return;
    }

    // Check if player was placed into debt resolution phase
    if (state.pendingDebt || (state.turnPhase as string) === "debt") {
      io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
      return;
    }

    // Check if player entered World Cup hosting phase
    if ((state.turnPhase as string) === "world_cup") {
      io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
      return;
    }

    // Check if player entered Chance Target selection phase
    if ((state.turnPhase as string) === "chance_target") {
      io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
      return;
    }

    // Check if player entered World Tour phase (e.g. from Flight ticket chance card)
    if ((state.turnPhase as string) === "world_tour") {
      io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
      return;
    }

    if (shouldOfferBuy) {
      const space = MONOPOLY_BOARD[mpPlayer.position];
      const isOwnProperty = mpPlayer.ownedProperties.includes(mpPlayer.position);

      if (isOwnProperty && space.type === "property") {
        // Track visit count for own property
        mpPlayer.visitCounts = mpPlayer.visitCounts || {};
        mpPlayer.visitCounts[mpPlayer.position] = (mpPlayer.visitCounts[mpPlayer.position] || 0) + 1;
        const visitCount = mpPlayer.visitCounts[mpPlayer.position];

        const currentLevel = mpPlayer.houseLevels[mpPlayer.position] ?? 0;
        const maxLevel = visitCount >= 2 ? 4 : 3;
        const upgradeCostPerLevel = Math.floor((space.price ?? 0) * 0.5);

        // If property is already at max allowed level for this visit, auto-skip
        if (currentLevel >= maxLevel) {
          if (isDoubles && !mpPlayer.inJail) {
            state.turnPhase = "roll";
            mpLog(state, `🎲 ${mpPlayer.username} rolled doubles — roll again!`);
            io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
          } else {
            advanceMonopolyTurn(state, player.id, room, io, roomId);
          }
          return;
        }

        // Check if player can afford at least 1 more level
        const minCost = upgradeCostPerLevel;
        if (mpPlayer.balance < minCost) {
          mpLog(
            state,
            `⚠️ ${mpPlayer.username} landed on ${space.name} but cannot afford to build (needs $${minCost}, has $${mpPlayer.balance}). Turn skipped.`
          );
          if (isDoubles && !mpPlayer.inJail) {
            state.turnPhase = "roll";
            mpLog(state, `🎲 ${mpPlayer.username} rolled doubles — roll again!`);
            io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
          } else {
            advanceMonopolyTurn(state, player.id, room, io, roomId);
          }
          return;
        }

        // Player can afford building - calculate costs for levels 1..4
        const costs = [1, 2, 3, 4].map((lvl) => {
          if (lvl <= currentLevel) return 0;
          return (lvl - currentLevel) * upgradeCostPerLevel;
        });

        state.turnPhase = "action";
        io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
        io.to(socket.id).emit("mp_offer_upgrade", {
          spaceIndex: mpPlayer.position,
          spaceName: space.name,
          currentLevel,
          upgradeCost: upgradeCostPerLevel,
          maxLevel,
          costs,
        });
      } else if (space.type === "property") {
        // Unowned property — can buy and build immediately Lv.1 to Lv.3 on 1st visit
        const upgradeCostPerLevel = Math.floor((space.price ?? 0) * 0.5);

        if (mpPlayer.balance < (space.price ?? 0)) {
          mpLog(
            state,
            `⚠️ ${mpPlayer.username} landed on ${space.name} but cannot afford to buy ($${space.price}). Turn skipped.`
          );
          if (isDoubles && !mpPlayer.inJail) {
            state.turnPhase = "roll";
            mpLog(state, `🎲 ${mpPlayer.username} rolled doubles — roll again!`);
            io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
          } else {
            advanceMonopolyTurn(state, player.id, room, io, roomId);
          }
          return;
        }

        // Costs for buying & building Lv.1, Lv.2, Lv.3 directly on first visit
        const costs = [
          (space.price ?? 0) + upgradeCostPerLevel,
          (space.price ?? 0) + 2 * upgradeCostPerLevel,
          (space.price ?? 0) + 3 * upgradeCostPerLevel,
          0, // Lv.4 locked until 2nd visit
        ];

        state.turnPhase = "action";
        io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
        io.to(socket.id).emit("mp_offer_upgrade", {
          spaceIndex: mpPlayer.position,
          spaceName: space.name,
          currentLevel: 0,
          upgradeCost: upgradeCostPerLevel,
          maxLevel: 3,
          costs,
        });
      } else {
        // Railroad
        if (mpPlayer.balance < (space.price ?? 0)) {
          mpLog(
            state,
            `⚠️ ${mpPlayer.username} landed on ${space.name} but cannot afford to buy ($${space.price}). Turn skipped.`
          );
          if (isDoubles && !mpPlayer.inJail) {
            state.turnPhase = "roll";
            mpLog(state, `🎲 ${mpPlayer.username} rolled doubles — roll again!`);
            io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
          } else {
            advanceMonopolyTurn(state, player.id, room, io, roomId);
          }
          return;
        }

        state.turnPhase = "action";
        io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
        io.to(socket.id).emit("mp_offer_buy", {
          spaceIndex: mpPlayer.position,
          spaceName: space.name,
          price: space.price!,
        });
      }
    } else {
      // No action needed — auto-advance turn
      if (isDoubles && !mpPlayer.inJail) {
        state.turnPhase = "roll";
        mpLog(state, `🎲 ${mpPlayer.username} rolled doubles — roll again!`);
        io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
      } else {
        advanceMonopolyTurn(state, player.id, room, io, roomId);
      }
    }
  });

  socket.on("mp_buy_property", ({ roomId }) => {
    const room = rooms.get(roomId);
    const state = mpStates.get(roomId);
    if (!room || !state || room.status !== "playing" || room.gameType !== "monopoly") return;

    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player) return;

    const mpPlayer = state.players.find((p) => p.playerId === player.id);
    if (!mpPlayer || !mpPlayer.isActive) return;

    if (player.id !== state.currentTurnPlayerId || state.turnPhase !== "action") {
      socket.emit("error", { message: "Can't buy right now." });
      return;
    }

    const space = MONOPOLY_BOARD[mpPlayer.position];
    if (!space || !space.price) {
      socket.emit("error", { message: "This space cannot be purchased." });
      return;
    }

    // Check if already owned
    const isOwned = state.players.some((p) =>
      p.isActive && p.ownedProperties.includes(mpPlayer.position)
    );
    if (isOwned) {
      socket.emit("error", { message: "This property is already owned." });
      return;
    }

    if (mpPlayer.balance < space.price) {
      mpLog(state, `⚠️ ${mpPlayer.username} cannot afford ${space.name} ($${space.price}).`);
      io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
      socket.emit("error", { message: `Not enough money. You need $${space.price} but only have $${mpPlayer.balance}.` });
      return;
    }

    // Buy it
    mpPlayer.balance -= space.price;
    mpPlayer.ownedProperties.push(mpPlayer.position);
    mpPlayer.houseLevels[mpPlayer.position] = 0;
    mpPlayer.visitCounts = mpPlayer.visitCounts || {};
    mpPlayer.visitCounts[mpPlayer.position] = 1;
    mpLog(state, `🏠 ${mpPlayer.username} bought ${space.name} for $${space.price}.`);

    // Check if this purchase completed a full color monopoly
    checkAndNotifyMonopolyCompleted(state, mpPlayer, mpPlayer.position, io, roomId);

    // If doubles were rolled, allow rolling again
    if (mpPlayer.doublesCount > 0 && !mpPlayer.inJail) {
      state.turnPhase = "roll";
      mpLog(state, `🎲 ${mpPlayer.username} rolled doubles — roll again!`);
      io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
    } else {
      advanceMonopolyTurn(state, player.id, room, io, roomId);
    }
  });

  socket.on("mp_end_turn", ({ roomId }) => {
    const room = rooms.get(roomId);
    const state = mpStates.get(roomId);
    if (!room || !state || room.status !== "playing" || room.gameType !== "monopoly") return;

    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player) return;

    if (player.id !== state.currentTurnPlayerId) {
      socket.emit("error", { message: "Not your turn." });
      return;
    }

    // Allow ending turn from 'action' (decline to buy/upgrade) phase
    if (state.turnPhase !== "action") {
      socket.emit("error", { message: "No action to skip." });
      return;
    }

    const mpPlayer = state.players.find((p) => p.playerId === player.id);

    // Handle declining purchase/upgrade during 'action' phase
    if (mpPlayer && mpPlayer.doublesCount > 0 && !mpPlayer.inJail) {
      state.turnPhase = "roll";
      mpLog(state, `🎲 ${mpPlayer.username} declined and rolled doubles — roll again!`);
      io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
      return;
    }

    advanceMonopolyTurn(state, player.id, room, io, roomId);
  });

  // ── Monopoly: upgrade property (build house/hotel) ───────────
  socket.on("mp_upgrade_property", ({ roomId, targetLevel }) => {
    const room = rooms.get(roomId);
    const state = mpStates.get(roomId);
    if (!room || !state || room.status !== "playing" || room.gameType !== "monopoly") return;

    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player) return;

    const mpPlayer = state.players.find((p) => p.playerId === player.id);
    if (!mpPlayer || !mpPlayer.isActive) return;

    if (player.id !== state.currentTurnPlayerId || state.turnPhase !== "action") {
      socket.emit("error", { message: "Can't upgrade right now." });
      return;
    }

    const space = MONOPOLY_BOARD[mpPlayer.position];
    if (!space || space.type !== "property" || !space.price) {
      socket.emit("error", { message: "This space cannot be upgraded." });
      return;
    }

    const isOwnProperty = mpPlayer.ownedProperties.includes(mpPlayer.position);
    const isUnowned = !state.players.some((p) =>
      p.isActive && p.ownedProperties.includes(mpPlayer.position)
    );

    if (!isOwnProperty && !isUnowned) {
      socket.emit("error", { message: "This property is already owned by someone else." });
      return;
    }

    const currentLevel = isOwnProperty ? (mpPlayer.houseLevels[mpPlayer.position] ?? 0) : 0;
    const visitCount = isOwnProperty ? (mpPlayer.visitCounts?.[mpPlayer.position] ?? 1) : 1;
    const maxLevel = visitCount >= 2 ? 4 : 3;

    // A level that is not a whole number (0.5, NaN, "2") would corrupt balances
    if (targetLevel !== undefined && !Number.isInteger(targetLevel)) {
      socket.emit("error", { message: "Invalid build level." });
      return;
    }
    const requestedLevel: number = targetLevel ?? currentLevel + 1;

    if (requestedLevel <= currentLevel || requestedLevel > maxLevel || requestedLevel > 4) {
      socket.emit("error", { message: `Invalid build level. Maximum allowed is Level ${maxLevel}.` });
      return;
    }

    const upgradeCostPerLevel = Math.floor(space.price * 0.5);
    let totalCost = 0;

    if (isOwnProperty) {
      const levelsToAdd = requestedLevel - currentLevel;
      totalCost = levelsToAdd * upgradeCostPerLevel;
    } else {
      // Unowned first purchase + build
      totalCost = space.price + requestedLevel * upgradeCostPerLevel;
    }

    if (mpPlayer.balance < totalCost) {
      mpLog(state, `⚠️ ${mpPlayer.username} cannot afford to build Lv.${requestedLevel} on ${space.name} ($${totalCost}).`);
      io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
      socket.emit("error", { message: `Not enough money. Need $${totalCost} but have $${mpPlayer.balance}.` });
      return;
    }

    // Upgrade it
    mpPlayer.balance -= totalCost;
    if (!isOwnProperty) {
      mpPlayer.ownedProperties.push(mpPlayer.position);
      mpPlayer.visitCounts = mpPlayer.visitCounts || {};
      mpPlayer.visitCounts[mpPlayer.position] = 1;
    }
    mpPlayer.houseLevels[mpPlayer.position] = requestedLevel;
    const levelName = requestedLevel === 4 ? "Hotel 🏨" : `House Lv.${requestedLevel} 🏠`;
    const actionText = isOwnProperty ? `upgraded to ${levelName}` : `bought and built ${levelName}`;
    mpLog(state, `🏗️ ${mpPlayer.username} ${actionText} on ${space.name} for $${totalCost}.`);

    // Check if this purchase completed a full color monopoly
    checkAndNotifyMonopolyCompleted(state, mpPlayer, mpPlayer.position, io, roomId);

    // After upgrade, auto-advance
    if (mpPlayer.doublesCount > 0 && !mpPlayer.inJail) {
      state.turnPhase = "roll";
      mpLog(state, `🎲 ${mpPlayer.username} rolled doubles — roll again!`);
      io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
    } else {
      advanceMonopolyTurn(state, player.id, room, io, roomId);
    }
  });

  // ── Sell Property (Voluntary or during debt at 80% value) ──
  socket.on("mp_sell_property", ({ roomId, spaceIndex }) => {
    const room = rooms.get(roomId);
    if (!room || room.status !== "playing") return;
    const state = mpStates.get(roomId);
    if (!state) return;

    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player) return;

    const mpPlayer = state.players.find((p) => p.playerId === player.id);
    if (!mpPlayer || !mpPlayer.isActive) return;

    // Must be player's turn or resolving debt
    if (player.id !== state.currentTurnPlayerId) {
      socket.emit("error", { message: "Can only sell properties on your turn." });
      return;
    }

    if (!Number.isInteger(spaceIndex) || !mpPlayer.ownedProperties.includes(spaceIndex)) {
      socket.emit("error", { message: "You do not own this property." });
      return;
    }

    const space = MONOPOLY_BOARD[spaceIndex];
    if (!space || !space.price) {
      socket.emit("error", { message: "Invalid property to sell." });
      return;
    }

    const houseLevel = mpPlayer.houseLevels[spaceIndex] ?? 0;
    const saleValue = getSaleValue(space.price, houseLevel);

    // Perform sale: credit 80% price back to player
    mpPlayer.balance += saleValue;
    mpPlayer.ownedProperties = mpPlayer.ownedProperties.filter((idx) => idx !== spaceIndex);
    delete mpPlayer.houseLevels[spaceIndex];
    if (mpPlayer.visitCounts) {
      delete mpPlayer.visitCounts[spaceIndex];
    }
    if (space.colorGroup && mpPlayer.celebratedMonopolies) {
      mpPlayer.celebratedMonopolies = mpPlayer.celebratedMonopolies.filter((g) => g !== space.colorGroup);
    }
    if (state.worldCupSpaceIndex === spaceIndex) {
      state.worldCupSpaceIndex = null;
      mpLog(state, `🏆 World Cup host property ${space.name} was sold. World Cup host status cleared.`);
    }
    if (state.blackoutSpaces) {
      state.blackoutSpaces = state.blackoutSpaces.filter((idx) => idx !== spaceIndex);
    }
    if (state.blackoutRemainingLaps) {
      delete state.blackoutRemainingLaps[spaceIndex];
    }
    if (state.shieldedSpaces) {
      state.shieldedSpaces = state.shieldedSpaces.filter((idx) => idx !== spaceIndex);
    }

    const levelStr = houseLevel > 0 ? ` (Lv.${houseLevel})` : "";
    mpLog(state, `🏷️ ${mpPlayer.username} sold ${space.name}${levelStr} for $${saleValue}.`);

    // If player is in debt phase and now has no properties left and cannot afford the debt -> auto-bankrupt
    if (
      state.turnPhase === "debt" &&
      state.pendingDebt &&
      mpPlayer.ownedProperties.length === 0 &&
      mpPlayer.balance < state.pendingDebt.amount
    ) {
      const debt = state.pendingDebt;
      if (debt.creditorId) {
        const creditor = state.players.find((p) => p.playerId === debt.creditorId);
        if (creditor) {
          creditor.balance += mpPlayer.balance;
        }
      }
      mpPlayer.balance = 0;
      mpPlayer.isActive = false;
      mpPlayer.ownedProperties = [];
      mpPlayer.houseLevels = {};
      state.pendingDebt = null;
      mpLog(state, `💀 ${mpPlayer.username} sold all properties but still cannot pay $${debt.amount} ${debt.type} debt and went bankrupt!`);
      advanceMonopolyTurn(state, player.id, room, io, roomId);
      return;
    }

    io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
  });

  // ── Pay Debt (Once balance >= debt amount) ──
  socket.on("mp_pay_debt", ({ roomId }) => {
    const room = rooms.get(roomId);
    if (!room || room.status !== "playing") return;
    const state = mpStates.get(roomId);
    if (!state || state.turnPhase !== "debt" || !state.pendingDebt) return;

    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player || player.id !== state.currentTurnPlayerId) return;

    const mpPlayer = state.players.find((p) => p.playerId === player.id);
    if (!mpPlayer || !mpPlayer.isActive) return;

    const debt = state.pendingDebt;
    if (mpPlayer.balance < debt.amount) {
      socket.emit("error", { message: `Not enough money to pay debt. Need $${debt.amount}, have $${mpPlayer.balance}. Sell more properties!` });
      return;
    }

    // Pay the debt
    mpPlayer.balance -= debt.amount;
    if (debt.creditorId) {
      const creditor = state.players.find((p) => p.playerId === debt.creditorId);
      if (creditor) {
        creditor.balance += debt.amount;
      }
    }

    mpLog(state, `💵 ${mpPlayer.username} paid $${debt.amount} ${debt.type} for ${debt.spaceName}.`);
    state.pendingDebt = null;

    // Pass or continue turn
    advanceMonopolyTurn(state, player.id, room, io, roomId);
  });

  // ── Declare Bankruptcy (Concede debt when unable/unwilling to pay) ──
  socket.on("mp_declare_bankruptcy", ({ roomId }) => {
    const room = rooms.get(roomId);
    if (!room || room.status !== "playing") return;
    const state = mpStates.get(roomId);
    if (!state || state.turnPhase !== "debt" || !state.pendingDebt) return;

    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player || player.id !== state.currentTurnPlayerId) return;

    const mpPlayer = state.players.find((p) => p.playerId === player.id);
    if (!mpPlayer || !mpPlayer.isActive) return;

    const debt = state.pendingDebt;
    if (debt.creditorId) {
      const creditor = state.players.find((p) => p.playerId === debt.creditorId);
      if (creditor) {
        creditor.balance += mpPlayer.balance;
      }
    }

    if (state.worldCupSpaceIndex != null && mpPlayer.ownedProperties.includes(state.worldCupSpaceIndex)) {
      state.worldCupSpaceIndex = null;
    }

    mpPlayer.balance = 0;
    mpPlayer.isActive = false;
    mpPlayer.ownedProperties = [];
    mpPlayer.houseLevels = {};
    mpLog(state, `💀 ${mpPlayer.username} declared bankruptcy!`);
    state.pendingDebt = null;

    advanceMonopolyTurn(state, player.id, room, io, roomId);
  });

  // ── World Tour: travel to any space on board ──────────────────
  socket.on("mp_world_tour_travel", ({ roomId, targetSpaceIndex }) => {
    const room = rooms.get(roomId);
    const state = mpStates.get(roomId);
    if (!room || !state || room.status !== "playing" || room.gameType !== "monopoly") return;

    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player) return;

    const mpPlayer = state.players.find((p) => p.playerId === player.id);
    if (!mpPlayer || !mpPlayer.isActive) return;

    if (player.id !== state.currentTurnPlayerId || state.turnPhase !== "world_tour") {
      socket.emit("error", { message: "Cannot travel via World Tour right now." });
      return;
    }

    if (!isWorldTourTargetValid(targetSpaceIndex)) {
      socket.emit("error", { message: "Invalid destination. You cannot land on corners, chance, or tax spaces." });
      return;
    }

    const targetSpace = MONOPOLY_BOARD[targetSpaceIndex];
    if (!targetSpace) return;

    // Clockwise flight path: from 24 to targetSpaceIndex
    // If targetSpaceIndex < 24 (e.g. spaces 1..23), player travels clockwise past START (0)
    if (targetSpaceIndex < 24) {
      mpPlayer.balance += 250;
      mpLog(state, `💵 ${mpPlayer.username} passed START during World Tour flight — collected $250!`);
      handlePlayerPassedStart(state, mpPlayer);
    }

    mpPlayer.position = targetSpaceIndex;
    state.rollCount = (state.rollCount || 0) + 1;
    mpLog(state, `✈️ ${mpPlayer.username} flew via World Tour to ${targetSpace.name}!`);

    // Reset turnPhase before resolving destination — the phase was "world_tour"
    // from turn start; if we don't reset, the post-resolution check mistakenly
    // detects it as a NEW world_tour entry and loops the player back indefinitely.
    state.turnPhase = "roll";

    // Resolve the space they landed on
    const shouldOfferBuy = resolveSpace(state, mpPlayer, 0, io, roomId);

    // Check if player went bankrupt from space resolution
    if (!mpPlayer.isActive) {
      advanceMonopolyTurn(state, player.id, room, io, roomId);
      return;
    }

    // Check if player was placed into debt resolution phase
    if (state.pendingDebt || (state.turnPhase as string) === "debt") {
      io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
      return;
    }

    // Check if player entered World Cup hosting phase
    if ((state.turnPhase as string) === "world_cup") {
      io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
      return;
    }

    // Check if player entered Chance Target selection phase
    if ((state.turnPhase as string) === "chance_target") {
      io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
      return;
    }

    // Check if player entered World Tour phase
    if ((state.turnPhase as string) === "world_tour") {
      io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
      return;
    }

    if (shouldOfferBuy) {
      const space = MONOPOLY_BOARD[mpPlayer.position];
      const isOwnProperty = mpPlayer.ownedProperties.includes(mpPlayer.position);

      if (isOwnProperty && space.type === "property") {
        mpPlayer.visitCounts = mpPlayer.visitCounts || {};
        mpPlayer.visitCounts[mpPlayer.position] = (mpPlayer.visitCounts[mpPlayer.position] || 0) + 1;
        const visitCount = mpPlayer.visitCounts[mpPlayer.position];

        const currentLevel = mpPlayer.houseLevels[mpPlayer.position] ?? 0;
        const maxLevel = visitCount >= 2 ? 4 : 3;
        const upgradeCostPerLevel = Math.floor((space.price ?? 0) * 0.5);

        if (currentLevel >= maxLevel || mpPlayer.balance < upgradeCostPerLevel) {
          advanceMonopolyTurn(state, player.id, room, io, roomId);
          return;
        }

        const costs = [1, 2, 3, 4].map((lvl) => {
          if (lvl <= currentLevel) return 0;
          return (lvl - currentLevel) * upgradeCostPerLevel;
        });

        state.turnPhase = "action";
        io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
        io.to(socket.id).emit("mp_offer_upgrade", {
          spaceIndex: mpPlayer.position,
          spaceName: space.name,
          currentLevel,
          upgradeCost: upgradeCostPerLevel,
          maxLevel,
          costs,
        });
      } else if (space.type === "property") {
        const upgradeCostPerLevel = Math.floor((space.price ?? 0) * 0.5);
        if (mpPlayer.balance < (space.price ?? 0)) {
          advanceMonopolyTurn(state, player.id, room, io, roomId);
          return;
        }

        const costs = [
          (space.price ?? 0) + upgradeCostPerLevel,
          (space.price ?? 0) + 2 * upgradeCostPerLevel,
          (space.price ?? 0) + 3 * upgradeCostPerLevel,
          0,
        ];

        state.turnPhase = "action";
        io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
        io.to(socket.id).emit("mp_offer_upgrade", {
          spaceIndex: mpPlayer.position,
          spaceName: space.name,
          currentLevel: 0,
          upgradeCost: upgradeCostPerLevel,
          maxLevel: 3,
          costs,
        });
      } else if (space.type === "beach") {
        state.turnPhase = "action";
        io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
        io.to(socket.id).emit("mp_offer_buy", {
          spaceIndex: mpPlayer.position,
          spaceName: space.name,
          price: space.price!,
        });
      }
    } else {
      advanceMonopolyTurn(state, player.id, room, io, roomId);
    }
  });

  // ── World Cup: select an owned property to host the World Cup ──
  socket.on("mp_host_world_cup", ({ roomId, spaceIndex }) => {
    const room = rooms.get(roomId);
    const state = mpStates.get(roomId);
    if (!room || !state || room.status !== "playing" || room.gameType !== "monopoly") return;

    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player) return;

    const mpPlayer = state.players.find((p) => p.playerId === player.id);
    if (!mpPlayer || !mpPlayer.isActive) return;

    if (player.id !== state.currentTurnPlayerId || state.turnPhase !== "world_cup") {
      socket.emit("error", { message: "Cannot select World Cup host right now." });
      return;
    }

    if (!Number.isInteger(spaceIndex) || !mpPlayer.ownedProperties.includes(spaceIndex)) {
      socket.emit("error", { message: "You can only select a property that you own." });
      return;
    }

    const hostSpace = MONOPOLY_BOARD[spaceIndex];
    if (!hostSpace) return;

    state.worldCupSpaceIndex = spaceIndex;
    mpLog(
      state,
      `🏆 ${mpPlayer.username} chose ${hostSpace.name} to host the World Cup! Rent is now DOUBLED (2×)! 🏆`
    );

    // Check if player rolled doubles before landing on World Cup
    const lastDice = state.lastDice;
    const isDoubles = lastDice && lastDice[0] === lastDice[1];
    if (isDoubles && !mpPlayer.inJail && (mpPlayer.doublesCount || 0) < 3) {
      state.turnPhase = "roll";
      mpLog(state, `🎲 ${mpPlayer.username} rolled doubles — roll again!`);
      io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
    } else {
      advanceMonopolyTurn(state, player.id, room, io, roomId);
    }
  });

  // ── Chance: select a target property on the board ──────────────
  socket.on("mp_chance_select_target", ({ roomId, targetSpaceIndex }) => {
    const room = rooms.get(roomId);
    const state = mpStates.get(roomId);
    if (!room || !state || room.status !== "playing" || room.gameType !== "monopoly") return;

    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player) return;

    const mpPlayer = state.players.find((p) => p.playerId === player.id);
    if (!mpPlayer || !mpPlayer.isActive) return;

    if (player.id !== state.currentTurnPlayerId || state.turnPhase !== "chance_target" || !state.pendingChanceTarget) {
      socket.emit("error", { message: "Cannot select chance target right now." });
      return;
    }

    if (!Number.isInteger(targetSpaceIndex)) return;
    const targetSpace = MONOPOLY_BOARD[targetSpaceIndex];
    if (!targetSpace) return;

    const chanceType = state.pendingChanceTarget.type;
    if (!state.shieldedSpaces) state.shieldedSpaces = [];
    if (!state.blackoutSpaces) state.blackoutSpaces = [];

    if (chanceType === "shield") {
      // Must be player's own property
      if (!mpPlayer.ownedProperties.includes(targetSpaceIndex)) {
        socket.emit("error", { message: "You can only shield your own property." });
        return;
      }
      if (!state.shieldedSpaces.includes(targetSpaceIndex)) {
        state.shieldedSpaces.push(targetSpaceIndex);
      }
      mpLog(state, `🛡️ ${mpPlayer.username} activated Asset Shield on ${targetSpace.name}! It is now immune to attacks.`);
      state.lastChanceEvent = {
        title: "ASSET SHIELDED!",
        description: `${mpPlayer.username} protected ${targetSpace.name} with Energy Shield!`,
        icon: "shield",
        timestamp: Date.now(),
      };
    } else if (chanceType === "demolish") {
      // Must be opponent property and not shielded
      const opponent = state.players.find(
        (p) => p.isActive && p.playerId !== mpPlayer.playerId && p.ownedProperties.includes(targetSpaceIndex)
      );
      if (!opponent) {
        socket.emit("error", { message: "Must select an opponent property to demolish." });
        return;
      }
      if (state.shieldedSpaces.includes(targetSpaceIndex)) {
        socket.emit("error", { message: "This property is protected by Shield and cannot be demolished!" });
        return;
      }

      // Demolish property
      opponent.ownedProperties = opponent.ownedProperties.filter((idx) => idx !== targetSpaceIndex);
      delete opponent.houseLevels[targetSpaceIndex];
      if (opponent.visitCounts) delete opponent.visitCounts[targetSpaceIndex];
      if (targetSpace.colorGroup && opponent.celebratedMonopolies) {
        opponent.celebratedMonopolies = opponent.celebratedMonopolies.filter((g) => g !== targetSpace.colorGroup);
      }
      if (state.worldCupSpaceIndex === targetSpaceIndex) {
        state.worldCupSpaceIndex = null;
      }
      state.blackoutSpaces = state.blackoutSpaces.filter((idx) => idx !== targetSpaceIndex);
      if (state.blackoutRemainingLaps) {
        delete state.blackoutRemainingLaps[targetSpaceIndex];
      }

      mpLog(state, `💣 ${mpPlayer.username} demolished ${opponent.username}'s ${targetSpace.name}! Property returned to Bank.`);
      state.lastChanceEvent = {
        title: "CITY DEMOLISHED!",
        description: `${mpPlayer.username} demolished ${opponent.username}'s ${targetSpace.name}!`,
        icon: "bomb",
        timestamp: Date.now(),
      };
    } else if (chanceType === "blackout") {
      const opponent = state.players.find(
        (p) => p.isActive && p.playerId !== mpPlayer.playerId && p.ownedProperties.includes(targetSpaceIndex)
      );
      if (!opponent) {
        socket.emit("error", { message: "Must select an opponent property." });
        return;
      }
      if (state.shieldedSpaces.includes(targetSpaceIndex)) {
        socket.emit("error", { message: "This property is protected by Shield and immune to Blackout!" });
        return;
      }
      if (!state.blackoutSpaces.includes(targetSpaceIndex)) {
        state.blackoutSpaces.push(targetSpaceIndex);
      }
      if (!state.blackoutRemainingLaps) state.blackoutRemainingLaps = {};
      state.blackoutRemainingLaps[targetSpaceIndex] = 3;

      mpLog(state, `⚡ ${mpPlayer.username} caused a Blackout in ${opponent.username}'s ${targetSpace.name}! Rent is now $0 for 3 laps past START.`);
      state.lastChanceEvent = {
        title: "BLACKOUT TRIGGERED!",
        description: `Power cut in ${targetSpace.name} (Rent = $0) for 3 laps past START!`,
        icon: "bolt",
        timestamp: Date.now(),
      };
    } else if (chanceType === "downgrade") {
      const opponent = state.players.find(
        (p) => p.isActive && p.playerId !== mpPlayer.playerId && p.ownedProperties.includes(targetSpaceIndex)
      );
      if (!opponent) {
        socket.emit("error", { message: "Must select an opponent property." });
        return;
      }
      if (state.shieldedSpaces.includes(targetSpaceIndex)) {
        socket.emit("error", { message: "This property is protected by Shield!" });
        return;
      }
      const currentLvl = opponent.houseLevels[targetSpaceIndex] ?? 0;
      if (currentLvl <= 0) {
        socket.emit("error", { message: "This property has no houses to downgrade." });
        return;
      }
      opponent.houseLevels[targetSpaceIndex] = currentLvl - 1;
      mpLog(state, `🔨 ${mpPlayer.username} downgraded ${opponent.username}'s ${targetSpace.name} from Lv.${currentLvl} to Lv.${currentLvl - 1}.`);
      state.lastChanceEvent = {
        title: "BUILDING DOWNGRADED!",
        description: `${targetSpace.name} downgraded to Lv.${currentLvl - 1}!`,
        icon: "hammer",
        timestamp: Date.now(),
      };
    }

    state.pendingChanceTarget = null;

    // Check if player rolled doubles
    const lastDice = state.lastDice;
    const isDoubles = lastDice && lastDice[0] === lastDice[1];
    if (isDoubles && !mpPlayer.inJail && (mpPlayer.doublesCount || 0) < 3) {
      state.turnPhase = "roll";
      mpLog(state, `🎲 ${mpPlayer.username} rolled doubles — roll again!`);
      io.to(roomId).emit("mp_game_update", { gameState: { ...state } });
    } else {
      advanceMonopolyTurn(state, player.id, room, io, roomId);
    }
  });
}
