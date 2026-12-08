'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';

/**
 * The engine writes its call-outs, wave labels and boss names in English; this
 * catalogue shows them in the player's language when they are drawn. Keep it in
 * step with the `addFloatingText` / `stageLabelRef` strings in
 * `useSpaceInvadersEngine.ts` (anything not listed here stays in English).
 */
const EXACT: Record<string, string> = {
  'BONUS EVENT: UFO TREASURE RUSH!': 'fx.ufoRush',
  'SPECIAL EVENT: METEOR CROSSFIRE!': 'fx.meteorEvent',
  'SPECIAL EVENT: COMET STORM!': 'fx.cometEvent',
  'ECO MODE (60 FPS)': 'fx.eco',
  'HQ GRAPHICS': 'fx.hq',
  'HYPER PLASMA LASER! (3.0s)': 'fx.hyper',
  'GOLDEN TRIPLE OVERDRIVE!': 'fx.golden',
  'TRIPLE LASER (8.5s)': 'fx.triple',
  'RAPID OVERDRIVE (7.5s)': 'fx.rapid',
  'TURBO SPEED +30% (9s)': 'fx.turbo',
  '+30 SHIELD': 'fx.shieldUp',
  '+1 HYPER LASER': 'fx.hyperUp',
  '+1 EXTRA SHIP': 'fx.shipUp',
  'SHIP DAMAGED! WEAPON RESET': 'fx.damagedReset',
  'SHIP DAMAGED!': 'fx.damaged',
  'QUOTA MET! CLEAR REMAINING HAZARDS': 'fx.quota',
  'MYSTERY SHIP DETECTED!': 'fx.mystery',
  'OVERDRIVE ENGAGED!': 'fx.overdrive',
  'CLOAK ENGAGED': 'fx.cloak',
  'SNIPER AMBUSH!': 'fx.sniper',
  'PHASE 2: CLUSTER MORTARS & WINGMEN!': 'fx.p2a',
  'PHASE 2: SOLAR FLARE BEAM SWEEP!': 'fx.p2b',
  'PHASE 2: BLOODSEEKER SWARM!': 'fx.p2c',
  'PHASE 2: SCISSOR MATRIX & BLINK!': 'fx.p2d',
  'PHASE 2: QUAD DEATH BEAMS & VORTEX!': 'fx.p2e',
  'PHASE 3: SIEGE OVERDRIVE BARRAGE!': 'fx.p3a',
  'PHASE 3: SUPERNOVA INFERNO!': 'fx.p3b',
  'PHASE 3: SUPERSONIC DIVE BLITZ!': 'fx.p3c',
  'PHASE 3: DIMENSIONAL TEMPEST!': 'fx.p3d',
  'PHASE 3: VOID CITADEL COLLAPSE!': 'fx.p3e',
  'ESCORT DRONE REINFORCEMENT': 'fx.escort',
  'EMP PULSE!': 'fx.emp',
  'APEX DETONATION!': 'fx.apex',
  'QUANTUM BLINK!': 'fx.blink',
  'QUANTUM BLINK AMBUSH!': 'fx.blinkAmbush',
  'WARP SHIFT!': 'fx.warp',
  'SUPERMASSIVE SINGULARITY COLLAPSE!': 'fx.singularity',
  'SQUADRON ELIMINATED! CLEAR REMAINING METEORS': 'fx.squadron',
  'SHIELD DESTROYED!': 'fx.shieldDestroyed',
  'SOLAR FLARE BEAM! -45 SHIELD': 'fx.hitSolar',
  'SCISSOR SOLAR BEAM! -45 SHIELD': 'fx.hitScissorSolar',
  'SCISSOR LASER HIT! -45 SHIELD': 'fx.hitScissor',
  'VOID MEGA-BEAM HIT! -50 SHIELD': 'fx.hitVoid',
  'ORBITAL STRIKE HIT! -48 SHIELD': 'fx.hitOrbital',
  'ASTEROID BELT!': 'fx.asteroidBelt',
  'METEOR CROSSFIRE!': 'fx.meteorCrossfire',
  // Wave labels, boss names and skills (also shown in the HUD).
  'ORBITAL FRONTIER': 'names.frontier',
  'SOLAR FORGE': 'names.solarForge',
  'CRIMSON NEBULA': 'names.crimsonNebula',
  'QUANTUM RIFT': 'names.quantumRift',
  'VOID CITADEL': 'names.voidCitadel',
  'ORBITAL VANGUARD': 'names.vanguard',
  'ASTEROID BELT': 'names.asteroidBelt',
  'METEOR CROSSFIRE': 'names.meteorCrossfire',
  'CHEVRON WEDGE': 'names.chevron',
  'ORBITAL VORTEX': 'names.vortex',
  'TWIN FLANK WINGS': 'names.twinFlank',
  'SERPENT CONVOY': 'names.serpent',
  'DIAMOND FORTRESS': 'names.diamond',
  'SNIPER MATRIX': 'names.sniperMatrix',
  'BASTION SHIELD WALL': 'names.bastion',
  'BOMBER HIVE': 'names.bomberHive',
  'PINCER SWEEP': 'names.pincer',
  'DIVE SQUADRON': 'names.dive',
  'INTERCEPTOR SWARM': 'names.interceptor',
  'TACTICAL PHALANX': 'names.phalanx',
  'UFO TREASURE RUSH': 'names.ufoRush',
  'COMET STORM GAUNTLET': 'names.cometStorm',
  'IRON LEVIATHAN': 'names.ironLeviathan',
  'SOLAR HYDRA': 'names.solarHydra',
  'CRIMSON OVERLORD': 'names.crimsonOverlord',
  'QUANTUM CHIMERA': 'names.quantumChimera',
  'OMEGA VOID EMPEROR': 'names.omegaVoid',
  'VULTURE INTERCEPTOR': 'names.vulture',
  'SUNFLARE CORVETTE': 'names.sunflare',
  'BLOODHAWK FRIGATE': 'names.bloodhawk',
  'VOID STALKER': 'names.voidStalker',
  'ABYSSAL WARDEN': 'names.abyssal',
  'KINETIC RAILGUNS': 'names.railguns',
  'HYDRA FAN VOLLEYS': 'names.fanVolleys',
  'SPIRAL DANMAKU': 'names.spiral',
  'QUANTUM BLINK': 'names.quantumBlink',
  'GRAVITATIONAL SINGULARITY': 'names.singularity',
  'TWIN NEEDLE STRAFE': 'names.needle',
  'FLAK BURST': 'names.flak',
  'ZIGZAG STRAFE': 'names.zigzag',
  'OPTICAL CLOAK': 'names.cloak',
  'ORBITAL BARRIER': 'names.barrier',
};

type Translate = (key: string, values?: Record<string, string | number>) => string;

function build(t: Translate) {
  const cache = new Map<string, string>();

  const translate = (text: string): string => {
    // Score pop-ups ("+120 (x3)") have no words.
    if (!/[A-Z]{2}/.test(text)) return text;
    const hit = cache.get(text);
    if (hit !== undefined) return hit;

    let out = text;
    const exact = EXACT[text];
    let m: RegExpMatchArray | null;
    if (exact) out = t(exact);
    else if ((m = text.match(/^(.+) \[L(\d+)\]$/))) out = t('fx.looped', { name: translate(m[1]), loop: Number(m[2]) });
    else if ((m = text.match(/^WEAPON UPGRADE: LV\.(\d+)!$/))) out = t('fx.weapon', { level: Number(m[1]) });
    else if ((m = text.match(/^LOOP (\d+) ENGAGED! ENEMY FLEET OVERCLOCKED$/))) out = t('fx.loop', { loop: Number(m[1]) });
    else if ((m = text.match(/^MAIN BOSS: (.+)$/))) out = t('fx.mainBoss', { name: translate(m[1]) });
    else if ((m = text.match(/^MINI-BOSS: (.+)$/))) out = t('fx.miniBoss', { name: translate(m[1]) });
    else if ((m = text.match(/^SPECIAL: (.+)$/))) out = t('fx.special', { name: translate(m[1]) });
    else if ((m = text.match(/^SECTOR (\d+) OVERLORD$/))) out = t('fx.sectorOverlord', { sector: Number(m[1]) });
    else if ((m = text.match(/^LEVEL (\d+) CLEARED!$/))) out = t('fx.levelCleared', { level: Number(m[1]) });
    else if ((m = text.match(/^LEVEL (\d+): (.+)$/))) out = t('fx.levelStart', { level: Number(m[1]), name: translate(m[2]) });
    else if ((m = text.match(/^(OVERLORD|MINI-BOSS) DESTROYED! \+(\d+)$/)))
      out = t(m[1] === 'OVERLORD' ? 'fx.overlordDown' : 'fx.miniBossDown', { points: Number(m[2]) });
    else if ((m = text.match(/^SHIELD -(\d+)$/))) out = t('fx.shieldHit', { n: Number(m[1]) });

    cache.set(text, out);
    return out;
  };
  return translate;
}

/** `(english) => text in the player's language` for the engine's canvas and HUD strings. */
export function useInvadersText(): (text: string) => string {
  const t = useTranslations('play.spaceinvaders') as unknown as Translate;
  return useMemo(() => build(t), [t]);
}
