import type { Role } from "../data/schema";

/** Most heroes of each role in a team; differs by mode (rules.json). */
export type RoleLimits = Record<Role, number>;

/** Roles with no seat left, given the heroes already placed in a team (empty slots are null). */
export function fullRoles(team: (string | null)[], roleOf: (hero: string) => Role, limits: RoleLimits): Set<Role> {
  const used: Record<Role, number> = { tank: 0, damage: 0, support: 0 };
  for (const id of team) if (id) used[roleOf(id)]++;
  return new Set((Object.keys(used) as Role[]).filter((r) => used[r] >= limits[r]));
}
