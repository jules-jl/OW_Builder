import type { Item, ItemTag } from "../../src/data/schema";

/**
 * First guess of an item's tags from its buffs and description.
 * The result is written to data/tags/items.json, then reviewed by hand.
 */
interface Rule {
  tag: ItemTag;
  /** Matched against the description and details. */
  text?: RegExp;
  /** Matched against buff stat ids. */
  stat?: RegExp;
}

const RULES: Rule[] = [
  { tag: "antiHeal", text: /healing reduction/i },
  { tag: "antiOverhealth", text: /overhealth reduction|reduces the enemy's existing overhealth/i },
  { tag: "antiArmor", text: /armor's damage reduction|ignore[^.]*armor|damage to shields or armor/i },
  { tag: "antiShield", text: /damage to shields/i },
  { tag: "antiBarrier", text: /barriers? (or|and) deployables/i, stat: /barriers?AndDeployables/i },
  { tag: "antiAir", text: /airborne/i },
  { tag: "antiDive", text: /enemy within \d+m|knockback (all )?enemies|knocking up enemies/i },
  { tag: "crowdControl", text: /\b(slows?|slowing|hinders?|stuns?|knocks? up|pulls? (in )?enemies|pulls enemies)\b/i },
  {
    tag: "antiCC",
    text: /cleanse|unstoppable|when you are (stunned|slept|hindered)|affected by stun/i,
    stat: /negativeEffectDuration|knockbackResist|slowResist/i,
  },
  {
    tag: "antiBurst",
    text: /would reduce you below|pre-mitigation damage at once|prevent \d+% of incoming damage|damage reduction/i,
    stat: /^(ability|weapon)?DamageReduction$/i,
  },
  { tag: "antiCrit", stat: /^criticalDamageReduction$/ },
  { tag: "antiTank", text: /bonus max life the target has|target's current life/i },
  { tag: "requiresHealing", text: /healing an ally|weapon healing/i },
];

export function suggestItemTags(item: Pick<Item, "description" | "details" | "buffs">): ItemTag[] {
  const text = `${item.description}\n${item.details ?? ""}`;
  const stats = item.buffs.map((b) => b.stat);
  return RULES.filter((r) => (r.text && r.text.test(text)) || (r.stat && stats.some((s) => r.stat!.test(s)))).map((r) => r.tag);
}
