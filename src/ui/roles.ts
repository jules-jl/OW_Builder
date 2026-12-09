import type { Role } from "../data/schema";

/** Heroes per team in a Stadium match (wiki, Role Queue): 1 tank, 2 damage, 2 support. */
export const ROLE_LIMITS: Record<Role, number> = { tank: 1, damage: 2, support: 2 };

/** Roles with no seat left, given the heroes already placed in a team (empty slots are null). */
export function fullRoles(team: (string | null)[], roleOf: (hero: string) => Role): Set<Role> {
  const used: Record<Role, number> = { tank: 0, damage: 0, support: 0 };
  for (const id of team) if (id) used[roleOf(id)]++;
  return new Set((Object.keys(used) as Role[]).filter((r) => used[r] >= ROLE_LIMITS[r]));
}
