import type { Hero, Item, Power } from "../../data/schema";

const CATEGORY: Record<Item["category"], [string, string]> = {
  weapon: ["A", "Arme"],
  ability: ["C", "Capacité"],
  survival: ["S", "Survie"],
  gadget: ["G", "Gadget"],
};
export const CATEGORY_ORDER: Item["category"][] = ["weapon", "ability", "survival", "gadget"];

/** Category of an item as a small coloured label. */
export function CategoryTag({ category }: { category: Item["category"] }) {
  return <span class={`cat ${category}`}>{CATEGORY[category][1]}</span>;
}

const RARITY: Record<Item["rarity"], string> = { common: "commun", rare: "rare", epic: "épique" };

/** Wiki icon (downloaded to /icons); items without one get a badge: rarity colour, category letter. */
export function ItemIcon({ item }: { item: Item }) {
  const [letter, category] = CATEGORY[item.category];
  const title = `${item.name} (${category}, ${RARITY[item.rarity]})`;
  if (item.image) return <img class={`icon ${item.rarity}`} src={item.image} alt={item.name} title={title} loading="lazy" />;
  return (
    <span class={`icon badge ${item.rarity}`} title={title}>
      {letter}
    </span>
  );
}

export function PowerIcon({ power }: { power: Power }) {
  if (power.image) return <img class="icon power-icon" src={power.image} alt={power.name} title={power.name} loading="lazy" />;
  return (
    <span class="icon badge power-icon" title={power.name}>
      {power.name.charAt(0)}
    </span>
  );
}

/** Round hero portrait; the initial stands in when the wiki has none. */
export function Portrait({ hero, size = 40, class: cls = "" }: { hero: Hero; size?: number; class?: string }) {
  const style = { width: `${size}px`, height: `${size}px` };
  if (hero.image) return <img class={`portrait ${cls}`} style={style} src={hero.image} alt={hero.name} title={hero.name} />;
  return (
    <span class={`portrait ${cls}`} style={style} title={hero.name}>
      {hero.name.charAt(0)}
    </span>
  );
}
