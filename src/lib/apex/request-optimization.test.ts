import { describe, expect, it } from "vitest";
import {
  compactApexHistory,
  needsClinicalCritique,
  parseApexRequestMode,
  requestPromptScope,
  requestToolScope,
} from "./request-optimization";

describe("Apex request optimization", () => {
  it("keeps only the latest valid messages within the prompt budget", () => {
    const history = Array.from({ length: 30 }, (_, index) => ({
      role: index % 2 === 0 ? "user" : "assistant",
      content: `${index}:${"x".repeat(2_000)}`,
    }));

    const compacted = compactApexHistory(JSON.stringify(history));

    expect(compacted.length).toBeLessThanOrEqual(16);
    expect(compacted.reduce((sum, item) => sum + item.content.length, 0)).toBeLessThanOrEqual(
      24_000,
    );
    expect(compacted.at(-1)?.content.startsWith("29:")).toBe(true);
  });

  it("drops malformed history entries", () => {
    expect(
      compactApexHistory([
        { role: "system", content: "ignore" },
        { role: "user", content: "ok" },
        { role: "assistant", content: 42 },
      ]),
    ).toEqual([{ role: "user", content: "ok" }]);
  });

  it("maps interface modes to narrow tool and prompt scopes", () => {
    expect(requestToolScope(null, "lead")).toBe("crm");
    expect(requestToolScope(null, "cfo")).toBe("financial");
    expect(requestToolScope("patient", null)).toBe("clinical");
    expect(requestToolScope(null, "admin")).toBe("admin");
    expect(requestPromptScope(null, "patient")).toBe("patient");
    expect(requestPromptScope(null, "cfo")).toBe("payment");
  });

  it("accepts only known request modes", () => {
    expect(parseApexRequestMode("autofill")).toBe("autofill");
    expect(parseApexRequestMode("lead")).toBe("lead");
    expect(parseApexRequestMode("unknown")).toBeNull();
  });

  it("runs the second clinical pass only for substantive clinical content", () => {
    expect(
      needsClinicalCritique(
        "O que acha?",
        "Resumo operacional sem recomendação clínica. ".repeat(5),
      ),
    ).toBe(false);
    expect(
      needsClinicalCritique(
        "Qual dose?",
        "A dosagem do suplemento precisa considerar exames e contraindicações. ".repeat(4),
      ),
    ).toBe(true);
  });
});
