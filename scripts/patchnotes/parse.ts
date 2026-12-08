import { type HTMLElement, NodeType, parse } from "node-html-parser";

/** One changed power, item or rule, as written in the patch notes. */
export interface ChangeEntry {
  /** "El-Saka Suppressor", or null for loose lines ("Passive Health from Currency…"). */
  target: string | null;
  /** "Power", "Epic Weapon General Item", "Gadget"…, when the notes say it. */
  targetType: string | null;
  lines: string[];
}

export interface StadiumChange {
  /** Patch notes section, e.g. "Stadium Updates" or "Tank". */
  section: string;
  /** Hero name for hero updates, else the group title ("Item Changes", "General Changes"…). */
  group: string;
  hero: string | null;
  bugfix: boolean;
  entries: ChangeEntry[];
}

export interface PatchNote {
  /** YYYY-MM-DD */
  date: string;
  title: string;
  url: string;
  stadium: StadiumChange[];
}

const ROLE_SUBSECTION = /^(tank|damage|support)$/i;
const TYPED_TARGET = /^(.+?)\s+[-–—]\s+(.*\b(?:power|item|gadget)s?\b.*)$/i;

function text(el: HTMLElement): string {
  return el.text.replace(/\s+/g, " ").trim();
}

function elementChildren(el: HTMLElement): HTMLElement[] {
  return el.childNodes.filter((n): n is HTMLElement => n.nodeType === NodeType.ELEMENT_NODE);
}

/** Reads a block of `<p>Name - Type</p><ul><li>…</li></ul>` pairs. */
export function parseEntries(container: HTMLElement): ChangeEntry[] {
  const entries: ChangeEntry[] = [];
  let current: ChangeEntry | null = null;
  const addLine = (line: string) => {
    if (!line) return;
    if (!current) {
      current = { target: null, targetType: null, lines: [] };
      entries.push(current);
    }
    current.lines.push(line);
  };

  for (const child of elementChildren(container)) {
    const tag = child.tagName;
    if (tag === "UL" || tag === "OL") {
      for (const li of elementChildren(child).filter((c) => c.tagName === "LI")) addLine(text(li));
      continue;
    }
    const t = text(child);
    if (!t) continue;
    const typed = TYPED_TARGET.exec(t);
    if (typed) {
      current = { target: typed[1]!.trim(), targetType: typed[2]!.trim(), lines: [] };
      entries.push(current);
    } else if (tag === "P" && t.length < 60 && !/[.!:]$/.test(t)) {
      // Untyped heading such as "<p>Three Tap Tommygun</p>"
      current = { target: t, targetType: null, lines: [] };
      entries.push(current);
    } else {
      // A loose sentence: its own entry, so it is not attached to the previous target.
      current = null;
      addLine(t);
      current = null;
    }
  }
  return entries.filter((e) => e.lines.length > 0 || e.target);
}

const FIX_LINE = /^(fixed|in a previous update)\b/i;

/** A bug fix group: its title says so, or every line is a "Fixed …" line. */
function isBugfix(entries: ChangeEntry[], ...titles: string[]): boolean {
  const lines = entries.flatMap((e) => e.lines);
  return titles.some((t) => /bug/i.test(t)) || (lines.length > 0 && lines.every((l) => FIX_LINE.test(l)));
}

function groupsOf(section: HTMLElement, title: string): StadiumChange[] {
  const changes: StadiumChange[] = [];
  const description = section.querySelector(".PatchNotes-sectionDescription");
  if (description) {
    const entries = parseEntries(description);
    if (entries.length) changes.push({ section: title, group: title, hero: null, bugfix: isBugfix(entries, title), entries });
  }
  for (const hero of section.querySelectorAll(".PatchNotesHeroUpdate")) {
    const name = text(hero.querySelector(".PatchNotesHeroUpdate-name")!);
    const entries: ChangeEntry[] = [];
    const general = hero.querySelector(".PatchNotesHeroUpdate-generalUpdates");
    if (general) entries.push(...parseEntries(general));
    for (const ability of hero.querySelectorAll(".PatchNotesAbilityUpdate")) {
      const details = ability.querySelector(".PatchNotesAbilityUpdate-detailList");
      const lines = details ? parseEntries(details).flatMap((e) => e.lines) : [];
      entries.push({ target: text(ability.querySelector(".PatchNotesAbilityUpdate-name")!), targetType: null, lines });
    }
    changes.push({ section: title, group: name, hero: name, bugfix: isBugfix([], title), entries });
  }
  for (const update of section.querySelectorAll(".PatchNotesGeneralUpdate")) {
    const group = text(update.querySelector(".PatchNotesGeneralUpdate-title")!);
    const description = update.querySelector(".PatchNotesGeneralUpdate-description");
    const entries = description ? parseEntries(description) : [];
    if (entries.length) changes.push({ section: title, group, hero: null, bugfix: isBugfix(entries, title, group), entries });
  }
  return changes;
}

function patchDate(patch: HTMLElement): string {
  const anchor = patch.querySelector(".anchor")?.id ?? "";
  const fromId = /(\d{4}-\d{2}-\d{2})/.exec(anchor);
  if (fromId) return fromId[1]!;
  const label = text(patch.querySelector(".PatchNotes-date") ?? patch);
  const parsed = new Date(`${label} UTC`);
  if (Number.isNaN(parsed.getTime())) throw new Error(`Patch without a date: ${label.slice(0, 80)}`);
  return parsed.toISOString().slice(0, 10);
}

/**
 * Patches of one patch notes page, with their Stadium changes.
 * A Stadium section ("Stadium Updates", "Bug Fixes - Stadium Updates"…) owns the
 * "Tank" / "Damage" / "Support" sections that directly follow it. Elsewhere, only
 * update blocks titled "Stadium" (usually in "Bug Fixes") are kept.
 */
export function parsePatchNotes(html: string, pageUrl: string): PatchNote[] {
  const root = parse(html);
  return root.querySelectorAll(".PatchNotes-patch").map((patch) => {
    const date = patchDate(patch);
    const stadium: StadiumChange[] = [];
    let inStadium = false;
    for (const section of patch.querySelectorAll(".PatchNotes-section")) {
      const title = text(section.querySelector(".PatchNotes-sectionTitle") ?? section).slice(0, 120);
      if (/stadium/i.test(title)) inStadium = true;
      else if (!(inStadium && ROLE_SUBSECTION.test(title))) inStadium = false;

      if (inStadium) {
        stadium.push(...groupsOf(section, title));
        continue;
      }
      for (const update of section.querySelectorAll(".PatchNotesGeneralUpdate")) {
        const group = text(update.querySelector(".PatchNotesGeneralUpdate-title")!);
        const description = update.querySelector(".PatchNotesGeneralUpdate-description");
        if (!/stadium/i.test(group) || !description) continue;
        const entries = parseEntries(description);
        stadium.push({ section: title, group, hero: null, bugfix: isBugfix(entries, title, group), entries });
      }
    }
    return {
      date,
      title: text(patch.querySelector(".PatchNotes-patchTitle") ?? patch).slice(0, 200),
      url: `${pageUrl}#patch-${date}`,
      stadium,
    };
  });
}
