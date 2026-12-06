import User from '@/models/User';

/** Numeric User fields that are not stats (never reset from the admin page). */
const NOT_STATS = new Set(['avatarVersion', 'pinVersion', 'pinFailCount', '__v']);

/** Every numeric stat field on User (scores, best times, wins/totals), read from the schema. */
export function statFields(): string[] {
  const out: string[] = [];
  User.schema.eachPath((path, type) => {
    if (type.instance === 'Number' && !path.includes('.') && !NOT_STATS.has(path)) out.push(path);
  });
  return out.sort();
}
