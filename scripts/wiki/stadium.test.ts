import { describe, expect, it } from "vitest";
import {
  lastPatchDate,
  linkTarget,
  parseAbilityPage,
  parseBuffs,
  parseExampleBuilds,
  parseStatInteractions,
  slugify,
} from "./stadium";

// Excerpts of real wiki pages (overwatch.fandom.com, 2026-12-08), trimmed.
const JUNKRAT = `{{HeroTabs}}
== Stat interactions ==
{{StadiumAbilityInteractions/header}}
{{StadiumAbilityInteractions/row|Frag Launcher |weaponPower=1 |attackSpeed=1 |maxAmmo=1 |weaponLifesteal=1 |reloadSpeed=1 }}
{{StadiumAbilityInteractions/row|RIP-Tire |abilityPower=1 |abilityLifesteal=1 }}
|}

== Hero Items ==
=== Weapon ===
<!-- Rare -->
{{Ability details
| ability_name = Spiked Gloves
| ability_image = Item Junkrat Spiked_Gloves.png
| ability_type = Hero Item;;Weapon
| stadium_buffs = Health;;25::Weapon Power;;5%
| official_description = Deal 10% increased damage and 25% [Quick Melee] damage to enemies that are airborne.
| stadium_rarity = Rare
| stadium_cost = 4000
}}
=== Ability ===
<!-- Epic -->
{{Ability details
| ability_name = Lithium Alloy
| ability_image = Item Junkrat Lithium_Alloy.png
| ability_type = Hero Item;;Ability
| stadium_buffs = Health;;25::Ability Power;;10%::[Steel Trap] Throw Distance;;50%
| official_description = Enemies that trigger [Steel Trap] Burn for {{Ability Power|75}} damage over 3s.
| stadium_rarity = Epic
| stadium_cost = 9500
| pspeed = 17 → 25.5 m/s
| ability_details = * Increases {{al|Steel Trap}}'s projectile speed, not its throw range.
}}

== Powers ==
{{Ability details
| ability_name = Bango!
| ability_image = Power Junkrat Bango!.png
| ability_type = Stadium Power
| affected_ability = Frag Launcher
| official_description = [Frag Launcher] Direct Hits without bouncing Burn for 20% additional damage over 2s.
| damage = {{Weapon Power|20}}
}}

== Example Builds ==
=== Mine Mayhem ===
Sow chaos among your enemy, exploding into the backline, empowered by {{Ability Power|Ability Power}}!

==== Powers ====
* {{sl|Bango!}}
* {{sl|Bingo!}}

==== Early game ====
* {{sl|Compensator}}
* {{sl|Spiked Gloves}}

===== Late game =====
* {{sl|Lithium Alloy}}

==== Flex ====
* {{sl|Zip Grease (Item)}}

== Removed Powers and Items ==
=== Removed Powers ===
{{Ability details
| removed = 1
| ability_name = Bingo!
| ability_image = Power Junkrat Bingo!.png
| ability_type = Stadium Power
| affected_ability = Frag Launcher
| ability_details = * ''Removed in Reign of Talon - Season 3: Into the Tiger's Den.''
| official_description = [Frag Launcher] Direct Hits without bouncing reduce cooldown of abilities by 25%.
}}

=== Removed Items ===
{{Ability details
| ability_name = Zip Grease (Item)
| ability_image = Item Junkrat Zip_Grease.png
| ability_type = Hero Item;;Weapon
| official_description = After detonating [Concussion Mine] your next 2 [Frag Launcher] shots gain 200% Projectile Speed.
| stadium_rarity = Epic
| stadium_cost = 10000
| ability_details = * ''Removed in Reign of Talon - Season 3: Into the Tiger's Den.''
}}

== Balance Change Log ==
{{PatchTableStart}}<onlyinclude>
{{PatchTableElement|2026-07-14|
{{sl|Zip Grease}} - Power
*Increased damage to airborne targets increased to 25% (Up from 10%).
}}
{{PatchTableElement|2025-04-22|* Introducing Stadium
}}</onlyinclude>
{{PatchTableEnd}}`;

// Stadium/Items excerpt
const GENERAL = `== Survival ==
=== Common ===
{{Ability details
| ability_name = Armored Vest
| hero_name = All heroes
| ability_image = Item General Armored_Vest.png
| ability_type = General Item;;Survival
| stadium_buffs = Armor;;25
| official_description =
| stadium_rarity = Common
| stadium_cost = 1000
}}
== Gadgets==
=== Common ===
{{Ability details
| ability_name = Junker Whatchamajig
| ability_type = Gadget
| stadium_buffs = Health;;25
| official_description = On Use: Gain 50 Overhealth for 3s.
| stadium_rarity = Common
| stadium_cost = 1500
}}`;

describe("slugify", () => {
  it("makes ascii ids out of hero and item names", () => {
    expect(slugify("Soldier: 76")).toBe("soldier-76");
    expect(slugify("Lúcio")).toBe("lucio");
    expect(slugify("Fawkes' Funny Fuel™")).toBe("fawkes-funny-fuel");
  });
});

describe("parseBuffs", () => {
  it("reads flat, percent and seconds values, scoped to an ability or not", () => {
    expect(parseBuffs("Health;;25::Weapon Power;;5%::[Dragonblade] Duration;;4s")).toEqual([
      { stat: "health", label: "Health", value: 25, unit: "flat" },
      { stat: "weaponPower", label: "Weapon Power", value: 5, unit: "percent" },
      { stat: "duration", label: "Duration", ability: "Dragonblade", value: 4, unit: "seconds" },
    ]);
  });

  it("handles negative values, odd casing and empty input", () => {
    expect(parseBuffs(" Negative Effect Duration;;-40%")).toEqual([
      { stat: "negativeEffectDuration", label: "Negative Effect Duration", value: -40, unit: "percent" },
    ]);
    expect(parseBuffs("move speed;;5%")[0]?.stat).toBe("moveSpeed");
    expect(parseBuffs("")).toEqual([]);
    expect(parseBuffs(undefined)).toEqual([]);
  });

  it("accepts the value-first form used on some pages", () => {
    // Ramattra/Stadium, Merged Munitions
    expect(parseBuffs("Weapon Power;;10%::50% [Void Accelerator] Projectile Size")).toEqual([
      { stat: "weaponPower", label: "Weapon Power", value: 10, unit: "percent" },
      { stat: "projectileSize", label: "Projectile Size", ability: "Void Accelerator", value: 50, unit: "percent" },
    ]);
  });

  it("rejects values it cannot read", () => {
    expect(() => parseBuffs("Health;;lots")).toThrow(/Unreadable buff/);
  });
});

describe("parseAbilityPage", () => {
  const page = parseAbilityPage(JUNKRAT, "junkrat");

  it("extracts hero items with rarity, price, buffs and clean text", () => {
    expect(page.items).toEqual([
      {
        id: "junkrat-spiked-gloves",
        name: "Spiked Gloves",
        hero: "junkrat",
        category: "weapon",
        rarity: "rare",
        cost: 4000,
        buffs: [
          { stat: "health", label: "Health", value: 25, unit: "flat" },
          { stat: "weaponPower", label: "Weapon Power", value: 5, unit: "percent" },
        ],
        description: "Deal 10% increased damage and 25% [Quick Melee] damage to enemies that are airborne.",
        details: undefined,
        affectedAbility: undefined,
        image: "https://overwatch.fandom.com/wiki/Special:FilePath/Item_Junkrat_Spiked_Gloves.png",
      },
      expect.objectContaining({
        id: "junkrat-lithium-alloy",
        category: "ability",
        rarity: "epic",
        cost: 9500,
        description: "Enemies that trigger [Steel Trap] Burn for 75 damage over 3s.",
        details: "* Increases Steel Trap's projectile speed, not its throw range.",
      }),
    ]);
  });

  it("extracts powers", () => {
    expect(page.powers).toEqual([
      expect.objectContaining({
        id: "junkrat-bango",
        name: "Bango!",
        hero: "junkrat",
        affectedAbility: "Frag Launcher",
        description: "[Frag Launcher] Direct Hits without bouncing Burn for 20% additional damage over 2s.",
      }),
    ]);
  });

  it("skips removed powers and items, with or without the removed flag", () => {
    expect(page.removed).toEqual(["Bingo!", "Zip Grease"]);
  });

  it("reads general items and gadgets", () => {
    const general = parseAbilityPage(GENERAL, null);
    expect(general.items.map((i) => [i.id, i.hero, i.category, i.rarity, i.cost])).toEqual([
      ["armored-vest", null, "survival", "common", 1000],
      ["junker-whatchamajig", null, "gadget", "common", 1500],
    ]);
  });

  it("refuses a power on the general items page", () => {
    expect(() => parseAbilityPage("{{Ability details|ability_name=X|ability_type=Stadium Power}}", null)).toThrow(
      /Power outside of a hero page/,
    );
  });

  it("collects Stadium passives separately", () => {
    const text = `{{Ability details
| ability_name = Stadium: Unstable Propulsion
| ability_image = Life.svg
| ability_type = Stadium Passive
| official_description = Gains 20% less Health, Armor, and Shields from items and cash.
}}`;
    const content = parseAbilityPage(text, "jetpack-cat");
    expect(content.passives).toEqual([
      { name: "Unstable Propulsion", description: "Gains 20% less Health, Armor, and Shields from items and cash." },
    ]);
    expect(content.items).toEqual([]);
  });
});

describe("hero page extras", () => {
  it("reads the latest balance change date", () => {
    expect(lastPatchDate(JUNKRAT)).toBe("2026-07-14");
    expect(lastPatchDate("no log")).toBeNull();
  });

  it("reads stat interactions", () => {
    expect(parseStatInteractions(JUNKRAT)).toEqual([
      { ability: "Frag Launcher", stats: ["weaponPower", "attackSpeed", "maxAmmo", "weaponLifesteal", "reloadSpeed"] },
      { ability: "RIP-Tire", stats: ["abilityPower", "abilityLifesteal"] },
    ]);
  });

  it("reads example builds, dropping entries that no longer exist", () => {
    const ids: Record<string, string> = {
      "bango!": "junkrat-bango",
      compensator: "compensator",
      "spiked gloves": "junkrat-spiked-gloves",
      "lithium alloy": "junkrat-lithium-alloy",
    };
    expect(parseExampleBuilds(JUNKRAT, (n) => ids[n.toLowerCase()] ?? null)).toEqual([
      {
        name: "Mine Mayhem",
        description: "Sow chaos among your enemy, exploding into the backline, empowered by Ability Power!",
        powers: ["junkrat-bango"],
        early: ["compensator", "junkrat-spiked-gloves"],
        late: ["junkrat-lithium-alloy"],
        flex: [],
      },
    ]);
  });

  it("resolves the target of build list links", () => {
    expect(linkTarget("{{sl|Omni-Boots|text=Omni-Boost}}")).toBe("Omni-Boots");
    expect(linkTarget("{{sl||name=Tactical Rifle (Power)|text=Tactical Rifle}}")).toBe("Tactical Rifle");
    expect(linkTarget("{{sl|Aftershock|hero=Doomfist}}")).toBe("Aftershock");
  });
});
