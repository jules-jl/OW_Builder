import { parse } from "node-html-parser";
import { describe, expect, it } from "vitest";
import { parseEntries, parsePatchNotes } from "./parse";

// Trimmed excerpts of overwatch.blizzard.com/en-us/news/patch-notes/live/2026/07/ and /2026/10/ (2026-12-08).
const HTML = `<div class="PatchNotes-list">
<div class="PatchNotes-patch PatchNotes-live"><div class="anchor" id="patch-2026-07-28"></div>
<div class="PatchNotes-labels"><div class="PatchNotes-date">July 28, 2026</div></div>
<h3 class="PatchNotes-patchTitle">Overwatch Retail Patch Notes – July 28, 2026</h3>
<div class="PatchNotes-section PatchNotes-section-generic_update"><h4 class="PatchNotes-sectionTitle">Stadium</h4>
<div class="PatchNotes-sectionDescription"><ul><li>Fixed a bug with Three Tap Tommy Gun on D.Va.</li></ul></div></div>
</div>
<div class="PatchNotes-patch PatchNotes-live"><div class="anchor" id="patch-2026-07-14"></div>
<div class="PatchNotes-labels"><div class="PatchNotes-date">July 14, 2026</div></div>
<h3 class="PatchNotes-patchTitle">Overwatch Retail Patch Notes – July 14, 2026</h3>
<div class="PatchNotes-section PatchNotes-section-hero_update"><h4 class="PatchNotes-sectionTitle">Tank</h4>
<div class="PatchNotesHeroUpdate"><div class="PatchNotesHeroUpdate-header"><h5 class="PatchNotesHeroUpdate-name">Wrecking Ball</h5></div>
<div class="PatchNotesHeroUpdate-body"><div class="PatchNotesHeroUpdate-abilitiesList"><div class="PatchNotesAbilityUpdate"><div class="PatchNotesAbilityUpdate-text">
<div class="PatchNotesAbilityUpdate-name">Grappling Claw</div><div class="PatchNotesAbilityUpdate-detailList"><ul><li>Base speed limit increased by 15%.</li></ul></div>
</div></div></div></div></div></div>
<div class="PatchNotes-section PatchNotes-section-generic_update"><h4 class="PatchNotes-sectionTitle">Stadium Updates</h4>
<div class="PatchNotesGeneralUpdate"><div class="PatchNotesGeneralUpdate-title">General Changes</div><div class="PatchNotesGeneralUpdate-description"><ul>
<li>Clash capture speed now increased up to 300% as time elapses (Up from 200%).</li>
</ul></div><div class="PatchNotes-dev PatchNotesGeneralUpdate-dev"><p>Clash rounds in Stadium can lead to outlier match lengths.</p></div></div></div>
<div class="PatchNotes-section PatchNotes-section-hero_update"><h4 class="PatchNotes-sectionTitle">Tank</h4>
<div class="PatchNotesHeroUpdate"><div class="PatchNotesHeroUpdate-header"><h5 class="PatchNotesHeroUpdate-name">Junker Queen</h5></div>
<div class="PatchNotesHeroUpdate-body"><div class="PatchNotesHeroUpdate-generalUpdates"><p>Royal Bullets - Power</p>
<ul><li>Damage reduced to 20 (Down from 25).</li></ul>
<p><strong>Bow Down – Power</strong></p>
<ul><li>Duration reduced to 1.5s (Down from 2s).</li></ul>
</div></div></div></div>
<div class="PatchNotes-section PatchNotes-section-generic_update"><h4 class="PatchNotes-sectionTitle">Bug Fixes</h4>
<div class="PatchNotesGeneralUpdate"><div class="PatchNotesGeneralUpdate-title">General</div><div class="PatchNotesGeneralUpdate-description"><ul><li>Fixed an unrelated issue.</li></ul></div></div>
<div class="PatchNotesGeneralUpdate"><div class="PatchNotesGeneralUpdate-title">Stadium</div><div class="PatchNotesGeneralUpdate-description"><ul>
<li>Fixed an issue where Junker Queen's Bloodhound Mask wasn't properly granting Life.</li></ul></div></div></div>
<div class="PatchNotes-section PatchNotes-section-hero_update"><h4 class="PatchNotes-sectionTitle">Damage</h4>
<div class="PatchNotesHeroUpdate"><div class="PatchNotesHeroUpdate-header"><h5 class="PatchNotesHeroUpdate-name">Genji</h5></div>
<div class="PatchNotesHeroUpdate-body"><div class="PatchNotesHeroUpdate-generalUpdates"><ul><li>Not Stadium: after Bug Fixes.</li></ul></div></div></div></div>
</div></div>`;

describe("parseEntries", () => {
  it("groups lines under their typed target and keeps loose lines apart", () => {
    const el = parse(`<div><ul><li>Base Take Aim damage reduced to 70 (Down from 75).</li></ul>
<p><strong>El-Saka Suppressor - Epic Weapon General Item</strong></p><ul><li>Healing reduction increased to 40% (Up from 35%).</li><li>Duration reduced to 2s.</li></ul>
<p>Three Tap Tommygun</p><ul><li>Cost increased to 10500 (Up from 10000).</li></ul>
<p>This paragraph explains the patch.</p></div>`).querySelector("div")!;
    expect(parseEntries(el)).toEqual([
      { target: null, targetType: null, lines: ["Base Take Aim damage reduced to 70 (Down from 75)."] },
      {
        target: "El-Saka Suppressor",
        targetType: "Epic Weapon General Item",
        lines: ["Healing reduction increased to 40% (Up from 35%).", "Duration reduced to 2s."],
      },
      { target: "Three Tap Tommygun", targetType: null, lines: ["Cost increased to 10500 (Up from 10000)."] },
      { target: null, targetType: null, lines: ["This paragraph explains the patch."] },
    ]);
  });
});

describe("parsePatchNotes", () => {
  const patches = parsePatchNotes(HTML, "https://example.test/2026/07/");

  it("reads every patch with its date, title and link", () => {
    expect(patches.map((p) => [p.date, p.title, p.url])).toEqual([
      ["2026-07-28", "Overwatch Retail Patch Notes – July 28, 2026", "https://example.test/2026/07/#patch-2026-07-28"],
      ["2026-07-14", "Overwatch Retail Patch Notes – July 14, 2026", "https://example.test/2026/07/#patch-2026-07-14"],
    ]);
  });

  it("treats a section of 'Fixed …' lines as bug fixes", () => {
    expect(patches[0]!.stadium).toEqual([
      {
        section: "Stadium",
        group: "Stadium",
        hero: null,
        bugfix: true,
        entries: [{ target: null, targetType: null, lines: ["Fixed a bug with Three Tap Tommy Gun on D.Va."] }],
      },
    ]);
  });

  it("keeps Stadium sections and the role sections after them, and only those", () => {
    const stadium = patches[1]!.stadium;
    expect(stadium.map((c) => [c.section, c.group, c.hero, c.bugfix])).toEqual([
      ["Stadium Updates", "General Changes", null, false],
      ["Tank", "Junker Queen", "Junker Queen", false],
      ["Bug Fixes", "Stadium", null, true],
    ]);
    expect(stadium[1]!.entries).toEqual([
      { target: "Royal Bullets", targetType: "Power", lines: ["Damage reduced to 20 (Down from 25)."] },
      { target: "Bow Down", targetType: "Power", lines: ["Duration reduced to 1.5s (Down from 2s)."] },
    ]);
  });

  it("does not include developer comments", () => {
    const lines = patches[1]!.stadium[0]!.entries.flatMap((e) => e.lines);
    expect(lines).toEqual(["Clash capture speed now increased up to 300% as time elapses (Up from 200%)."]);
  });
});
