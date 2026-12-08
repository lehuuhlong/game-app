'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';

/**
 * The simulation writes canvas call-outs, sector names and boss names in English;
 * this catalogue shows them in the player's language when they are drawn. Keep it
 * in step with `floatText` calls (combat.ts, simulation.ts), `POWERUP_LABEL` and
 * `BOSSES` (config.ts), the sector names in levels.ts and the banners in
 * render.ts / renderBoss.ts (anything not listed stays in English).
 */
const EXACT: Record<string, string> = {
  OVERCLOCK: 'canvas.overclock',
  'RICOCHET+': 'canvas.ricochet',
  REPAIR: 'canvas.repair',
  'EMP PULSE': 'canvas.emp',
  BARRIER: 'canvas.barrier',
  SCATTER: 'canvas.scatter',
  'WARNING · HOSTILE CORE DETECTED': 'canvas.warning',
  'BASTION-9': 'bosses.bastion',
  'Siege Platform': 'bosses.bastionSub',
  'PRISM LATTICE': 'bosses.prism',
  'Fractal Defense Core': 'bosses.prismSub',
  'THE ARCHIVIST': 'bosses.archivist',
  'Rogue Memory Kernel': 'bosses.archivistSub',
  'Boot Sector': 'sectors.boot',
  'Relay Cross': 'sectors.relay',
  'Pylon Field': 'sectors.pylon',
  'Siege Yard': 'sectors.siege',
  Firewall: 'sectors.firewall',
  'Cache Vault': 'sectors.cache',
  'Capacitor Bank': 'sectors.capacitor',
  'Prism Well': 'sectors.prism',
  'Phase Gate': 'sectors.phase',
  'Core Dump': 'sectors.core',
  'Kernel Bridge': 'sectors.kernel',
  'Deep Archive': 'sectors.archive',
};

type Translate = (key: string, values?: Record<string, string | number>) => string;

function build(t: Translate) {
  const cache = new Map<string, string>();
  const translate = (text: string): string => {
    if (!/[A-Za-z]{2}/.test(text)) return text; // "+120 x1.50" score pop-ups
    const hit = cache.get(text);
    if (hit !== undefined) return hit;

    let out = text;
    let m: RegExpMatchArray | null;
    if (EXACT[text]) out = t(EXACT[text]);
    else if ((m = text.match(/^SECTOR (\d+)$/))) out = t('canvas.sector', { n: Number(m[1]) });
    else if ((m = text.match(/^PHASE (\d+)$/))) out = t('canvas.phase', { n: Number(m[1]) });
    else if ((m = text.match(/^UPLINK \+(\d+)$/))) out = t('canvas.uplink', { points: Number(m[1]) });
    else if ((m = text.match(/^(.+) DOWN \+([\d,]+)$/)))
      out = t('canvas.bossDown', { name: translate(m[1]), points: Number(m[2].replace(/,/g, '')) });

    cache.set(text, out);
    return out;
  };
  return translate;
}

/** `(english) => text in the player's language` for Cyber Tank's canvas and HUD strings. */
export function useTankText(): (text: string) => string {
  const t = useTranslations('play.tankbattle') as unknown as Translate;
  return useMemo(() => build(t), [t]);
}
