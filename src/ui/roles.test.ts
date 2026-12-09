import { describe, expect, it } from "vitest";
import type { Role } from "../data/schema";
import { fullRoles } from "./roles";

const roles: Record<string, Role> = { rein: "tank", winston: "tank", ana: "support", mercy: "support", moira: "support", junkrat: "damage", soldier: "damage", genji: "damage" };
const roleOf = (h: string) => roles[h]!;

describe("fullRoles", () => {
  it("is empty for an empty team", () => {
    expect(fullRoles([null, null], roleOf).size).toBe(0);
  });

  it("allows one tank, two damage and two supports", () => {
    expect([...fullRoles(["rein"], roleOf)]).toEqual(["tank"]);
    expect([...fullRoles(["junkrat"], roleOf)]).toEqual([]);
    expect([...fullRoles(["junkrat", "soldier"], roleOf)]).toEqual(["damage"]);
    expect([...fullRoles(["ana", null, "mercy"], roleOf)]).toEqual(["support"]);
  });

  it("reports every full role of a complete team", () => {
    expect([...fullRoles(["rein", "junkrat", "genji", "ana", "moira"], roleOf)].sort()).toEqual(["damage", "support", "tank"]);
  });
});
