import { describe, it, expect, vi } from "vitest";
import { getPatientBundleStatus } from "./patient-tier";

const mockSb = (count: number) => ({
  from: () => ({
    select: () => ({
      eq: () => ({
        is: vi.fn().mockResolvedValue({ count, error: null }),
      }),
    }),
  }),
}) as never;

describe("getPatientBundleStatus", () => {
  it("retorna 'ativo' quando paciente tem 1+ assignments ativos", async () => {
    const status = await getPatientBundleStatus(mockSb(2), "patient-uuid");
    expect(status).toBe("ativo");
  });
  it("retorna 'free' quando 0 assignments ativos", async () => {
    const status = await getPatientBundleStatus(mockSb(0), "patient-uuid");
    expect(status).toBe("free");
  });
});
