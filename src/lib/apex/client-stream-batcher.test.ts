import { afterEach, describe, expect, it, vi } from "vitest";
import { createTextDeltaBatcher } from "./client-stream-batcher";

describe("createTextDeltaBatcher", () => {
  afterEach(() => vi.useRealTimers());

  it("combines rapid token fragments into one render update", () => {
    vi.useFakeTimers();
    const updates: string[] = [];
    const batcher = createTextDeltaBatcher((text) => updates.push(text), 32);

    batcher.push("A");
    batcher.push("pe");
    batcher.push("x");
    expect(updates).toEqual([]);

    vi.advanceTimersByTime(32);
    expect(updates).toEqual(["Apex"]);
  });

  it("flushes immediately at stream completion", () => {
    const updates: string[] = [];
    const batcher = createTextDeltaBatcher((text) => updates.push(text));

    batcher.push("resposta");
    batcher.flush();

    expect(updates).toEqual(["resposta"]);
  });

  it("cancels buffered text before a full replacement", () => {
    vi.useFakeTimers();
    const updates: string[] = [];
    const batcher = createTextDeltaBatcher((text) => updates.push(text));

    batcher.push("rascunho");
    batcher.cancel();
    vi.runAllTimers();

    expect(updates).toEqual([]);
  });
});
