import { describe, expect, it } from "vitest";
import {
  INTERNATIONAL_PUBLIC_PATHS,
  absoluteLanguageAlternatesFor,
  languageAlternatesFor,
  marketPath,
} from "./markets";

describe("SEO market routing", () => {
  it("maps Brazil and US home routes", () => {
    expect(marketPath("home", "br")).toBe("/");
    expect(marketPath("home", "us")).toBe("/en");
  });

  it("maps Brazil and US pricing routes", () => {
    expect(marketPath("pricing", "br")).toBe("/precos");
    expect(marketPath("pricing", "us")).toBe("/en/pricing");
  });

  it("builds hreflang alternates with an x-default", () => {
    expect(languageAlternatesFor("home")).toEqual({
      "pt-BR": "/",
      "en-US": "/en",
      "x-default": "/",
    });
  });

  it("maps top English acquisition landing pages", () => {
    expect(marketPath("onlineNutritionist", "br")).toBe("/nutricionista-online");
    expect(marketPath("onlineNutritionist", "us")).toBe("/en/online-nutritionist");
    expect(marketPath("mealPlannerApp", "br")).toBe("/app-de-dieta");
    expect(marketPath("mealPlannerApp", "us")).toBe("/en/meal-planner-app");
    expect(marketPath("workoutApp", "br")).toBe("/app-de-treino");
    expect(marketPath("workoutApp", "us")).toBe("/en/workout-app");
    expect(marketPath("personalTrainerOnline", "br")).toBe("/personal-trainer-online");
    expect(marketPath("personalTrainerOnline", "us")).toBe("/en/personal-trainer-online");
  });

  it("builds absolute sitemap alternates", () => {
    const alternates = absoluteLanguageAlternatesFor("pricing");
    expect(alternates["pt-BR"]).toMatch(/\/precos$/);
    expect(alternates["en-US"]).toMatch(/\/en\/pricing$/);
    expect(alternates["x-default"]).toMatch(/\/precos$/);
  });

  it("exposes international public paths for the proxy", () => {
    expect(INTERNATIONAL_PUBLIC_PATHS).toEqual([
      "/en",
      "/en/pricing",
      "/en/online-nutritionist",
      "/en/meal-planner-app",
      "/en/workout-app",
      "/en/personal-trainer-online",
      "/en/nutrition-coaching-app",
      "/en/personal-trainer-app",
      "/en/fitness-coach-software",
    ]);
  });
});
