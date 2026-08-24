import { describe, it, expect } from "vitest";
import { normalizeListFilters, type ListedDoctorsFilters } from "./queries";

describe("normalizeListFilters", () => {
  it("preserva specialty no payload de filtro", () => {
    const f: ListedDoctorsFilters = { specialty: "nutricionista" };
    const q = normalizeListFilters(f);
    expect(q.specialty).toBe("nutricionista");
  });

  it("nao adiciona is_listed_in_marketplace (view ja filtra)", () => {
    const q = normalizeListFilters({ specialty: "nutricionista" });
    expect(q).not.toHaveProperty("is_listed_in_marketplace");
  });

  it("nao expoe ilike de busca por nome (filtragem ocorre client-side)", () => {
    const q = normalizeListFilters({ specialty: "nutricionista", q: "ana" });
    expect(q).not.toHaveProperty("name_ilike");
    expect(q).not.toHaveProperty("q");
  });

  it("aplica filtro de cidade quando fornecido", () => {
    const q = normalizeListFilters({ specialty: "nutricionista", city: "Sao Paulo" });
    expect(q.public_city).toBe("Sao Paulo");
  });

  it("public_consultation_mode_in fica null quando mode nao e fornecido", () => {
    const q = normalizeListFilters({ specialty: "nutricionista" });
    expect(q.public_consultation_mode_in).toBeNull();
  });

  it("retorna [online, both] quando mode=online", () => {
    const q = normalizeListFilters({ specialty: "nutricionista", mode: "online" });
    expect(q.public_consultation_mode_in).toEqual(["online", "both"]);
  });

  it("retorna [presencial, both] quando mode=presencial", () => {
    const q = normalizeListFilters({ specialty: "nutricionista", mode: "presencial" });
    expect(q.public_consultation_mode_in).toEqual(["presencial", "both"]);
  });
});
