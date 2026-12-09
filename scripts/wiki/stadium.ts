import type { Buff, ExampleBuild, Item, ItemCategory, Power, Rarity } from "../../src/data/schema";
import { cleanMarkup, findTemplates, stripComments, type Template } from "./wikitext";

const FILE_PATH = "https://overwatch.fandom.com/wiki/Special:FilePath/";

export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function camelCase(label: string): string {
  const words = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ");
  return words.map((w, i) => (i === 0 ? w : w[0]!.toUpperCase() + w.slice(1))).join("");
}

/** "Fawkes' Funny Fuel™" stays as is; "Gachabomb (Power)" → "Gachabomb". */
function displayName(raw: string): string {
  return cleanMarkup(raw).replace(/\s*\((Power|Item)\)$/, "");
}

/** File name behind a Special:FilePath URL written by imageUrl, or null. */
export function fileOfImageUrl(url: string | undefined): string | null {
  return url?.startsWith(FILE_PATH) ? decodeURIComponent(url.slice(FILE_PATH.length)) : null;
}

/** Special:FilePath URL of a wiki file; data-update downloads it (downloadIcons). */
function imageUrl(file: string | undefined): string | undefined {
  if (!file || !/\.(png|jpe?g|gif|webp)$/i.test(file)) return undefined;
  return FILE_PATH + encodeURIComponent(file.replace(/ /g, "_"));
}

/** Parses "Health;;25::Weapon Power;;5%::[Frag Launcher] Bounce Distance;;25%" (value first is accepted too). */
export function parseBuffs(raw: string | undefined): Buff[] {
  if (!raw) return [];
  return raw
    .split("::")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      // Usually "Label;;25%", sometimes value first: "50% [Void Accelerator] Projectile Size".
      const valueFirst = part.includes(";;") ? null : /^([+-]?\d+(?:\.\d+)?\s*(?:%|s)?)\s+(.+)$/.exec(part);
      const [rawLabel = "", rawValue = ""] = valueFirst
        ? [valueFirst[2]!.trim(), valueFirst[1]!.replace(/\s+/g, "")]
        : part.split(";;").map((s) => s.trim());
      const value = /^([+-]?\d+(?:\.\d+)?)\s*(%|s)?$/.exec(rawValue);
      if (!value) throw new Error(`Unreadable buff value "${part}"`);
      const scoped = /^\[([^\]]+)\]\s*(.+)$/.exec(rawLabel);
      const label = cleanMarkup(scoped ? scoped[2]! : rawLabel);
      const buff: Buff = {
        stat: camelCase(label),
        label,
        value: Number(value[1]),
        unit: value[2] === "%" ? "percent" : value[2] === "s" ? "seconds" : "flat",
      };
      if (scoped) buff.ability = scoped[1]!;
      return buff;
    });
}

function isRemoved(t: Template): boolean {
  const flag = t.named.removed ?? t.named.rempved;
  if (flag && flag !== "0") return true;
  if (t.sections.some((s) => /removed/i.test(s))) return true;
  return /Removed in /i.test(t.named.ability_details ?? "");
}

const CATEGORIES: Record<string, ItemCategory> = {
  Weapon: "weapon",
  Ability: "ability",
  Survival: "survival",
};

function itemCategory(type: string): ItemCategory {
  if (type === "Gadget") return "gadget";
  const cat = CATEGORIES[type.split(";;")[1]?.trim() ?? ""];
  if (!cat) throw new Error(`Unknown item type "${type}"`);
  return cat;
}

function optional(text: string | undefined): string | undefined {
  const cleaned = text ? cleanMarkup(text) : "";
  return cleaned || undefined;
}

export interface PageContent {
  items: Item[];
  powers: Power[];
  passives: { name: string; description: string }[];
  /** Names of removed entries, kept to recognise them in example builds. */
  removed: string[];
}

/**
 * Reads every {{Ability details}} of a Stadium page.
 * `hero` is the hero id, or null for the general items page.
 */
export function parseAbilityPage(wikitext: string, hero: string | null): PageContent {
  const content: PageContent = { items: [], powers: [], passives: [], removed: [] };

  for (const t of findTemplates(wikitext, "Ability details")) {
    const p = t.named;
    const name = displayName(p.ability_name ?? "");
    const type = (p.ability_type ?? "").trim();
    const where = `${hero ?? "general"} / ${name}`;
    if (!name) throw new Error(`Ability without a name on ${hero ?? "general"} page`);

    if (isRemoved(t)) {
      content.removed.push(name);
      continue;
    }

    const common = {
      id: hero ? `${hero}-${slugify(name)}` : slugify(name),
      name,
      description: optional(p.official_description) ?? "",
      details: optional(p.ability_details),
      affectedAbility: optional(p.affected_ability),
      image: imageUrl(p.ability_image),
    };

    if (type === "Stadium Power") {
      if (!hero) throw new Error(`Power outside of a hero page: ${where}`);
      content.powers.push({ ...common, hero });
    } else if (type === "Stadium Passive") {
      content.passives.push({ name: name.replace(/^Stadium:\s*/, ""), description: common.description });
    } else if (/Item|Gadget/.test(type)) {
      const cost = Number(p.stadium_cost);
      const rarity = (p.stadium_rarity ?? "").toLowerCase() as Rarity;
      try {
        content.items.push({
          ...common,
          hero,
          category: itemCategory(type),
          rarity,
          cost,
          buffs: parseBuffs(p.stadium_buffs),
        });
      } catch (e) {
        throw new Error(`${where}: ${(e as Error).message}`);
      }
    } else {
      throw new Error(`Unknown ability type "${type}" for ${where}`);
    }
  }
  return content;
}

/** Latest date in the page's {{PatchTableElement|YYYY-MM-DD|…}} change log. */
export function lastPatchDate(wikitext: string): string | null {
  const dates = [...wikitext.matchAll(/\{\{\s*PatchTableElement\s*\|\s*(\d{4}-\d{2}-\d{2})/g)].map((m) => m[1]!);
  return dates.sort().at(-1) ?? null;
}

/** Rows of {{StadiumAbilityInteractions/row|Ability|weaponPower=1|…}}. */
export function parseStatInteractions(wikitext: string): { ability: string; stats: string[] }[] {
  return findTemplates(wikitext, "StadiumAbilityInteractions/row").map((t) => ({
    ability: cleanMarkup(t.positional[0] ?? ""),
    stats: Object.entries(t.named)
      .filter(([, v]) => v === "1")
      .map(([k]) => k),
  }));
}

/** Name an entry of a build list points to: "{{sl|X|text=Y}}" → X, "{{sl||name=X (Power)}}" → X. */
export function linkTarget(entry: string): string {
  const link = /^\s*\{\{\s*[sa]l\s*\|([^{}]*)\}\}/.exec(entry);
  if (!link) return displayName(entry);
  const args = link[1]!.split("|").map((a) => a.trim());
  const name = args.find((a) => a.startsWith("name="))?.slice(5) ?? args.find((a) => a && !/^\w+=/.test(a)) ?? "";
  return displayName(name);
}

/**
 * The "Example Builds" section: one ### heading per build, then ####/##### lists
 * of {{sl|Name}} for powers, early game, late game and flex.
 * `resolve` maps a wiki name to a known id, or null when unknown.
 */
export function parseExampleBuilds(wikitext: string, resolve: (name: string) => string | null): ExampleBuild[] {
  const text = stripComments(wikitext);
  const start = text.search(/^==\s*Example Builds\s*==/m);
  if (start === -1) return [];
  const rest = text.slice(start).split("\n").slice(1);
  const builds: ExampleBuild[] = [];
  let build: ExampleBuild | null = null;
  let list: "powers" | "early" | "late" | "flex" | null = null;

  for (const line of rest) {
    if (/^==[^=]/.test(line)) break; // next level-2 section
    const heading = /^(={3,6})\s*(.*?)\s*=+\s*$/.exec(line);
    if (heading) {
      const title = heading[2]!.toLowerCase();
      if (heading[1]!.length === 3) {
        build = { name: cleanMarkup(heading[2]!), description: "", powers: [], early: [], late: [], flex: [] };
        builds.push(build);
        list = null;
      } else if (title.startsWith("power")) list = "powers";
      else if (title.startsWith("early")) list = "early";
      else if (title.startsWith("late")) list = "late";
      else if (title.startsWith("flex")) list = "flex";
      else list = null;
      continue;
    }
    if (!build) continue;
    const entry = /^\*\s*(.+)$/.exec(line);
    if (entry && list) {
      const id = resolve(linkTarget(entry[1]!));
      if (id) build[list].push(id);
    } else if (!list && line.trim()) {
      build.description = (build.description + " " + cleanMarkup(line)).trim();
    }
  }
  return builds;
}

/** Heroes whose portrait file does not follow the `Icon-<Name>.png` pattern on the wiki. */
const HERO_ICON_EXCEPTIONS: Record<string, string> = { kiriko: "Icon-kiriko.png", "soldier-76": "Icon-Soldier_76.png" };

/** Wiki file of a hero's portrait. */
export function heroIconFile(id: string, name: string): string {
  return HERO_ICON_EXCEPTIONS[id] ?? `Icon-${name.replace(/ /g, "_")}.png`;
}
