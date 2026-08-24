import { describe, it, expect, vi } from "vitest";
import { uniqueDoctorSlug } from "./slug";
import { slugify } from "@/lib/catalog/slugify";

describe("uniqueDoctorSlug", () => {
  it("retorna slug base quando livre", async () => {
    const exists = vi.fn(async () => false);
    const result = await uniqueDoctorSlug("Dra. Ana Souza", exists);
    expect(result).toBe(slugify("Dra. Ana Souza"));
  });

  it("acrescenta sufixo numerico quando ocupado", async () => {
    const taken = new Set(["dra-ana-souza"]);
    const exists = vi.fn(async (s: string) => taken.has(s));
    const result = await uniqueDoctorSlug("Dra. Ana Souza", exists);
    expect(result).toBe("dra-ana-souza-2");
  });

  it("usa 'nutricionista' como fallback quando display name e vazio", async () => {
    const exists = vi.fn(async () => false);
    const result = await uniqueDoctorSlug("", exists);
    expect(result).toBe("nutricionista");
  });
});
