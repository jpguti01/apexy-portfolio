import { describe, expect, it } from "vitest";
import { PORTAL_PREFIXES } from "@/lib/auth/rbac";
import { getNavItemsForSpecialty } from "./nav-config";
import {
  SPECIALIST_APP_CONFIGS,
  SPECIALTIES,
  getSpecialistAppConfig,
  getSpecialtyDefinition,
  getSpecialtyLabel,
  isKnownSpecialty,
  normalizeSpecialty,
  type SpecialistAppKind,
} from "./specialist-apps";

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;
const ALL_KINDS: SpecialistAppKind[] = ["general", ...SPECIALTIES.map((s) => s.value)];

function isDoctorRoute(href: string): boolean {
  const path = href.split("?")[0];
  return PORTAL_PREFIXES.doctor.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

describe("specialist app registry", () => {
  it("normalizes unknown specialties to the general specialist app", () => {
    expect(normalizeSpecialty(null)).toBe("general");
    expect(normalizeSpecialty(undefined)).toBe("general");
    expect(normalizeSpecialty("")).toBe("general");
    expect(normalizeSpecialty("unknown")).toBe("general");
    expect(normalizeSpecialty("general")).toBe("general");
  });

  it("recognizes only the configured specialty values", () => {
    expect(isKnownSpecialty("nutricionista")).toBe(true);
    expect(isKnownSpecialty("personal_trainer")).toBe(true);
    expect(isKnownSpecialty("medico")).toBe(true);
    expect(isKnownSpecialty("psicologo")).toBe(true);
    expect(isKnownSpecialty("fisioterapeuta")).toBe(true);

    expect(isKnownSpecialty(null)).toBe(false);
    expect(isKnownSpecialty(undefined)).toBe(false);
    expect(isKnownSpecialty("")).toBe(false);
    expect(isKnownSpecialty("general")).toBe(false);
    expect(isKnownSpecialty("dentista")).toBe(false);
  });

  it("keeps the configured specialty values stable for signup and settings", () => {
    expect(SPECIALTIES.map((specialty) => specialty.value)).toEqual([
      "nutricionista",
      "personal_trainer",
      "medico",
      "psicologo",
      "fisioterapeuta",
    ]);
  });

  it("exposes specialty definitions with label and registration acronym", () => {
    expect(getSpecialtyDefinition("nutricionista")).toEqual({
      value: "nutricionista",
      label: "Nutricionista",
      regLabel: "CRN",
    });
    expect(getSpecialtyDefinition("medico")?.regLabel).toBe("CRM");
    expect(getSpecialtyDefinition("personal_trainer")?.regLabel).toBe("CREF");
    expect(getSpecialtyDefinition("unknown")).toBeNull();
    expect(getSpecialtyDefinition(null)).toBeNull();
  });

  it("returns the short label of the matching app config", () => {
    expect(getSpecialtyLabel("nutricionista")).toBe("Nutri");
    expect(getSpecialtyLabel("personal_trainer")).toBe("Treino");
    expect(getSpecialtyLabel("medico")).toBe("Médico");
    expect(getSpecialtyLabel(null)).toBe("Especialista");
  });

  it("gives nutritionists a food-first mobile app", () => {
    const config = getSpecialistAppConfig("nutricionista");

    expect(config.appLabel).toBe("Nutrição Clínica");
    expect(config.mobileNav.map((item) => item.href)).toContain("/alimentos");
    expect(config.quickActions[0]?.href).toBe("/alimentos");
  });

  it("gives personal trainers a workout-first mobile app", () => {
    const config = getSpecialistAppConfig("personal_trainer");

    expect(config.appLabel).toBe("Treinamento & Performance");
    expect(config.mobileNav.find((item) => item.href === "/prescricoes")?.label).toBe("Treinos");
    expect(config.quickActions[0]?.href).toBe("/exercicios");
    // Garante que prescrição de treino aparece nas quickActions (não só /exercicios).
    expect(config.quickActions.some((a) => a.href === "/prescricoes?tab=treino")).toBe(true);
  });

  it("gives physicians direct access to the medical workspace", () => {
    const config = getSpecialistAppConfig("medico");

    expect(config.mobileNav.map((item) => item.href)).toContain("/medico");
    expect(config.quickActions[0]?.href).toBe("/medico");
    expect(getNavItemsForSpecialty("medico").map((item) => item.href)).toContain("/medico");
    expect(getNavItemsForSpecialty(null).map((item) => item.href)).not.toContain("/medico");
  });

  describe("guardrails for every configured app", () => {
    it.each(ALL_KINDS)("%s has a complete config with non-empty labels", (kind) => {
      const config = SPECIALIST_APP_CONFIGS[kind];

      expect(config.kind).toBe(kind);
      expect(config.appLabel).not.toBe("");
      expect(config.shortLabel).not.toBe("");
      expect(config.roleLabel).not.toBe("");
      expect(config.moduleLabel).not.toBe("");
    });

    it.each(ALL_KINDS)("%s uses a valid hex accent color", (kind) => {
      expect(SPECIALIST_APP_CONFIGS[kind].accent).toMatch(HEX_COLOR);
    });

    it.each(ALL_KINDS)("%s mobileNav respects the 1-5 destinations rule", (kind) => {
      const nav = SPECIALIST_APP_CONFIGS[kind].mobileNav;
      expect(nav.length).toBeGreaterThanOrEqual(1);
      expect(nav.length).toBeLessThanOrEqual(5);
      for (const item of nav) {
        expect(item.label).not.toBe("");
        expect(item.href).toMatch(/^\//);
      }
    });

    it.each(ALL_KINDS)("%s quickActions are well-formed", (kind) => {
      const actions = SPECIALIST_APP_CONFIGS[kind].quickActions;
      expect(actions.length).toBeGreaterThanOrEqual(1);
      for (const action of actions) {
        expect(action.label).not.toBe("");
        expect(action.href).toMatch(/^\//);
        expect(typeof action.icon).toBe("object");
      }
    });

    it.each(ALL_KINDS)("%s only links to routes registered in PORTAL_PREFIXES.doctor", (kind) => {
      const config = SPECIALIST_APP_CONFIGS[kind];
      for (const item of config.mobileNav) {
        expect(isDoctorRoute(item.href), `mobileNav href ${item.href} not in PORTAL_PREFIXES.doctor`).toBe(true);
      }
      for (const action of config.quickActions) {
        expect(isDoctorRoute(action.href), `quickAction href ${action.href} not in PORTAL_PREFIXES.doctor`).toBe(true);
      }
    });
  });

  it("psicologo não tem /prescricoes na nav", () => {
    const config = getSpecialistAppConfig("psicologo");
    expect(config.mobileNav.find((i) => i.href === "/prescricoes")).toBeUndefined();
  });

  it("personal_trainer tem /exercicios na nav", () => {
    const config = getSpecialistAppConfig("personal_trainer");
    expect(config.mobileNav.find((i) => i.href === "/exercicios")).toBeDefined();
  });

  it("fisioterapeuta tem /exercicios na nav", () => {
    const config = getSpecialistAppConfig("fisioterapeuta");
    expect(config.mobileNav.find((i) => i.href === "/exercicios")).toBeDefined();
  });

  it("nutricionista NÃO tem /exercicios na nav", () => {
    const config = getSpecialistAppConfig("nutricionista");
    expect(config.mobileNav.find((i) => i.href === "/exercicios")).toBeUndefined();
  });
});
