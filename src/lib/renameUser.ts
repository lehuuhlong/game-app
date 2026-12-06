/**
 * Rename an account and carry the new name into its match history. Shared by the owner's
 * rename (PATCH /api/auth/login) and the admin page.
 */

import User from '@/models/User';
import Match from '@/models/Match';
import { sanitizeUsername, usernameKey, validateUsername } from '@/lib/username';

type UserDoc = InstanceType<typeof User>;

export type RenameResult =
  | { ok: true; user: UserDoc; oldUsername: string }
  | { ok: false; status: number; error: string };

export async function renameUser(id: string, newUsername: unknown): Promise<RenameResult> {
  const err = validateUsername(newUsername);
  if (err) return { ok: false, status: 400, error: err };

  const cleanUsername = sanitizeUsername(newUsername as string);
  const key = usernameKey(cleanUsername);
  // Another account with this name, in any case or look-alike spelling, already has it
  const existing = await User.findOne({ $or: [{ username: cleanUsername }, { usernameKey: key }] }).select('_id');
  if (existing && existing._id.toString() !== id) {
    return { ok: false, status: 409, error: 'Username already taken' };
  }

  const user = await User.findById(id);
  if (!user) return { ok: false, status: 404, error: 'User not found' };

  const oldUsername = user.username;
  user.username = cleanUsername;
  try {
    await user.save();
  } catch (saveErr) {
    // Another account took the name between the check and the save (unique indexes)
    if ((saveErr as { code?: number })?.code === 11000) {
      return { ok: false, status: 409, error: 'Username already taken' };
    }
    throw saveErr;
  }

  // 1. Update all matches where this user played by userId
  await Match.updateMany(
    { 'players.userId': user._id },
    { $set: { 'players.$[elem].username': cleanUsername } },
    { arrayFilters: [{ 'elem.userId': user._id }] }
  );

  // 2. Old matches stored only the name: claim the ones under the old name that no account
  //    owns yet (never rows already linked to another player).
  if (oldUsername && oldUsername !== cleanUsername) {
    const unowned = { username: oldUsername, isBot: { $ne: true }, userId: null };
    await Match.updateMany(
      { players: { $elemMatch: unowned } },
      {
        $set: {
          'players.$[elem].username': cleanUsername,
          'players.$[elem].userId': user._id,
        },
      },
      { arrayFilters: [{ 'elem.username': oldUsername, 'elem.isBot': { $ne: true }, 'elem.userId': null }] }
    );
  }

  return { ok: true, user, oldUsername };
}
