import { describe, it, expect } from "vitest";
import { PERSONAS, getPersona, listPersonas, PERSONA_SLUGS } from "./personas";

describe("personas", () => {
  it("expõe 5 personas com slugs estáveis", () => {
    expect(PERSONA_SLUGS).toHaveLength(5);
    expect(PERSONA_SLUGS).toEqual(["apex", "carolina", "rafael", "julia", "caio"]);
  });

  it("cada persona tem shape válido", () => {
    for (const slug of PERSONA_SLUGS) {
      const p = PERSONAS[slug];
      expect(p.slug).toBe(slug);
      expect(p.name).toBeTruthy();
      expect(p.voice_id_elevenlabs).toMatch(/^[A-Za-z0-9_-]{15,}$/); // ElevenLabs IDs são 20 chars alfanum
      expect(p.prompt_addition.length).toBeGreaterThan(20);
      expect(p.sample_text.length).toBeGreaterThan(10);
    }
  });

  it("getPersona retorna persona certa pelo slug", () => {
    expect(getPersona("carolina").name).toBe("Carolina");
    expect(getPersona("rafael").slug).toBe("rafael");
  });

  it("getPersona faz fallback pra apex em slug inválido", () => {
    expect(getPersona("invalida").slug).toBe("apex");
    expect(getPersona("").slug).toBe("apex");
    expect(getPersona(null).slug).toBe("apex");
    expect(getPersona(undefined).slug).toBe("apex");
  });

  it("listPersonas retorna as 5 em ordem estável", () => {
    const list = listPersonas();
    expect(list).toHaveLength(5);
    expect(list.map((p) => p.slug)).toEqual([...PERSONA_SLUGS]);
  });

  it("voice_ids são únicos (sem duplicata acidental)", () => {
    const ids = listPersonas().map((p) => p.voice_id_elevenlabs);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
