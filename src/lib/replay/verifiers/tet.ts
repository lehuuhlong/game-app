import { kitchen, serve } from '@/games/tettreats/engine';
import { startTrail, move } from '@/games/goattrails/engine';
import { PASS, fail, type ReplayVerifier } from '../types';

export const verifyTetTreats: ReplayVerifier = (seed, data) => {
  if (!Array.isArray(data.trays) || data.trays.length > 600) return fail('Invalid tray list');
  let run = kitchen(seed);
  for (const tray of data.trays) {
    if (!Number.isInteger(tray) || tray < 1 || tray > 63) return fail('Invalid tray');
    run = serve(seed, run, tray);
  }
  return run.score === data.score && run.served === data.served && run.longest === data.longest
    ? PASS
    : fail('Tray totals do not match the orders');
};

export const verifyGoatTrails: ReplayVerifier = (seed, data, claims) => {
  if (!Array.isArray(data.trail) || data.trail.length > 20000) return fail('Invalid trail');
  let run = startTrail(seed, claims.startTime);
  for (const action of data.trail) {
    const next = move(run, action);
    if (!next) return fail('Invalid garden move');
    run = next;
  }
  return run.level === 3 && run.score === data.score && run.total === data.moveCount
    ? PASS
    : fail('The reported result does not match the trail');
};
