/**
 * Game Security & Sanity Checks.
 *
 * Implements proportional rate-of-score validation, duration checks,
 * and game-specific progression rules to prevent spoofing without harming legitimate players.
 */

export interface GameValidationResult {
  valid: boolean;
  reason?: string;
}

/**
 * Extra seconds the idle-session checks allow for a coin continue: it pauses the run behind
 * an offer dialog (price check, up to 10 s, then the payment) and a run has at most one
 * (src/config/progression/continues.ts).
 */
const CONTINUE_SLACK_SECONDS = 25;

export function validateGameScore(
  game: string,
  score: number,
  durationSeconds: number,
  extraData: Record<string, any> = {}
): GameValidationResult {
  // Basic sanity check: score must be non-negative and finite
  if (typeof score !== 'number' || !Number.isFinite(score) || score < 0) {
    return { valid: false, reason: 'Score must be a positive finite number' };
  }

  // Basic duration sanity check: cannot be negative
  if (durationSeconds < 0) {
    return { valid: false, reason: 'Invalid game duration' };
  }

  switch (game) {
    case 'line98': {
      // Line 98: clearing 5 balls yields 50 points, 6 balls yields 80 points,
      // and intersecting lines (combos) can yield 150-300+ points in a single move.
      if (score > 100 && durationSeconds < 3) {
        return { valid: false, reason: 'Duration too short for Line 98 score' };
      }
      if (score > 500 && durationSeconds < 10) {
        return { valid: false, reason: 'Duration too short for Line 98 score' };
      }
      if (durationSeconds > 0 && score / durationSeconds > 100) {
        return { valid: false, reason: 'Rate of score exceeds maximum realistic threshold' };
      }
      // Every ball cleared was spawned: 5 at the start + 3 per move, and one ball scores at most
      // ~54 (a 33-ball four-line crossing pays 1,780 = 890 x 2), so 60 per ball is a hard ceiling.
      // The client always sends `moveCount`; a scored run without it must not skip these checks.
      const moveCountRaw = extraData.moveCount;
      if (score > 200 && !(typeof moveCountRaw === 'number' && Number.isInteger(moveCountRaw) && moveCountRaw >= 0)) {
        return { valid: false, reason: 'Line 98 score reported without a valid move count' };
      }
      if (typeof moveCountRaw === 'number' && score > 60 * (5 + 3 * moveCountRaw)) {
        return { valid: false, reason: 'Line 98 score exceeds the maximum for the moves played' };
      }
      // Check move count if provided
      if (typeof extraData.moveCount === 'number') {
        if (score > 200 && extraData.moveCount < 2) {
          return { valid: false, reason: 'Move count is too low for reported score' };
        }
        if (extraData.moveCount > 0 && score / extraData.moveCount > 180) {
          return { valid: false, reason: 'Average points per move is impossible' };
        }
      }
      return { valid: true };
    }

    case 'pikachu': {
      // Pikachu: Progressive multi-level board clearing. Rate of score is constrained
      // by board size (48 pairs per board) and matching animation speed (~30-60s per board).
      // The level is client-reported, so it may only tighten the checks: reaching level N
      // takes at least 20 s per cleared board of real (server-vouched) play time, and one board
      // pays at most ~25,000 points (pairs + combo + time bonus).
      const levelNum = Number(extraData.level ?? 1);
      if (!Number.isInteger(levelNum) || levelNum < 1 || levelNum > 10_000) {
        return { valid: false, reason: 'Invalid Pikachu level' };
      }
      if (levelNum > 1 && durationSeconds < (levelNum - 1) * 20) {
        return { valid: false, reason: 'Duration too short for the reported Pikachu level' };
      }
      if (score > levelNum * 25000) {
        return { valid: false, reason: 'Pikachu score exceeds the maximum for the reported level' };
      }
      const effectiveDuration = durationSeconds;

      if (score > 2000 && effectiveDuration < 10) {
        return { valid: false, reason: 'Duration too short for Pikachu score' };
      }
      // Rate of score maximum ~600 pts/sec (accommodates fast pair clearing + remaining time bonus)
      if (effectiveDuration > 0 && score / effectiveDuration > 600) {
        return { valid: false, reason: 'Rate of score exceeds maximum realistic threshold for Pikachu' };
      }
      // Single board (Level 1) cannot yield more than ~25,000 points
      if (levelNum <= 1 && score > 25000) {
        return { valid: false, reason: 'Level 1 score exceeds maximum possible board points' };
      }
      // High score (> 100,000) requires at least ~90 seconds of gameplay
      if (score > 100000 && effectiveDuration < 90) {
        return { valid: false, reason: 'High score requires longer progression duration' };
      }
      return { valid: true };
    }

    case '2048': {
      // Rate of merge in 2048: max ~300-350 pts/sec with rapid keystrokes
      if (score > 1000 && durationSeconds < 5) {
        return { valid: false, reason: 'Duration too short for 2048 score' };
      }
      if (durationSeconds > 0 && score / durationSeconds > 350) {
        return { valid: false, reason: 'Rate of score exceeds maximum realistic threshold for 2048' };
      }
      // Ceiling of a 4x4 board: 3,932,156 points with every tile up to 131,072 merged (engine.ts GRID_SIZE 4).
      if (score > 3_932_156) {
        return { valid: false, reason: '2048 score exceeds the maximum possible on a 4x4 board' };
      }
      if (extraData.highestTile) {
        const tile = Number(extraData.highestTile);
        if (score > 20000 && tile < 1024) {
          return { valid: false, reason: 'Tile size does not match score progression' };
        }
      }
      return { valid: true };
    }

    case 'flappybird': {
      // Flappy Bird: pipes spawn roughly every 1.2 to 1.5 seconds.
      // Score can never increase faster than 1 point per 0.8 seconds.
      if (score > 5) {
        const minDuration = score * 0.8 - 2;
        if (durationSeconds < minDuration) {
          return { valid: false, reason: 'Flappy Bird score rate physically impossible' };
        }
      }
      // Maximum duration check: Flappy Bird scrolls continuously without pause.
      // A pipe passes every ~1.2 - 2.0 seconds. It is impossible to achieve score X while taking > 3.5s per pipe.
      // This directly prevents "Idle Session Spoofing" (stashing a token for minutes before faking a small score).
      if (score > 5) {
        const maxDuration = score * 3.5 + 45 + CONTINUE_SLACK_SECONDS;
        if (durationSeconds > maxDuration) {
          return { valid: false, reason: 'Game duration exceeds realistic time for Flappy Bird score (idle session detected)' };
        }
      }
      if (score > 5000) {
        return { valid: false, reason: 'Flappy Bird score exceeds threshold' };
      }
      return { valid: true };
    }

    case 'trex': {
      // T-Rex scores 1 point per obstacle passed (useTrexEngine.ts). Obstacles come every
      // 30-120 updates, shrinking with speed: about 1 point per 1-1.5 s at 60 fps, and up to
      // twice as slow on a 30 fps device (the game is frame-based). The engine caps itself
      // at 60 updates/s on faster displays, so no honest run beats 2 points/s; allow 3.
      if (score > 15) {
        const minDuration = score / 3 - 2;
        if (durationSeconds < minDuration) {
          return { valid: false, reason: 'T-Rex score rate physically impossible' };
        }
      }
      if (score > 40) {
        // Idle-session check: no honest run spends more than ~3 s per obstacle (30 fps,
        // widest gaps), plus room for the start and for coin continues.
        const maxDuration = score * 3 + 60 + CONTINUE_SLACK_SECONDS;
        if (durationSeconds > maxDuration) {
          return { valid: false, reason: 'Game duration exceeds realistic time for T-Rex score (idle session detected)' };
        }
      }
      if (score > 50000) {
        return { valid: false, reason: 'T-Rex score exceeds threshold' };
      }
      return { valid: true };
    }

    case 'neonsnake': {
      // Each food in Neon Snake gives 10 points. 20x20 grid has 400 tiles max.
      if (score > 4000) {
        return { valid: false, reason: 'Neon Snake score exceeds grid maximum threshold' };
      }
      if (score > 20) {
        // Snake moves at ~100-150ms per step, takes at least ~0.5s per food on 20x20 grid
        const minDuration = (score / 10) * 0.5 - 1;
        if (durationSeconds < minDuration) {
          return { valid: false, reason: 'Neon Snake score rate physically impossible' };
        }
        // Idle session check: snake moves continuously without stopping.
        const maxDuration = (score / 10) * 15 + 60 + CONTINUE_SLACK_SECONDS;
        if (durationSeconds > maxDuration) {
          return { valid: false, reason: 'Game duration exceeds realistic time for Neon Snake score (idle session detected)' };
        }
      }
      return { valid: true };
    }

    case 'blockdrop': {
      // 1. Hard maximum cap on score
      if (score > 2000000) {
        return { valid: false, reason: 'Block Drop score exceeds realistic threshold' };
      }

      // The level is derived from the cleared lines with the engine's own formula
      // (src/games/blockdrop/engine.ts `levelFor`), never trusted from the request. A score above
      // 1,500 can only come from clearing lines, so it must report an integer line count.
      const rawLines = extraData.lines;
      if (rawLines !== undefined && (typeof rawLines !== 'number' || !Number.isInteger(rawLines) || rawLines < 0)) {
        return { valid: false, reason: 'Invalid lines cleared count' };
      }
      const lines = rawLines as number | undefined;
      if (score > 1500 && lines === undefined) {
        return { valid: false, reason: 'Block Drop score reported without a lines cleared count' };
      }
      const level = typeof extraData.level === 'number' ? extraData.level : undefined;
      const calculatedLevel = lines !== undefined ? Math.floor(lines / 10) + 1 : 1;

      // 2. Proportional duration check:
      // In Block Drop, rapid hard-drops can yield high points, especially at higher levels
      // where 4-line clears award 800 * level points.
      // High-speed players at high levels can achieve 4,000 - 8,000 pts/sec during bursts.
      if (score > 1500) {
        const maxPtsPerSecond = Math.max(4000, calculatedLevel * 3000);
        const minDuration = Math.max(1, score / maxPtsPerSecond);
        if (durationSeconds < minDuration) {
          return { valid: false, reason: 'Block Drop score rate physically impossible' };
        }
      }

      // 3. Score vs Lines consistency check
      if (lines !== undefined) {
        if (lines < 0) {
          return { valid: false, reason: 'Invalid lines cleared count' };
        }
        // Sprint line-clearing speed constraint: clearing lines physically requires dropping pieces
        if (lines > 0 && durationSeconds < lines * 0.1) {
          return { valid: false, reason: 'Lines cleared too quickly for physical piece drops' };
        }
        // If 0 lines cleared, max score is purely from soft/hard drops before stacking out
        if (lines === 0 && score > 1500) {
          return { valid: false, reason: 'High score reported with 0 lines cleared' };
        }
        // Level consistency: level cannot be significantly higher than lines / 10 + 1
        if (level !== undefined && level > Math.floor(lines / 10) + 2) {
          return { valid: false, reason: 'Reported level does not match cleared lines' };
        }
        // Maximum theoretical score for cleared lines:
        // Optimal play (all 4-line clears at corresponding levels) + hard-drop bonus
        const effectiveLevel = Math.max(1, Math.floor(lines / 10) + 1);
        const maxLineClearPts = 1000 * effectiveLevel * (effectiveLevel + 1);
        const maxHardDropPts = (lines * 3 + 30) * 40;
        const theoreticalMax = (maxLineClearPts + maxHardDropPts) * 3; // Generous 3x margin
        if (score > theoreticalMax && score > 3000) {
          return { valid: false, reason: 'Reported score exceeds theoretical maximum for lines cleared' };
        }
      }

      return { valid: true };
    }

    case 'eggpop': {
      // Dino Egg Pop:
      // Minimum duration: popping clusters and aiming takes realistic time (~1-2s per shot)
      if (score > 100 && durationSeconds < 2) {
        return { valid: false, reason: 'Duration too short for Dino Egg Pop score' };
      }
      if (score > 500 && durationSeconds < 5) {
        return { valid: false, reason: 'Duration too short for Dino Egg Pop score' };
      }
      // Rate of score check: maximum realistic rate ~350 pts/sec even with big cluster pop + orphan drop cascades
      if (durationSeconds > 0 && score / durationSeconds > 350) {
        return { valid: false, reason: 'Rate of score exceeds maximum realistic threshold for Dino Egg Pop' };
      }
      // The client always sends `shotsFired`; a scored run without it must not skip the checks below.
      const shots = extraData.shotsFired;
      if (score > 200 && !(typeof shots === 'number' && Number.isInteger(shots) && shots >= 0)) {
        return { valid: false, reason: 'Dino Egg Pop score reported without a valid shot count' };
      }
      if (typeof shots === 'number' && Number.isInteger(shots) && shots >= 0) {
        if (score > 200 && shots < 2) {
          return { valid: false, reason: 'Shots fired is too low for reported score' };
        }
        // A shot flies at 24 px/frame (EGG_SPEED) and resolves on landing: even a near-stack shot takes
        // ~0.12 s, so 10 shots/s is already beyond a button-masher.
        if (shots > durationSeconds * 10 + 10) {
          return { valid: false, reason: 'Dino Egg Pop shot count is too high for the elapsed time' };
        }
        // Hard ceiling from the engine (src/games/eggpop/useEggEngine.ts). Eggs ever on the field:
        // the opening 5 rows (<= 60) + one row (<= 12) per ceiling descent + the fired eggs. A descent
        // needs the timer (>= 7 s at the hardest level) or 3 fouls (the lowest tolerance) = 3 shots.
        // A pop pays 10 per egg and a drop 25 per egg, both x the combo; every combo step is a pop
        // of >= 3 eggs, so the combo is <= min(shots, eggs / 3). All cleared: +1,000.
        const descents = Math.floor(durationSeconds / 7) + Math.floor(shots / 3) + 1;
        const eggs = 60 + 12 * descents + shots;
        const maxCombo = Math.min(shots, Math.floor(eggs / 3));
        if (score > 25 * eggs * maxCombo + 1000) {
          return { valid: false, reason: 'Dino Egg Pop score exceeds the maximum for the shots fired' };
        }
      }
      return { valid: true };
    }

    case 'nonogram': {
      // Neon Nonogram:
      if (score > 100 && durationSeconds < 2) {
        return { valid: false, reason: 'Duration too short for Nonogram puzzle completion' };
      }
      if (score > 2500) {
        return { valid: false, reason: 'Nonogram score exceeds maximum realistic threshold' };
      }
      if (extraData.time !== undefined) {
        const time = Number(extraData.time);
        const level = String(extraData.level || 'easy').toLowerCase();
        if (level === 'easy' && time < 1.5) {
          return { valid: false, reason: 'Nonogram Easy solve time is humanly impossible (< 1.5s)' };
        }
        if (level === 'medium' && time < 4.0) {
          return { valid: false, reason: 'Nonogram Medium solve time is humanly impossible (< 4s)' };
        }
        if (level === 'hard' && time < 8.0) {
          return { valid: false, reason: 'Nonogram Hard solve time is humanly impossible (< 8s)' };
        }
        if (time > 14400) {
          return { valid: false, reason: 'Nonogram solve time exceeds maximum threshold' };
        }
      }
      return { valid: true };
    }

    case 'brickbreaker': {
      // Neon Brick Breaker (src/games/brickbreaker/useBrickBreakerEngine.ts): every broken brick
      // counts once in `bricksBroken` and pays at most 100 × combo (≤ ×5) × stage; clearing
      // stage s pays 1000 × s. So score ≤ 500 · L · bricks + 1000 · L(L+1)/2 for stage L.
      const level = Number(extraData.level);
      const bricks = Number(extraData.bricksBroken);
      if (score === 0) return { valid: true };
      if (!Number.isInteger(level) || level < 1 || !Number.isInteger(bricks) || bricks < 0) {
        return { valid: false, reason: 'Brick Breaker score reported without valid run statistics' };
      }
      if (score > 500 * level * bricks + 500 * level * (level + 1)) {
        return { valid: false, reason: 'Brick Breaker score is inconsistent with bricks broken and stage' };
      }
      // A stage takes more than a few seconds; explosive chains break many bricks at once,
      // but not dozens per second over a whole run.
      if (level > 1 && durationSeconds < (level - 1) * 5) {
        return { valid: false, reason: 'Duration too short for the reported Brick Breaker stage' };
      }
      if (bricks > 30 && durationSeconds > 0 && bricks / durationSeconds > 20) {
        return { valid: false, reason: 'Brick Breaker break rate is too fast' };
      }
      return { valid: true };
    }

    case 'spaceinvaders': {
      // Cyber Space Invaders:
      const kills =
        typeof extraData.kills === 'number'
          ? extraData.kills
          : typeof extraData.extraData?.kills === 'number'
          ? extraData.extraData.kills
          : undefined;

      const waveRaw = extraData.wave ?? extraData.extraData?.wave;
      const wave = typeof waveRaw === 'number' ? waveRaw : undefined;

      if (score > 5000000) {
        return { valid: false, reason: 'Space Invaders score exceeds maximum realistic threshold' };
      }
      if (score > 8000 && durationSeconds < 1) {
        return { valid: false, reason: 'Duration too short for Space Invaders score' };
      }
      if (score > 35000 && durationSeconds < 3) {
        return { valid: false, reason: 'Duration too short for reported fleet kills' };
      }
      if (durationSeconds > 0 && score / durationSeconds > 5000) {
        return { valid: false, reason: 'Rate of score exceeds maximum realistic threshold for Space Invaders' };
      }
      // The client always sends `kills` and `wave`; a scored run without them must not skip the checks.
      if (score > 500) {
        if (!(kills !== undefined && Number.isInteger(kills) && kills >= 0) || !(wave !== undefined && Number.isInteger(wave) && wave >= 1 && wave <= 10_000)) {
          return { valid: false, reason: 'Space Invaders score reported without valid run statistics' };
        }
        if (kills === 0) {
          return { valid: false, reason: 'Score reported with 0 enemy ships destroyed' };
        }
        // Every point is a kill or a boss bonus (useSpaceInvadersEngine.ts): a kill pays its base
        // x combo (<= 5); the best base at loop L (50 waves each) is max(UFO-rush mothership 1,400,
        // sector-5 bastion 460 + 80 (L - 1)); a boss kill adds (4,000 + 5 x 1,500) x L on every
        // 10th wave and (1,800 + 5 x 600) x L on every other 5th. Escort drones pay their base.
        const loop = Math.floor((wave! - 1) / 50) + 1;
        const maxBase = Math.max(1_400, 460 + 80 * (loop - 1));
        const mainBosses = Math.floor(wave! / 10);
        const miniBosses = Math.floor(wave! / 5) - mainBosses;
        const bossAllowance = loop * (mainBosses * 11_500 + miniBosses * 4_800);
        if (score > kills! * 5 * maxBase + bossAllowance) {
          return { valid: false, reason: 'Space Invaders score is inconsistent with enemies destroyed and the wave reached' };
        }
      }
      return { valid: true };
    }

    case 'typecomet': {
      // Keystroke Comet (single final save). Every point comes from a correct keystroke or a wave clear,
      // scaled by the run multiplier = word level (1.0–1.5) x assist (Learn 1.0 / Hint 1.15 / Master 1.3,
      // every language incl. English with its Vietnamese prompts), so <= 1.95:
      // - keystroke: 10 x combo (<= 4) + word bonus 15 per keystroke (heavy comet 30) -> <= 70 x 1.95 = 136.5
      // - wave clear: <= 150 x wave x 1.95 = 292.5 x wave
      // Comets spawn on a fixed schedule (<= 30 + heavy + 3 fragments per wave, >= 0.62 s apart), so even
      // an infinitely fast bot typing the longest spellings at x1.95 peaks at ~1,680 pts/s (sampled to 900 s);
      // sampled 120-300 WPM top-level runs at x1.95 reach ~28k by 60 s, ~67k by 120 s, ~470k by 420 s.
      const wave = Number(extraData.wave ?? extraData.level ?? 1);
      const letters = Number(extraData.letters ?? 0);
      const safeWave = Number.isFinite(wave) && wave >= 1 ? Math.floor(wave) : 1;
      const safeLetters = Number.isFinite(letters) && letters > 0 ? Math.floor(letters) : 0;
      const waveBonusCap = 325 * ((safeWave * (safeWave + 1)) / 2);

      if (score > 6_500_000) {
        return { valid: false, reason: 'Keystroke Comet score exceeds maximum realistic threshold' };
      }
      // Early steps: wave 1 spawns at 1.0 s then every 2.2 s and cannot clear before ~16.5 s. An
      // instant bot typing the longest words of the whole pool (alternative spellings) at x1.95 holds
      // <= ~4.6k after 4 comets (< 9.8 s) and <= ~8.9k after 7 (< 16.4 s). Sampled 150-300 WPM
      // top-level runs at x1.95 peak at ~2.9k by 8 s and ~4.7k by 14 s.
      if (
        (score > 5_200 && durationSeconds < 8) ||
        (score > 10_400 && durationSeconds < 14) ||
        (score > 13_000 && durationSeconds < 15) ||
        (score > 65_000 && durationSeconds < 60) ||
        (score > 195_000 && durationSeconds < 130) ||
        (score > 520_000 && durationSeconds < 230) ||
        (score > 1_300_000 && durationSeconds < 420)
      ) {
        return { valid: false, reason: 'Duration too short for Keystroke Comet score' };
      }
      if (durationSeconds > 0 && score > 2_600 && score / durationSeconds > 2_600) {
        return { valid: false, reason: 'Rate of score exceeds maximum realistic threshold for Keystroke Comet' };
      }
      // Wave reached: <= 34 comets per wave x 20 keystrokes (longest word incl. alternative spellings) x 137
      let waveCap = 0;
      for (let w = 1; w <= Math.min(safeWave, 500); w++) {
        const comets = Math.min(30, 6 + 2 * w) + (w % 5 === 0 ? 1 + (w >= 15 ? 3 : 2) : 0);
        waveCap += comets * 20 * 137;
      }
      if (score > waveCap + waveBonusCap) {
        return { valid: false, reason: 'Keystroke Comet score is inconsistent with the wave reached' };
      }
      // <= 136.5 per correct keystroke (+ per-add rounding) at x1.95
      if (score > safeLetters * 143 + waveBonusCap + 100) {
        return { valid: false, reason: 'Keystroke Comet score is inconsistent with the letters typed' };
      }
      // 20 correct keys/s as a whole-run average (incl. wave breaks) is ~240 WPM sustained: not human
      if (safeLetters > 300 && durationSeconds > 0 && safeLetters / durationSeconds > 20) {
        return { valid: false, reason: 'Keystroke Comet typing speed exceeds human limits' };
      }
      return { valid: true };
    }

    case 'tankbattle': {
      // Cyber Tank (progressive: checkpoint saves on sector clear, final save on game over).
      // `level` = sector reached. Every 4th sector is a boss sector.
      // - Unit kill = base 100–350 x combo (≤ 3x) x sector multiplier (1 + 0.1/sector, ≤ 2x)
      //   → at most 2,100 per kill (boss adds / Splitter shards are worth half).
      // - Boss = one kill worth 5,000–8,000 x sector multiplier → at most 16,000 per boss sector.
      // - Non-kill points in sector s ≤ min(10,000, 500·s) clear bonus + ~4,100 (time bonus ≤ 900,
      //   no-damage 500, uplinks ≤ 1,500, blocks/capacitors ≤ ~490, rare Repair overflow); 4,500 is used.
      // Headless perfect-aim bot runs over sectors 1–24 (232 checkpoints) peak at ~320 pts/s and stay
      // ≥ 2.3x below every threshold here; spawns are throttled and bosses need 36+ hits.
      const level = Number(extraData.level ?? 1);
      const kills = Number(extraData.kills);
      const safeLevel = Number.isFinite(level) && level >= 1 ? Math.floor(level) : 1;
      const bossSectors = Math.floor(safeLevel / 4);
      const clearBonusTotal =
        safeLevel <= 20 ? 250 * safeLevel * (safeLevel + 1) : 105_000 + (safeLevel - 20) * 10_000;
      const nonKillAllowance = clearBonusTotal + safeLevel * 4_500 + bossSectors * 16_000;
      // Sum of sector multipliers up to `level` (kill values ramp +10% per sector, capped at 2x from sector 11)
      const multSum = safeLevel <= 11 ? safeLevel + 0.05 * safeLevel * (safeLevel - 1) : 16.5 + 2 * (safeLevel - 11);

      if (score > 3_000_000) {
        return { valid: false, reason: 'Cyber Tank score exceeds maximum realistic threshold' };
      }
      if (score > 6_000 && durationSeconds < 15) {
        return { valid: false, reason: 'Duration too short for Cyber Tank score' };
      }
      if (score > 30_000 && durationSeconds < 60) {
        return { valid: false, reason: 'Duration too short for Cyber Tank score' };
      }
      if (score > 150_000 && durationSeconds < 180) {
        return { valid: false, reason: 'Duration too short for Cyber Tank score' };
      }
      if (score > 400_000 && durationSeconds < 600) {
        return { valid: false, reason: 'Duration too short for Cyber Tank score' };
      }
      if (durationSeconds > 0 && score / durationSeconds > 1_500) {
        return { valid: false, reason: 'Rate of score exceeds maximum realistic threshold for Cyber Tank' };
      }
      // ≤ 20,000 kill points per sector at 1x (bot peak ≈ 12,000) on top of the non-kill allowance
      if (score > multSum * 20_000 + nonKillAllowance) {
        return { valid: false, reason: 'Cyber Tank score is inconsistent with the sector reached' };
      }
      // The client always sends `kills`; a scored run without a valid count must not skip the kill checks.
      if (score > 4_000 && !(Number.isFinite(kills) && kills >= 0)) {
        return { valid: false, reason: 'Cyber Tank score reported without a valid kill count' };
      }
      // Sectors are throttled (~17 s minimum each), so the sector reached cannot outrun elapsed time.
      if (safeLevel > 2 + durationSeconds / 12) {
        return { valid: false, reason: 'Cyber Tank sector reached is too high for the elapsed time' };
      }
      if (Number.isFinite(kills) && kills >= 0) {
        if (score > 4_000 && kills === 0) {
          return { valid: false, reason: 'Cyber Tank score reported with 0 enemies destroyed' };
        }
        if (score > kills * 2_500 + nonKillAllowance) {
          return { valid: false, reason: 'Cyber Tank score is inconsistent with enemies destroyed' };
        }
      }
      return { valid: true };
    }

    case 'mazemuncher': {
      // Neon Maze Muncher (progressive: checkpoint saves on stage clear, final save on game over).
      // Mirrors src/games/mazemuncher/config.ts. `level` = stage reached.
      // - Data bit 5 × streak multiplier (≤ ×3 → ≤ 15), overcharge core 25 (4 per stage), takedowns
      //   150/300/600/1,000 per core (≤ 4 per core → ≤ 2,050), bonus shard ≤ 2 per stage worth
      //   min(3,000, 250 × stage), stage clear min(4,000, 400 × stage).
      // - Generated mazes hold 222–248 pickups over 5,000 seeds (the lattice fallback 304), so 310 is
      //   the bound. The drone moves ≤ 8.4 tiles/s and every pickup is on its own tile, so a stage
      //   takes ≥ 222 / 8.4 + 1.8 s countdown ≈ 28 s.
      // - Per-stage maximum ≈ 15 × 248 + 100 + 8,200 + 6,000 + 4,000 ≈ 22,000 → ≤ ~800 pts/s even
      //   with a perfect ×3 streak and a full chain on every core. A greedy bot peaks at ~210 pts/s.
      const MM_BITS_PER_STAGE = 310;
      const mmShard = (s: number) => Math.min(3_000, 250 * s);
      const mmClear = (s: number) => Math.min(4_000, 400 * s);
      const mmChain = [0, 150, 450, 1_050];
      const level = Number(extraData.level ?? 1);
      const safeLevel = Number.isFinite(level) && level >= 1 ? Math.min(10_000, Math.floor(level)) : 1;
      let stageCap = 0;
      let clearTotal = 0;
      for (let s = 1; s <= safeLevel; s++) {
        stageCap += MM_BITS_PER_STAGE * 15 + 4 * 25 + 4 * 2_050 + 2 * mmShard(s) + mmClear(s);
        clearTotal += mmClear(s);
      }

      if (score > 2_000_000) {
        return { valid: false, reason: 'Neon Maze Muncher score exceeds maximum realistic threshold' };
      }
      // Stage 1 can yield at most ~12,900 incl. its clear bonus, so more needs a second stage (≥ 28 s).
      if (score > 13_500 && durationSeconds < 26) {
        return { valid: false, reason: 'Duration too short for Neon Maze Muncher score' };
      }
      if (score > 2_000 && durationSeconds > 0 && score / durationSeconds > 900) {
        return { valid: false, reason: 'Rate of score exceeds maximum realistic threshold for Neon Maze Muncher' };
      }
      if (score > stageCap * 1.05) {
        return { valid: false, reason: 'Neon Maze Muncher score is inconsistent with the stage reached' };
      }
      // Every cleared stage needs ≥ ~28 s, so the stage reached cannot outrun elapsed time.
      if (safeLevel > 2 + durationSeconds / 26) {
        return { valid: false, reason: 'Neon Maze Muncher stage reached is too high for the elapsed time' };
      }

      const bits = Number(extraData.bits);
      const cores = Number(extraData.cores);
      const takedowns = Number(extraData.takedowns);
      const shards = Number(extraData.shards);
      const countsValid = [bits, cores, takedowns, shards].every((n) => Number.isInteger(n) && n >= 0);
      // The client always sends the run counters; a scored run without them must not skip these checks.
      if (score > 1_000 && !countsValid) {
        return { valid: false, reason: 'Neon Maze Muncher score reported without valid run statistics' };
      }
      if (countsValid) {
        if (bits > safeLevel * MM_BITS_PER_STAGE || cores > safeLevel * 4 || shards > safeLevel * 2) {
          return { valid: false, reason: 'Neon Maze Muncher pickups are inconsistent with the stage reached' };
        }
        if (takedowns > cores * 4) {
          return { valid: false, reason: 'Neon Maze Muncher takedowns are inconsistent with the cores collected' };
        }
        // At most 8.4 tiles/s → at most one bit per tile travelled
        if (bits > 30 + durationSeconds * 9) {
          return { valid: false, reason: 'Neon Maze Muncher bit count is too high for the elapsed time' };
        }
        // Exact upper bound of the score formula from the reported counters (chains are convex,
        // so full four-takedown chains are the best case)
        const chainMax = Math.floor(takedowns / 4) * 2_050 + mmChain[takedowns % 4];
        const maxFromCounts = bits * 15 + cores * 25 + chainMax + shards * mmShard(safeLevel) + clearTotal;
        if (score > maxFromCounts) {
          return { valid: false, reason: 'Neon Maze Muncher score is inconsistent with the reported run statistics' };
        }
      }
      return { valid: true };
    }

    case 'latticeburst': {
      // Lattice Burst (progressive: checkpoint every 5,000 pts, final save on game over).
      // Mirrors src/games/latticeburst/config.ts:
      // - 1 pt per placed cell (≤ 9 per piece); clearing L lines at once pays 20 × L(L+1)/2 × heat
      //   multiplier (1 + 0.5 × heat, heat ≤ 8 → ≤ ×5); a board wipe adds 500. One placement completes at most 6 lines
      //   (3 rows + 3 cols for the 3×3 piece, 1 + 5 for the 1×5 line).
      // - Clear points are convex in L, so the best case per line is a 6-line clear at ×5:
      //   420 × 5 / 6 = 350 per line. Wipes need ≥ 2 placements each (a line takes 8 cells, a
      //   piece has ≤ 5 in a row) → ≤ 250 per move averaged. Hence score ≤ 259·moves + 350·lines.
      // - Duration is total active play time across save/resume (client) and never below the
      //   server-measured session time. Turn-based: a fast human places ≲ 1 piece/s and averages
      //   far below 100 pts per piece; 400 pts/s and 2.5 pieces/s are generous ceilings.
      const moves = Number(extraData.moves);
      const lines = Number(extraData.lines);
      const countsValid = [moves, lines].every((n) => Number.isInteger(n) && n >= 0);
      if (score > 300 && !countsValid) {
        return { valid: false, reason: 'Lattice Burst score reported without valid run statistics' };
      }
      if (score > 50_000_000) {
        return { valid: false, reason: 'Lattice Burst score exceeds maximum realistic threshold' };
      }
      if (score > 1_500 && durationSeconds < 10) {
        return { valid: false, reason: 'Duration too short for Lattice Burst score' };
      }
      if (score > 2_000 && durationSeconds > 0 && score / durationSeconds > 400) {
        return { valid: false, reason: 'Rate of score exceeds maximum realistic threshold for Lattice Burst' };
      }
      if (countsValid) {
        if (lines > moves * 6) {
          return { valid: false, reason: 'Lattice Burst lines cleared are inconsistent with pieces placed' };
        }
        if (score > 259 * moves + 350 * lines) {
          return { valid: false, reason: 'Lattice Burst score is inconsistent with the reported run statistics' };
        }
        if (moves > 20 && durationSeconds > 0 && moves / durationSeconds > 2.5) {
          return { valid: false, reason: 'Lattice Burst placement rate is too fast for a human player' };
        }
      }
      return { valid: true };
    }

    case 'tettreats': {
      // A full minute, at most two complete 4-6 action orders per second.
      // The replay independently accounts for the exact streak bonuses.
      const { served, longest } = extraData;
      if (durationSeconds < 60 || !Number.isInteger(served) || served < 0 || served > 120 ||
          !Number.isInteger(longest) || longest < (served ? 1 : 0) || longest > served ||
          score % 20 !== 0 || score < served * 100 || score > served * 200) {
        return { valid: false, reason: 'Invalid serving time, order count or streak' };
      }
      return { valid: true };
    }

    case 'goattrails': {
      const steps = extraData.moveCount;
      // The three shortest paths require at least 10 + 14 + 16 steps.
      if (!Number.isInteger(steps) || steps < 40 || steps > 20000 || steps > (durationSeconds + 1) * 15 ||
          score < 900 || score > 1200 || score % 10 !== 0) {
        return { valid: false, reason: 'Invalid garden steps or bonus' };
      }
      return { valid: true };
    }

    case 'aimtrainer': {
      // Aim Trainer is a fixed 60-second challenge
      if (durationSeconds < 15) {
        return { valid: false, reason: 'Aim Trainer challenge ended too quickly' };
      }
      if (durationSeconds > 75) {
        return { valid: false, reason: 'Aim Trainer challenge duration exceeded fixed time limit' };
      }
      if (score > 150) {
        return { valid: false, reason: 'Aim Trainer score exceeds human limit' };
      }
      if (extraData.accuracy !== undefined) {
        const acc = Number(extraData.accuracy);
        if (acc < 0 || acc > 100) {
          return { valid: false, reason: 'Accuracy must be between 0 and 100%' };
        }
      }
      return { valid: true };
    }

    case 'wordle': {
      if (durationSeconds < 3) {
        return { valid: false, reason: 'Wordle solved suspiciously fast' };
      }
      if (extraData.guessesCount !== undefined) {
        const g = Number(extraData.guessesCount);
        if (g < 1 || g > 6) {
          return { valid: false, reason: 'Invalid Wordle guesses count' };
        }
      }
      return { valid: true };
    }

    case 'minesweeper': {
      // For minesweeper, score in PATCH /score is `time` in seconds (lower is better)
      const time = score;
      const difficulty = extraData.difficulty || 'beginner';
      if (difficulty === 'beginner' && time < 1.5) {
        return { valid: false, reason: 'Minesweeper Beginner time is humanly impossible (< 1.5s)' };
      }
      if (difficulty === 'intermediate' && time < 8.0) {
        return { valid: false, reason: 'Minesweeper Intermediate time is humanly impossible (< 8s)' };
      }
      if (difficulty === 'expert' && time < 25.0) {
        return { valid: false, reason: 'Minesweeper Expert time is humanly impossible (< 25s)' };
      }
      // Allow up to 4 hours (14,400s) for expert, large, or carefully played boards
      if (time > 14400) {
        return { valid: false, reason: 'Minesweeper time exceeds maximum threshold' };
      }
      return { valid: true };
    }

    case 'sudoku': {
      // For sudoku, score in PATCH /score is `time` in seconds
      const time = score;
      const difficulty = extraData.difficulty || 'easy';
      if (difficulty === 'easy' && time < 15) {
        return { valid: false, reason: 'Sudoku Easy time is humanly impossible (< 15s)' };
      }
      if (difficulty === 'medium' && time < 30) {
        return { valid: false, reason: 'Sudoku Medium time is humanly impossible (< 30s)' };
      }
      if (difficulty === 'hard' && time < 60) {
        return { valid: false, reason: 'Sudoku Hard time is humanly impossible (< 60s)' };
      }
      return { valid: true };
    }

    default:
      return { valid: true };
  }
}

/**
 * Action Log & Human Timing Verification.
 *
 * Verifies that the submitted move history:
 * 1. Matches actual session start and end times.
 * 2. Has natural human delays between moves (not instantaneous or inhuman).
 * 3. Does not exhibit mechanical bot uniformity (e.g. fixed interval bot scripts).
 * 4. Contains valid coordinates.
 */
export function validateActionLog(
  game: string,
  score: number,
  actionLog: any[],
  sessionStartTime: number,
  sessionEndTime: number
): GameValidationResult {
  if (!Array.isArray(actionLog)) {
    return { valid: false, reason: 'Action log must be an array' };
  }

  // Scores > 200 in Line 98 require move history evidence
  if (game === 'line98' && score > 200 && actionLog.length < 2) {
    return { valid: false, reason: 'Action log proof-of-play missing for high score' };
  }

  // Flappy Bird proof-of-play action log verification
  if (game === 'flappybird') {
    if (score > 5 && actionLog.length === 0) {
      return { valid: false, reason: 'Action log proof-of-play missing for Flappy Bird score' };
    }

    const pipes = actionLog.filter((a) => a && a.type === 'pipe');
    const flaps = actionLog.filter((a) => a && a.type === 'flap');

    // Number of cleared pipe events must match reported score
    if (score > 0 && pipes.length !== score) {
      return {
        valid: false,
        reason: `Action log pipe count (${pipes.length}) does not match reported score (${score})`,
      };
    }

    // Flappy Bird requires frequent flapping due to gravity (1480 px/s^2).
    // For score > 5, having fewer than score * 0.8 flaps is physically impossible.
    if (score > 5 && flaps.length < Math.floor(score * 0.8)) {
      return {
        valid: false,
        reason: 'Flappy Bird flap count physically insufficient to sustain flight',
      };
    }

    // Pipe timing intervals check
    if (pipes.length >= 2) {
      for (let p = 1; p < pipes.length; p++) {
        const interval = pipes[p].t - pipes[p - 1].t;
        // Pipes spawn every ~1.1 to 1.5 seconds. Faster than 900ms is physically impossible.
        if (interval < 900) {
          return { valid: false, reason: 'Pipes passed suspiciously fast' };
        }
        // Slower than 3500ms per pipe is impossible as pipes move continuously without pause.
        if (interval > 3500) {
          return { valid: false, reason: 'Pipe intervals exceed continuous game scroll speed' };
        }
      }
    }

    // Bot detection for flap timing
    if (flaps.length >= 8) {
      const flapIntervals: number[] = [];
      for (let f = 1; f < flaps.length; f++) {
        flapIntervals.push(flaps[f].t - flaps[f - 1].t);
      }
      const mean = flapIntervals.reduce((a, b) => a + b, 0) / flapIntervals.length;
      const variance =
        flapIntervals.reduce((acc, dt) => acc + Math.pow(dt - mean, 2), 0) /
        flapIntervals.length;
      const stdDev = Math.sqrt(variance);
      if (stdDev < 20) {
        return { valid: false, reason: 'Inhuman uniform flap timing detected (bot script)' };
      }
    }

    return { valid: true };
  }

  if (actionLog.length === 0) {
    return { valid: true };
  }

  let prevTime = sessionStartTime;
  const intervals: number[] = [];

  for (let i = 0; i < actionLog.length; i++) {
    const action = actionLog[i];
    if (!action || typeof action.t !== 'number') {
      return { valid: false, reason: `Malformed action log entry at step ${i}` };
    }

    // Must be after session start (allow up to 2000ms clock skew/grace)
    if (action.t < sessionStartTime - 2000) {
      return { valid: false, reason: 'Action occurred before game session was officially created' };
    }

    // Must not be in the future beyond server current time (allow 3000ms network jitter)
    if (action.t > sessionEndTime + 3000) {
      return { valid: false, reason: 'Action timestamp is in the future' };
    }

    // Must be non-decreasing in time
    if (i > 0 && action.t < prevTime) {
      return { valid: false, reason: 'Action timestamps must be strictly chronological' };
    }

    if (i > 0) {
      intervals.push(action.t - prevTime);
    }
    prevTime = action.t;

    // Coordinate validations for grid games
    if (game === 'line98') {
      if (!action.from || !action.to) {
        return { valid: false, reason: 'Move missing from/to coordinates' };
      }
      const { r: fr, c: fc } = action.from;
      const { r: tr, c: tc } = action.to;
      if (
        typeof fr !== 'number' || fr < 0 || fr > 8 ||
        typeof fc !== 'number' || fc < 0 || fc > 8 ||
        typeof tr !== 'number' || tr < 0 || tr > 8 ||
        typeof tc !== 'number' || tc < 0 || tc > 8
      ) {
        return { valid: false, reason: 'Move coordinates out of bounds (0-8)' };
      }
      if (fr === tr && fc === tc) {
        return { valid: false, reason: 'Invalid move: Source and destination are identical' };
      }
    }
  }

  // Statistical Human Delay & Bot Detection Analysis (applicable when enough moves exist)
  if (intervals.length >= 4) {
    // 1. Inhuman mechanical speed: Line 98 path animation alone takes 200ms+
    const tooFastCount = intervals.filter((dt) => dt < 150).length;
    if (tooFastCount / intervals.length > 0.35) {
      return { valid: false, reason: 'Inhuman reaction speed detected in moves' };
    }

    // 2. Uniform bot timing: Bots written with setInterval have identical intervals
    if (intervals.length >= 8) {
      const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const variance = intervals.reduce((acc, dt) => acc + Math.pow(dt - mean, 2), 0) / intervals.length;
      const stdDev = Math.sqrt(variance);

      // Real humans have delay variance > 30ms. If stdDev is < 25ms across 8+ moves, it's a fixed-delay script!
      if (stdDev < 25) {
        return { valid: false, reason: 'Suspiciously uniform move timing detected (automated script)' };
      }
    }
  }

  return { valid: true };
}
