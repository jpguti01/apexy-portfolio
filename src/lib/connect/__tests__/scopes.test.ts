import { describe, expect, it } from "vitest";
import { CONNECT_SCOPE_VALUES, hasScopes, parseScopes, scopeLabels } from "../scopes";

describe("connect scopes", () => {
  it("keeps the public scope list unique", () => {
    expect(new Set(CONNECT_SCOPE_VALUES).size).toBe(CONNECT_SCOPE_VALUES.length);
    expect(CONNECT_SCOPE_VALUES).toContain("read:profile");
    expect(CONNECT_SCOPE_VALUES).toContain("write:activities");
    expect(CONNECT_SCOPE_VALUES).toContain("write:management");
  });

  it("parses space or array input and removes invalid scopes", () => {
    expect(parseScopes("read:profile write:activities invalid read:profile")).toEqual([
      "read:profile",
      "write:activities",
    ]);
    expect(parseScopes(["write:sleep", "bad", "write:sleep"])).toEqual(["write:sleep"]);
  });

  it("checks required scopes and renders labels", () => {
    const granted = parseScopes("read:profile write:activities");

    expect(hasScopes(granted, ["read:profile"])).toBe(true);
    expect(hasScopes(granted, ["read:profile", "write:sleep"])).toBe(false);
    expect(scopeLabels(granted)[0]).toMatchObject({
      value: "read:profile",
      label: "Perfil",
    });
  });
});
