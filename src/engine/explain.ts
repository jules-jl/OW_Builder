import type { HeroTag, ItemTag } from "../data/schema";
import type { Indexed } from "./data";
import type { MatchupReason } from "./style";
import type { Reason } from "./value";

const HERO_TAG_LABELS: Record<HeroTag, string> = {
  healer: "les soigneurs",
  selfSustain: "l'auto-soin",
  overhealth: "le surplus de vie",
  armor: "l'armure",
  shields: "les boucliers",
  barrier: "les barrières",
  deployables: "les objets posés (tourelles…)",
  flying: "les héros volants",
  dive: "le dive",
  mobile: "les héros mobiles",
  melee: "le corps à corps",
  cc: "le contrôle (étourdissements, hinder…)",
  burst: "le burst",
  crit: "les coups critiques",
  longRange: "la longue portée",
  abilityDamage: "les dégâts de capacité sans visée (Juno, Moira en puissance de capacité)",
};

const TAG_LABELS: Record<ItemTag, string> = {
  antiHeal: "anti-soin",
  antiOverhealth: "anti-surplus de vie",
  antiArmor: "anti-armure",
  antiShield: "anti-boucliers",
  antiBarrier: "anti-barrières",
  antiAir: "anti-aérien",
  antiDive: "anti-dive",
  crowdControl: "ralentissement / contrôle",
  antiCC: "résistance au contrôle",
  antiBurst: "survie au burst",
  antiCrit: "anti-critiques",
  antiTank: "anti-tank",
  requiresHealing: "soins alliés",
};

const PHASE_LABELS = { early: "début de partie", late: "fin de partie", flex: "au choix" };

export function tagLabel(tag: ItemTag): string {
  return TAG_LABELS[tag];
}

function names(data: Indexed, ids: string[], max = 3): string {
  const shown = ids.slice(0, max).map((id) => data.hero(id).name);
  return ids.length > max ? `${shown.join(", ")}…` : shown.join(", ");
}

function signed(value: number, unit: string): string {
  const suffix = unit === "percent" ? " %" : unit === "seconds" ? " s" : "";
  return `${value > 0 ? "+" : ""}${value}${suffix}`;
}

/** One reason as a short French sentence, e.g. « anti-soin : Moira, Juno en face ». */
export function formatReason(data: Indexed, reason: Reason): string {
  switch (reason.kind) {
    case "stat": {
      const b = reason.buff;
      return `${b.ability ? `[${b.ability}] ` : ""}${b.label} ${signed(b.value, b.unit)}`;
    }
    case "effect":
      return "effet de l'objet";
    case "counter": {
      const covered = reason.coveredBy.length ? ` (déjà en partie couvert par ${names(data, reason.coveredBy)})` : "";
      return `${tagLabel(reason.tag)} : ${names(data, reason.enemies)} en face${covered}`;
    }
    case "synergy":
      return `synergie avec ${data.power(reason.power).name} (${reason.ability})`;
    case "ability":
      return `renforce ${reason.ability} (${Math.round(reason.share * 100)} % de ton impact)`;
    case "example":
      return `utilisé dans le build d'exemple « ${reason.build} »`;
    case "style":
      return `pouvoir clé du style ${reason.style}`;
    case "styleBuild":
      return `dans le build ${reason.style} (${PHASE_LABELS[reason.phase]})`;
  }
}

/** A style's matchup, e.g. « bon contre les barrières (Reinhardt, Brigitte) : +8 % ». */
export function formatMatchup(data: Indexed, m: MatchupReason): string {
  const percent = Math.round(m.delta * 100);
  const sign = percent > 0 ? "+" : "";
  return `${m.delta > 0 ? "bon" : "faible"} contre ${HERO_TAG_LABELS[m.tag]} (${names(data, m.enemies)}) : ${sign}${percent} %`;
}

/** The main reasons, strongest first, as text. */
export function explain(data: Indexed, reasons: Reason[], max = 3): string[] {
  return [...reasons]
    .filter((r) => r.points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, max)
    .map((r) => formatReason(data, r));
}
