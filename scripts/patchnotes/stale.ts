import { slugify } from "../wiki/stadium";
import type { ChangeEntry, PatchNote } from "./parse";

export interface KnownHero {
  id: string;
  name: string;
  /** Latest change date on the hero's wiki page. */
  lastPatchDate: string | null;
}

export interface KnownEntity {
  id: string;
  name: string;
  hero: string | null;
  kind: "item" | "power";
}

export interface OverrideRef {
  kind: "item" | "power";
  id: string;
  /** Official patch the override reflects (YYYY-MM-DD). */
  patch?: string;
  /** What must be checked in game. */
  verify?: string;
}

export type ChangeStatus =
  /** A known power or item changed after the wiki's last update. */
  | "changed"
  /** The patch removes something the data still has. */
  | "removed"
  /** The patch adds something the data does not have. */
  | "new"
  /** Named in the patch, but not found in the data. */
  | "unknown"
  /** A line without a target: base hero values or Stadium-wide rules. */
  | "other"
  /** An override already reflects this patch. */
  | "covered";

export interface StaleChange {
  date: string;
  patchTitle: string;
  url: string;
  group: string;
  entry: ChangeEntry;
  /** Matching item or power id, when found. */
  id: string | null;
  kind: "item" | "power" | null;
  status: ChangeStatus;
}

export interface StaleReport {
  latestPatch: { date: string; title: string } | null;
  heroes: { id: string; name: string; wikiDate: string | null; changes: StaleChange[] }[];
  /** Changes to general items, compared with the Stadium/Items wiki page. */
  generalItems: StaleChange[];
  /** Stadium-wide changes (economy, rules…), newer than the general items page. */
  rules: StaleChange[];
  /** Heroes in Stadium patch notes that the wiki does not have yet. */
  unknownHeroes: { name: string; changes: StaleChange[] }[];
  bugfixes: StaleChange[];
  /** Overrides older than the wiki's last update of the same page: probably no longer needed. */
  obsoleteOverrides: (OverrideRef & { wikiDate: string })[];
  /** Overrides with values that could not be sourced. */
  toVerify: (OverrideRef & { verify: string })[];
  /** Per hero id: date of the oldest change not yet in the data. */
  staleSince: Record<string, string>;
}

/** Name key that ignores case, accents, punctuation and "(Power)" suffixes: "Three Tap Tommy-Gun" = "Three Tap Tommygun". */
export function nameKey(name: string): string {
  return slugify(name.replace(/\((power|item)\)\s*$/i, "")).replace(/-/g, "");
}

/** "Power" → power, "Epic Weapon Hero Item" / "Gadget" → item, otherwise unknown. */
export function kindOfType(targetType: string | null): "item" | "power" | null {
  if (!targetType) return null;
  if (/power/i.test(targetType)) return "power";
  if (/item|gadget/i.test(targetType)) return "item";
  return null;
}

/** `kindChanged`: only an entity of the other kind has this name (a power turned into an item, or the reverse). */
function statusOf(entry: ChangeEntry, found: KnownEntity | undefined, kindChanged: boolean): ChangeStatus {
  if (!entry.target) return "other";
  const first = entry.lines[0] ?? "";
  if (found) return /^removed\.?$/i.test(first) ? "removed" : "changed";
  if (kindChanged || /^(new\b|reworked (to|from) )/i.test(first)) return "new";
  return "unknown";
}

export function analyzeStaleness(input: {
  patches: PatchNote[];
  heroes: KnownHero[];
  entities: KnownEntity[];
  /** Latest change date on the wiki's Stadium/Items page. */
  itemsPageDate: string | null;
  overrides: OverrideRef[];
}): StaleReport {
  const { patches, heroes, entities, itemsPageDate, overrides } = input;
  const heroByKey = new Map(heroes.map((h) => [nameKey(h.name), h]));
  const heroById = new Map(heroes.map((h) => [h.id, h]));
  const entitiesByKey = new Map<string, KnownEntity[]>();
  for (const e of entities) entitiesByKey.set(nameKey(e.name), [...(entitiesByKey.get(nameKey(e.name)) ?? []), e]);

  const isNewer = (date: string, ref: string | null) => ref === null || date > ref;
  const covered = (s: StaleChange) =>
    s.id !== null && overrides.some((o) => o.id === s.id && o.kind === s.kind && o.patch && o.patch >= s.date);

  const report: StaleReport = {
    latestPatch: null,
    heroes: heroes.map((h) => ({ id: h.id, name: h.name, wikiDate: h.lastPatchDate, changes: [] })),
    generalItems: [],
    rules: [],
    unknownHeroes: [],
    bugfixes: [],
    obsoleteOverrides: [],
    toVerify: overrides.filter((o): o is OverrideRef & { verify: string } => !!o.verify),
    staleSince: {},
  };
  const heroReport = new Map(report.heroes.map((h) => [h.id, h]));
  const oldestWikiDate = [itemsPageDate, ...heroes.map((h) => h.lastPatchDate)].filter((d): d is string => !!d).sort()[0] ?? null;

  const sorted = [...patches].sort((a, b) => a.date.localeCompare(b.date));
  const last = sorted.at(-1);
  if (last) report.latestPatch = { date: last.date, title: last.title };

  for (const patch of sorted) {
    for (const change of patch.stadium) {
      const changeHero = change.hero ? heroByKey.get(nameKey(change.hero)) : undefined;
      for (const entry of change.entries) {
        const make = (found: KnownEntity | undefined, kindChanged = false): StaleChange => {
          const s: StaleChange = {
            date: patch.date,
            patchTitle: patch.title,
            url: patch.url,
            group: change.group,
            entry,
            id: found?.id ?? null,
            kind: found?.kind ?? null,
            status: statusOf(entry, found, kindChanged),
          };
          if (covered(s)) s.status = "covered";
          return s;
        };

        if (change.bugfix) {
          if (oldestWikiDate === null || isNewer(patch.date, oldestWikiDate)) report.bugfixes.push(make(undefined));
          continue;
        }
        if (change.hero && !changeHero) {
          let unknown = report.unknownHeroes.find((u) => u.name === change.hero);
          if (!unknown) report.unknownHeroes.push((unknown = { name: change.hero, changes: [] }));
          unknown.changes.push(make(undefined));
          continue;
        }

        const sameName = entry.target ? (entitiesByKey.get(nameKey(entry.target)) ?? []) : [];
        const kind = kindOfType(entry.targetType);
        const candidates = kind ? sameName.filter((e) => e.kind === kind) : sameName;
        const found = changeHero
          ? (candidates.find((e) => e.hero === changeHero.id) ?? candidates.find((e) => e.hero === null))
          : candidates[0];
        const heroId = changeHero?.id ?? found?.hero ?? null;
        const stale = make(found, !found && sameName.length > 0);

        if (heroId) {
          if (isNewer(patch.date, heroById.get(heroId)?.lastPatchDate ?? null)) heroReport.get(heroId)!.changes.push(stale);
        } else if (isNewer(patch.date, itemsPageDate)) {
          (entry.target ? report.generalItems : report.rules).push(stale);
        }
      }
    }
  }

  for (const h of report.heroes) {
    const pending = h.changes.filter((c) => c.status !== "covered");
    if (pending.length) report.staleSince[h.id] = pending[0]!.date;
  }

  const entityById = new Map(entities.map((e) => [`${e.kind}:${e.id}`, e]));
  for (const o of overrides) {
    if (!o.patch) continue;
    const e = entityById.get(`${o.kind}:${o.id}`);
    const wikiDate = e?.hero ? heroById.get(e.hero)?.lastPatchDate : itemsPageDate;
    if (wikiDate && wikiDate >= o.patch) report.obsoleteOverrides.push({ ...o, wikiDate });
  }

  return report;
}

const STATUS_LABEL: Record<ChangeStatus, string> = {
  changed: "modifié",
  removed: "**retiré**",
  new: "**nouveau**",
  unknown: "introuvable",
  other: "général",
  covered: "✔ override",
};

function renderChange(c: StaleChange): string {
  const what = c.entry.target ? `**${c.entry.target}**${c.entry.targetType ? ` (${c.entry.targetType})` : ""}` : c.group;
  const id = c.id ? ` \`${c.id}\`` : "";
  const lines = c.entry.lines.map((l) => `    - ${l}`).join("\n");
  return `- [${c.date}](${c.url}) ${what}${id} — ${STATUS_LABEL[c.status]}${lines ? `\n${lines}` : ""}`;
}

/** Markdown report, in French (read by the user). */
export function renderStaleReport(report: StaleReport, generatedAt: string): string {
  const out: string[] = [];
  const staleHeroes = report.heroes.filter((h) => report.staleSince[h.id]);
  out.push("# Données Stadium peut-être obsolètes", "");
  out.push(`Généré le ${generatedAt.slice(0, 10)} par \`npm run data:update\`. Ne pas éditer : les corrections vont dans \`data/overrides/\`.`, "");
  out.push(
    `Dernier patch officiel lu : ${report.latestPatch ? `${report.latestPatch.date} (${report.latestPatch.title})` : "aucun"}.`,
    "",
  );
  out.push("## Résumé", "");
  out.push(`- Héros en retard sur les patchnotes : ${staleHeroes.length} / ${report.heroes.length}`);
  out.push(`- Changements d'objets généraux non repris : ${report.generalItems.filter((c) => c.status !== "covered").length}`);
  out.push(`- Changements de règles Stadium : ${report.rules.length}`);
  out.push(`- Héros absents du wiki : ${report.unknownHeroes.map((u) => u.name).join(", ") || "aucun"}`);
  out.push(`- Overrides probablement inutiles : ${report.obsoleteOverrides.length}`);
  out.push(`- Valeurs à vérifier en jeu : ${report.toVerify.length}`, "");

  if (staleHeroes.length) {
    out.push("| Héros | Dernière date wiki | En retard depuis | Changements |", "|---|---|---|---|");
    for (const h of staleHeroes) {
      out.push(`| ${h.name} | ${h.wikiDate ?? "?"} | ${report.staleSince[h.id]} | ${h.changes.filter((c) => c.status !== "covered").length} |`);
    }
    out.push("");
  }

  if (report.obsoleteOverrides.length) {
    out.push("## Overrides probablement inutiles", "");
    for (const o of report.obsoleteOverrides) out.push(`- ${o.kind} \`${o.id}\` : patch ${o.patch}, wiki à jour au ${o.wikiDate}`);
    out.push("");
  }

  if (report.toVerify.length) {
    out.push("## À vérifier en jeu", "");
    for (const o of report.toVerify) out.push(`- ${o.kind} \`${o.id}\` : ${o.verify}`);
    out.push("");
  }

  if (report.rules.length) {
    out.push("## Règles Stadium (à reporter dans rules.json)", "");
    out.push(...report.rules.map(renderChange), "");
  }

  if (report.generalItems.length) {
    out.push("## Objets généraux", "");
    out.push(...report.generalItems.map(renderChange), "");
  }

  for (const h of staleHeroes) {
    out.push(`## ${h.name} (wiki : ${h.wikiDate ?? "?"})`, "");
    out.push(...h.changes.map(renderChange), "");
  }

  for (const u of report.unknownHeroes) {
    out.push(`## ${u.name} (absent du wiki)`, "");
    out.push(...u.changes.map(renderChange), "");
  }

  if (report.bugfixes.length) {
    out.push("## Corrections de bugs (pour info)", "");
    out.push(...report.bugfixes.map(renderChange), "");
  }
  return out.join("\n");
}
