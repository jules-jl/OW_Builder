/**
 * Base profiles for heroes nobody wrote one for: weights from the hero's role and from the
 * abilities the wiki says each stat applies to, styles from Blizzard's example builds.
 * They are a starting point (`reviewed: false`), not a judgement: matchups are left empty.
 */
import type { Hero, Item, Profile, Role, Style, StyleMatchupsFile, CustomStylesFile } from "../../src/data/schema";
import { slugify } from "../wiki/stadium";

type Stats = Record<string, number>;

const round = (n: number) => Math.round(n * 100) / 100;

/** Survival and utility weights by role; the damage numbers are those of the hand-written Soldier: 76 profile. */
const ROLE_STATS: Record<Role, Stats> = {
  damage: {
    health: 0.12, armor: 0.14, shields: 0.13, healthArmorShields: 0.35, moveSpeed: 0.12,
    abilityDamageReduction: 0.3, weaponDamageReduction: 0.3, criticalDamage: 0.1, criticalDamageReduction: 0.03,
    knockbackResist: 0.01, slowResist: 0.02, ultimateCostReduction: 0.2, startingUltimateCharge: 0.06,
    gadgetCooldownReduction: 0.03, increasedDamageToBarriersAndDeployables: 0.01,
  },
  tank: {
    health: 0.2, armor: 0.22, shields: 0.2, healthArmorShields: 0.55, moveSpeed: 0.08,
    abilityDamageReduction: 0.4, weaponDamageReduction: 0.4, criticalDamage: 0.03, criticalDamageReduction: 0.05,
    knockbackResist: 0.05, slowResist: 0.04, ultimateCostReduction: 0.2, startingUltimateCharge: 0.06,
    gadgetCooldownReduction: 0.03, increasedDamageToBarriersAndDeployables: 0.03,
  },
  support: {
    health: 0.14, armor: 0.12, shields: 0.12, healthArmorShields: 0.35, moveSpeed: 0.12,
    abilityDamageReduction: 0.3, weaponDamageReduction: 0.3, criticalDamage: 0.03, criticalDamageReduction: 0.03,
    knockbackResist: 0.01, slowResist: 0.02, ultimateCostReduction: 0.25, startingUltimateCharge: 0.08,
    gadgetCooldownReduction: 0.03, increasedDamageToBarriersAndDeployables: 0.0,
  },
};

const WEAPON_STATS = ["weaponPower", "attackSpeed", "maxAmmo", "weaponLifesteal", "reloadSpeed", "meleeDamage"];
const ABILITY_STATS = ["abilityPower", "cooldownReduction", "abilityLifesteal"];

/** Stats an item must carry to be about weapons / about abilities, to weigh the two in a style. */
const isWeaponStat = (s: string) => ["weaponPower", "attackSpeed", "maxAmmo", "weaponLifesteal", "reloadSpeed"].includes(s);
const isAbilityStat = (s: string) => ABILITY_STATS.includes(s);

/** Ability shares: the first weapon-like ability carries most of the weapon part, the rest is split by order; abilities that no stat applies to get a token share. */
export function abilityShares(interactions: Hero["statInteractions"]): Record<string, number> {
  const weapons = interactions.filter((a) => a.stats.includes("weaponPower"));
  const skills = interactions.filter((a) => !a.stats.includes("weaponPower") && a.stats.some((s) => ABILITY_STATS.includes(s)));
  const rest = interactions.filter((a) => !weapons.includes(a) && !skills.includes(a));
  const weaponPart = weapons.length ? (skills.length ? 0.6 : 0.95) : 0;
  const skillPart = skills.length ? (weapons.length ? 0.37 : 0.95) : 0;

  const raw: Record<string, number> = {};
  const spread = (list: typeof weapons, part: number, head: number) => {
    list.forEach((a, i) => {
      const weight = list.length === 1 ? 1 : i === 0 ? head : (1 - head) / (list.length - 1);
      raw[a.ability] = part * weight;
    });
  };
  spread(weapons, weaponPart, 0.75);
  // The last skill is usually the ultimate: it counts for half.
  const skillWeights = skills.map((_, i) => (i === skills.length - 1 && skills.length > 1 ? 0.5 : 1));
  const total = skillWeights.reduce((a, b) => a + b, 0);
  skills.forEach((a, i) => (raw[a.ability] = skillPart * (skillWeights[i]! / total)));
  for (const a of rest) raw[a.ability] = 0.02;

  const sum = Object.values(raw).reduce((a, b) => a + b, 0) || 1;
  return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, round(v / sum)]));
}

/** Stat weights of a hero from its role and ability shares. A stat no ability of the hero accepts is worth nothing. */
export function statWeights(hero: Hero, role: Role, shares: Record<string, number>, buyableStats: string[]): Stats {
  const accepted = new Set(hero.statInteractions.flatMap((a) => a.stats));
  const weaponShare = hero.statInteractions.filter((a) => a.stats.includes("weaponPower")).reduce((s, a) => s + (shares[a.ability] ?? 0), 0);
  const abilityShare = Math.max(0, 1 - weaponShare);
  const weaponPower = 0.85 * weaponShare;

  const stats: Stats = {
    weaponPower,
    attackSpeed: 0.9 * weaponPower,
    maxAmmo: 0.14 * weaponShare,
    reloadSpeed: 0.2 * weaponShare,
    weaponLifesteal: 0.04 + 0.1 * weaponShare,
    meleeDamage: 0.02,
    abilityPower: 0.05 + 0.85 * abilityShare,
    cooldownReduction: 0.15 + 0.45 * abilityShare,
    abilityLifesteal: 0.03 + 0.12 * abilityShare,
    negativeEffectDuration: -0.02,
    incomingNegativeEffectDuration: -0.02,
    ...ROLE_STATS[role],
  };
  for (const s of [...WEAPON_STATS, ...ABILITY_STATS]) if (!accepted.has(s)) stats[s] = 0;
  // Every unscoped stat the hero can buy gets a weight, even 0, so nothing is silently missing.
  for (const s of buyableStats) stats[s] ??= 0;
  return Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, round(v)]));
}

interface ExampleBuild {
  name: string;
  description: string;
  powers: string[];
  early: string[];
  late: string[];
  flex: string[];
}

/** A style from one example build: weapon vs ability stats follow the items it buys, ability shares follow the abilities they affect. */
export function styleFromBuild(hero: Hero, build: ExampleBuild, base: Profile, items: Map<string, Item>): Style {
  const owned = [...build.early, ...build.late, ...build.flex].flatMap((id) => items.get(id) ?? []);
  let weapon = 0;
  let ability = 0;
  for (const item of owned) {
    for (const b of item.buffs) {
      if (isWeaponStat(b.stat)) weapon++;
      else if (isAbilityStat(b.stat)) ability++;
    }
  }

  const stats: Stats = {};
  if (weapon + ability > 0) {
    const r = weapon / (weapon + ability);
    const scale = (share: number) => Math.min(1.6, Math.max(0.4, 2 * share));
    stats.weaponPower = round((base.stats.weaponPower ?? 0) * scale(r));
    stats.abilityPower = round((base.stats.abilityPower ?? 0) * scale(1 - r));
  }

  // Items tied to an ability push that ability's share up.
  const byName = new Map(Object.keys(base.abilities).map((a) => [a.toLowerCase(), a]));
  const shares = { ...base.abilities };
  let tied = 0;
  for (const item of owned) {
    const name = item.affectedAbility && byName.get(item.affectedAbility.toLowerCase());
    if (name) {
      shares[name] = (shares[name] ?? 0) + 0.1;
      tied++;
    }
  }
  const sum = Object.values(shares).reduce((a, b) => a + b, 0) || 1;
  const abilities = tied ? Object.fromEntries(Object.entries(shares).map(([k, v]) => [k, round(v / sum)])) : {};

  return {
    id: slugify(build.name),
    name: build.name,
    description: build.description,
    stats,
    abilities,
    powers: build.powers,
    matchups: {},
    sources: `Build d'exemple Blizzard (wiki ${hero.wikiPage}). Pas de matchups : génération automatique, à compléter.`,
  };
}

export const GENERATED_NOTE =
  "Profil généré automatiquement (npm run profiles:generate) à partir du rôle, des capacités que le wiki associe à chaque stat et des builds d'exemple ; matchups des styles dans data/style-matchups.json. À relire : passer reviewed à true une fois ajusté.";

/** `powerIds`: the powers that exist; an example build may still name one the patches removed. */
export function generateProfile(hero: Hero, role: Role, items: Item[], powerIds?: Set<string>, styleMatchups?: StyleMatchupsFile, custom?: CustomStylesFile): Profile {
  const shares = abilityShares(hero.statInteractions);
  const buyable = items.filter((i) => i.hero === null || i.hero === hero.id);
  const buyableStats = [...new Set(buyable.flatMap((i) => i.buffs.filter((b) => !b.ability).map((b) => b.stat)))];
  const base: Profile = { hero: hero.id, notes: GENERATED_NOTE, reviewed: false, stats: statWeights(hero, role, shares, buyableStats), abilities: shares, styles: [] };
  const byId = new Map(items.map((i) => [i.id, i]));
  const styles = hero.exampleBuilds.map((b) => {
    const style = styleFromBuild(hero, { ...b, powers: powerIds ? b.powers.filter((id) => powerIds.has(id)) : b.powers }, base, byId);
    const written = styleMatchups?.styles[hero.id]?.[style.id];
    if (!written) return style;
    return { ...style, matchups: written.matchups, ...(written.burst !== undefined ? { burst: written.burst } : {}), sources: `Build d'exemple Blizzard (wiki ${hero.wikiPage}). Matchups : estimations (${written.why}), voir data/style-matchups.json.` };
  });
  return { ...base, styles: [...styles, ...(custom?.styles[hero.id] ?? [])] };
}
