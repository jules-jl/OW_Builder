import type { ItemTag } from "../data/schema";
import type { Indexed } from "./data";
import type { Reason } from "./value";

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
  }
}

/** The main reasons, strongest first, as text. */
export function explain(data: Indexed, reasons: Reason[], max = 3): string[] {
  return [...reasons]
    .filter((r) => r.points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, max)
    .map((r) => formatReason(data, r));
}
