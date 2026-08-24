import { describe, expect, it, vi } from "vitest";
import {
  postPublishedCount,
  pwaInstalled,
  tokensGrandprize,
  wearableSleepStreak,
  wearableStepsStreak,
} from "./new-conditions";

function dateKey(daysAgo: number): string {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

describe("implemented achievement completion conditions", () => {
  it("detects recent step streaks from daily_checkins", async () => {
    const data = [0, 1, 2].map((daysAgo) => ({ date: dateKey(daysAgo), steps: 9000 }));
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn(() => Promise.resolve({ data, error: null })),
            })),
          })),
        })),
      })),
    } as never;

    expect(await wearableStepsStreak(supabase, "p1", 3)).toBe(true);
  });

  it("detects recent sleep streaks from hours or score", async () => {
    const data = [0, 1].map((daysAgo) => ({
      date: dateKey(daysAgo),
      sleep_hours: null,
      sleep_score: 82,
    }));
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn(() => Promise.resolve({ data, error: null })),
            })),
          })),
        })),
      })),
    } as never;

    expect(await wearableSleepStreak(supabase, "p1", 2)).toBe(true);
  });

  it("counts grand prizes in milestone_claims", async () => {
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => Promise.resolve({ count: 2, error: null })),
        })),
      })),
    } as never;

    expect(await tokensGrandprize(supabase, "p1", 1)).toBe(true);
    expect(await tokensGrandprize(supabase, "p1", 3)).toBe(false);
  });

  it("detects installed PWA from the patient profile", async () => {
    const supabase = {
      from: vi.fn((table: string) => {
        if (table === "patients") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                maybeSingle: vi.fn(() => Promise.resolve({ data: { profile_id: "prof1" }, error: null })),
              })),
            })),
          };
        }
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              maybeSingle: vi.fn(() =>
                Promise.resolve({ data: { pwa_installed_at: new Date().toISOString() }, error: null }),
              ),
            })),
          })),
        };
      }),
    } as never;

    expect(await pwaInstalled(supabase, "p1", 1)).toBe(true);
  });

  it("counts published content through the patient profile", async () => {
    const supabase = {
      from: vi.fn((table: string) => {
        if (table === "patients") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                maybeSingle: vi.fn(() => Promise.resolve({ data: { profile_id: "prof1" }, error: null })),
              })),
            })),
          };
        }
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              eq: vi.fn(() => Promise.resolve({ count: 4, error: null })),
            })),
          })),
        };
      }),
    } as never;

    expect(await postPublishedCount(supabase, "p1", 3)).toBe(true);
    expect(await postPublishedCount(supabase, "p1", 5)).toBe(false);
  });
});
