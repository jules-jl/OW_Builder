import { describe, expect, it } from "vitest";
import { cleanMarkup, findTemplates } from "./wikitext";

describe("findTemplates", () => {
  it("reads named parameters, including nested templates and multi-line values", () => {
    // Excerpt of Junkrat/Stadium (2026-12-08)
    const text = `== Hero Items ==
=== Ability ===
<!-- Rare -->
{{Ability details
| ability_name = Gachabomb
| ability_type = Hero Item;;Ability
| stadium_buffs = Ability Power;;5%::Move Speed;;5%
| official_description = [Total Mayhem] creates a random number of additional bombs.
| ability_details = * Creates 1-3 additional volleys of 6 {{al|Total Mayhem}} bombs.
** 70% chance for 1 additional volley.
}}`;
    const [t] = findTemplates(text, "Ability details");
    expect(t?.named.ability_name).toBe("Gachabomb");
    expect(t?.named.stadium_buffs).toBe("Ability Power;;5%::Move Speed;;5%");
    expect(t?.named.ability_details).toBe(
      "* Creates 1-3 additional volleys of 6 {{al|Total Mayhem}} bombs.\n** 70% chance for 1 additional volley.",
    );
    expect(t?.sections).toEqual(["Hero Items", "Ability"]);
  });

  it("tracks the heading stack and ignores commented-out templates", () => {
    const text = `== Powers ==
{{Ability details|ability_name=A}}
== Removed Powers and Items ==
=== Removed Powers ===
<!-- {{Ability details|ability_name=Hidden}} -->
{{Ability details|ability_name=B}}`;
    const found = findTemplates(text, "Ability details");
    expect(found.map((t) => [t.named.ability_name, t.sections])).toEqual([
      ["A", ["Powers"]],
      ["B", ["Removed Powers and Items", "Removed Powers"]],
    ]);
  });

  it("keeps positional parameters", () => {
    const [t] = findTemplates(
      "{{StadiumAbilityInteractions/row|Frag Launcher |weaponPower=1 |maxAmmo= }}",
      "StadiumAbilityInteractions/row",
    );
    expect(t?.positional).toEqual(["Frag Launcher"]);
    expect(t?.named).toEqual({ weaponPower: "1", maxAmmo: "" });
  });
});

describe("cleanMarkup", () => {
  it("replaces value and link templates with their text", () => {
    expect(cleanMarkup("Enemies that trigger [Steel Trap] Burn for {{Ability Power|75}} damage over 3s.")).toBe(
      "Enemies that trigger [Steel Trap] Burn for 75 damage over 3s.",
    );
    expect(cleanMarkup("* Does not trigger off the damage from {{sl|Lithium Alloy}}.")).toBe(
      "* Does not trigger off the damage from Lithium Alloy.",
    );
    expect(cleanMarkup("{{sl|Omni-Boots|text=Omni-Boost}} and {{sl|name=The Closer}}")).toBe("Omni-Boost and The Closer");
  });

  it("drops icon templates, html, comments and wiki links", () => {
    expect(
      cleanMarkup("While airborne gain:<br>{{Weapon_Power}} 5% Weapon Power<!-- note --><br>see [[Stadium#Health|bonus health]]"),
    ).toBe("While airborne gain:\n5% Weapon Power\nsee bonus health");
    expect(cleanMarkup("Fawkes' Funny Fuel™<!-- Alt+0153-->")).toBe("Fawkes' Funny Fuel™");
    expect(cleanMarkup("* ''Removed in Season 3.''")).toBe("* Removed in Season 3.");
  });
});
