import { describe, expect, it } from "vitest";
import type { Role } from "../data/schema";
import { fullRoles, type RoleLimits } from "./roles";

const competitive: RoleLimits = { tank: 1, damage: 2, support: 2 };
const quickplay: RoleLimits = { tank: 1, damage: 2, support: 3 };

const roles: Record<string, Role> = { rein: "tank", winston: "tank", ana: "support", mercy: "support", moira: "support", junkrat: "damage", soldier: "damage", genji: "damage" };
const roleOf = (h: string) => roles[h]!;

describe("fullRoles", () => {
  it("is empty for an empty team", () => {
    expect(fullRoles([null, null], roleOf, competitive).size).toBe(0);
  });

  it("allows one tank, two damage and two supports", () => {
    expect([...fullRoles(["rein"], roleOf, competitive)]).toEqual(["tank"]);
    expect([...fullRoles(["junkrat"], roleOf, competitive)]).toEqual([]);
    expect([...fullRoles(["junkrat", "soldier"], roleOf, competitive)]).toEqual(["damage"]);
    expect([...fullRoles(["ana", null, "mercy"], roleOf, competitive)]).toEqual(["support"]);
  });

  it("allows a third support in quick play, but still one tank and two damage", () => {
    expect([...fullRoles(["ana", "mercy", "moira"], roleOf, quickplay)]).toEqual(["support"]);
    expect([...fullRoles(["ana", "mercy"], roleOf, quickplay)]).toEqual([]);
    expect([...fullRoles(["rein", "junkrat", "genji"], roleOf, quickplay)].sort()).toEqual(["damage", "tank"]);
  });

  it("reports every full role of a complete team", () => {
    expect([...fullRoles(["rein", "junkrat", "genji", "ana", "moira"], roleOf, competitive)].sort()).toEqual(["damage", "support", "tank"]);
  });
});
