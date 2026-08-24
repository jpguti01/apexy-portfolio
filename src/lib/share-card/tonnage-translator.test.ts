import { describe, it, expect } from "vitest";
import { translateTonnage } from "./tonnage-translator";

describe("translateTonnage", () => {
  it("retorna null se total < 50kg (treino de mobilidade)", () => {
    expect(translateTonnage(0, "patient-x", "2026-05-22")).toBeNull();
    expect(translateTonnage(49, "patient-x", "2026-05-22")).toBeNull();
  });

  it("escolhe bucket correto pra 200kg → motocicleta/bezerro", () => {
    const out = translateTonnage(200, "p", "2026-05-22");
    expect(out).toBeTruthy();
    expect(["1 motocicleta", "1 bezerro"]).toContain(out);
  });

  it("escolhe bucket correto pra 6800kg → elefante africano/hipopótamo", () => {
    const out = translateTonnage(6800, "p", "2026-05-22");
    expect(["1 elefante africano", "1 hipopótamo"]).toContain(out);
  });

  it("escolhe bucket correto pra 50000kg → caminhão betoneira/caça militar", () => {
    const out = translateTonnage(50000, "p", "2026-05-22");
    expect(["1 caminhão betoneira", "1 caça militar"]).toContain(out);
  });

  it("idempotência: mesmo (patient_id, date) → mesma tradução", () => {
    const a = translateTonnage(6800, "patient-abc", "2026-05-22");
    const b = translateTonnage(6800, "patient-abc", "2026-05-22");
    expect(a).toEqual(b);
  });

  it("variação: mesmo paciente, datas diferentes → escolhas podem variar", () => {
    const a = translateTonnage(6800, "p", "2026-05-22");
    const b = translateTonnage(6800, "p", "2026-05-25");
    expect(["1 elefante africano", "1 hipopótamo"]).toContain(a);
    expect(["1 elefante africano", "1 hipopótamo"]).toContain(b);
  });
});
