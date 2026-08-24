import { describe, expect, it } from "vitest";
import { normalizeAnalyticsEventName, sanitizeJsonObject } from "./analytics-ingest";

describe("analytics ingest", () => {
  it("normalizes event names into the accepted taxonomy shape", () => {
    expect(normalizeAnalyticsEventName(" Settings Section Viewed ")).toBe(
      "settings_section_viewed",
    );
    expect(normalizeAnalyticsEventName("apex.tool-called:v1")).toBe("apex.tool-called:v1");
    expect(normalizeAnalyticsEventName("!")).toBeNull();
  });

  it("sanitizes payloads before persisting", () => {
    const sanitized = sanitizeJsonObject({
      ok: true,
      bad: undefined,
      fn: () => "skip",
      nested: {
        long: "x".repeat(650),
        infinity: Number.POSITIVE_INFINITY,
      },
      many: Array.from({ length: 45 }, (_, i) => i),
    });

    expect(sanitized.bad).toBeUndefined();
    expect(sanitized.fn).toBeUndefined();
    expect((sanitized.nested as { long: string }).long).toHaveLength(503);
    expect((sanitized.nested as { infinity: null }).infinity).toBeNull();
    expect(sanitized.many).toHaveLength(40);
  });
});
