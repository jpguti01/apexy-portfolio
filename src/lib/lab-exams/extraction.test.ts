import { describe, expect, it } from "vitest";
import {
  addMissingBaseMarkers,
  buildBaseExamCoverage,
  buildDemoLabExamDraft,
  parseLabExamText,
} from "./extraction";

describe("lab exam extraction", () => {
  it("extracts laboratory, date, notes and canonical markers from pasted report text", () => {
    const draft = parseLabExamText(`
      Laboratório: Fleury Medicina e Saúde
      Data da coleta: 12/08/2026
      Observação médica: correlacionar com quadro clínico.
      Glicose em jejum 96 mg/dL normal
      Hemoglobina glicada 5,4 %
      TSH 3,8 mUI/L normal
      25(OH)D - Vitamina D 27 ng/mL baixo
      Triglicerídeos 164 mg/dL alto
    `);

    expect(draft.exam_date).toBe("2026-08-12");
    expect(draft.lab_name).toBe("Fleury Medicina e Saúde");
    expect(draft.notes).toContain("Observação médica");
    expect(draft.results).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "Glicose em jejum", value: "96", unit: "mg/dL", flag: "ok" }),
        expect.objectContaining({ name: "Hemoglobina glicada", value: "5,4", unit: "%" }),
        expect.objectContaining({ name: "Vitamina D", value: "27", unit: "ng/mL", flag: "low" }),
        expect.objectContaining({ name: "Triglicerídeos", value: "164", unit: "mg/dL", flag: "high" }),
      ]),
    );
  });

  it("builds base coverage with ok, late and missing states", () => {
    const coverage = buildBaseExamCoverage(
      [
        {
          exam_date: "2026-08-01",
          results: [{ name: "Ferritina", value: "42", unit: "ng/mL", ref_range: "15-400" }],
        },
        {
          exam_date: "2025-01-01",
          results: [{ name: "Glicose em jejum", value: "91", unit: "mg/dL", ref_range: "<100" }],
        },
      ],
      new Date("2026-08-13T12:00:00"),
    );

    expect(coverage.find((item) => item.name === "Ferritina")).toMatchObject({
      status: "ok",
      lastValue: "42 ng/mL",
    });
    expect(coverage.find((item) => item.name === "Glicose em jejum")).toMatchObject({
      status: "late",
      lastValue: "91 mg/dL",
    });
    expect(coverage.find((item) => item.name === "Hemograma completo")).toMatchObject({
      status: "missing",
      lastValue: null,
    });
  });

  it("adds missing base markers without duplicating existing rows", () => {
    const coverage = buildBaseExamCoverage(
      [{ exam_date: "2026-08-01", results: [{ name: "Ferritina", value: "42", unit: "ng/mL" }] }],
      new Date("2026-08-13T12:00:00"),
    );

    const rows = addMissingBaseMarkers([{ name: "Ferritina", value: "42", unit: "ng/mL", ref_range: "" }], coverage);

    expect(rows.filter((row) => row.name === "Ferritina")).toHaveLength(1);
    expect(rows).toContainEqual(expect.objectContaining({ name: "Glicose em jejum", source: "manual" }));
  });

  it("returns a rich deterministic demo draft for demo accounts", () => {
    const draft = buildDemoLabExamDraft({ patientName: "João" });

    expect(draft.source).toBe("demo");
    expect(draft.lab_name).toContain("Fleury");
    expect(draft.results.length).toBeGreaterThanOrEqual(10);
    expect(draft.warnings.join(" ")).toContain("fictícios");
  });
});
