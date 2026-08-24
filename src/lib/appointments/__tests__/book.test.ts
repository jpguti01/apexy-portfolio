import { beforeEach, describe, expect, it, vi } from "vitest";
import { bookAppointmentForDoctor } from "../book";

vi.mock("@/lib/abacatepay/client", () => ({
  createCustomer: vi.fn(async () => ({ id: "cust_123" })),
  createProduct: vi.fn(async () => ({ id: "prod_123" })),
  createCheckout: vi.fn(async () => ({
    id: "bill_123",
    url: "https://app.abacatepay.com/pay/bill_123",
    amount: 15000,
    status: "PENDING",
  })),
  createPixCharge: vi.fn(),
}));

vi.mock("@/lib/whatsapp/evolution", () => ({
  sendText: vi.fn(async () => ({ key: { id: "msg_123" } })),
}));

vi.mock("@/lib/specialist/consultations", () => ({
  incrementConsultationQuota: vi.fn(),
}));

const {
  createCheckout,
  createCustomer,
  createProduct,
  createPixCharge,
} = await import("@/lib/abacatepay/client");

function makeQuery(result: unknown) {
  return {
    select: vi.fn(() => ({
      eq: vi.fn(() => ({
        single: vi.fn(async () => ({ data: result, error: null })),
        maybeSingle: vi.fn(async () => ({ data: result, error: null })),
      })),
    })),
  };
}

function makeSupabase() {
  const inserts: Record<string, unknown>[] = [];
  const updates: Record<string, unknown>[] = [];

  const supabase = {
    from: vi.fn((table: string) => {
      if (table === "patients") {
        return {
          select: vi.fn((columns: string) => {
            if (columns.includes("subscription_tier")) {
              return {
                eq: vi.fn(() => ({
                  maybeSingle: vi.fn(async () => ({
                    data: { subscription_tier: "pro", assigned_doctor_id: "doc_123" },
                    error: null,
                  })),
                })),
              };
            }
            return {
              eq: vi.fn(() => ({
                single: vi.fn(async () => ({
                  data: {
                    id: "patient_123",
                    profiles: {
                      id: "profile_patient",
                      name: "Ana Carolina",
                      phone: "11999990000",
                      cpf: "12345678901",
                      user_id: "user_patient",
                    },
                  },
                  error: null,
                })),
              })),
            };
          }),
        };
      }

      if (table === "available_slots") {
        return {
          update: vi.fn((patch: Record<string, unknown>) => {
            updates.push({ table, patch });
            return {
              eq: vi.fn(() => ({
                eq: vi.fn(() => ({
                  select: vi.fn(() => ({
                    maybeSingle: vi.fn(async () => ({
                      data: { id: "slot_123", date: "2026-08-14", time: "09:00:00" },
                      error: null,
                    })),
                  })),
                })),
              })),
            };
          }),
        };
      }

      if (table === "appointments") {
        return {
          insert: vi.fn((row: Record<string, unknown>) => {
            inserts.push({ table, row });
            return {
              select: vi.fn(() => ({
                single: vi.fn(async () => ({ data: { id: "appt_123" }, error: null })),
              })),
            };
          }),
          delete: vi.fn(() => ({ eq: vi.fn(async () => ({ error: null })) })),
        };
      }

      if (table === "payments") {
        return {
          insert: vi.fn(async (row: Record<string, unknown>) => {
            inserts.push({ table, row });
            return { error: null };
          }),
        };
      }

      return makeQuery(null);
    }),
  };

  return { supabase, inserts, updates };
}

describe("bookAppointmentForDoctor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SITE_URL = "https://apexy.app";
  });

  it("cria cobranca de cartao via checkout hospedado e grava payment_method=card", async () => {
    const { supabase, inserts } = makeSupabase();
    const admin = {
      auth: {
        admin: {
          getUserById: vi.fn(async () => ({ data: { user: { email: "ana@example.com" } } })),
        },
      },
    };

    const result = await bookAppointmentForDoctor(
      {
        patient_id: "patient_123",
        doctor_id: "doc_123",
        slot_id: "slot_123",
        type: "primeira_consulta",
        amount: 150,
        paymentMethod: "card",
      },
      supabase as never,
      admin as never,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.error);
    expect(result.payment_method).toBe("card");
    expect(result.payment_link).toBe("https://app.abacatepay.com/pay/bill_123");

    expect(createCustomer).toHaveBeenCalledWith(expect.objectContaining({
      email: "ana@example.com",
      taxId: "12345678901",
    }));
    expect(createProduct).toHaveBeenCalledWith(expect.objectContaining({
      externalId: "appointment_appt_123_15000",
      priceCents: 15000,
    }));
    expect(createCheckout).toHaveBeenCalledWith(expect.objectContaining({
      externalId: "appt_123",
      customerId: "cust_123",
      methods: ["CARD"],
      card: { maxInstallments: 6 },
    }));
    expect(createPixCharge).not.toHaveBeenCalled();

    const paymentInsert = inserts.find((entry) => entry.table === "payments")?.row as Record<string, unknown>;
    expect(paymentInsert.payment_method).toBe("card");
    expect(paymentInsert.abacatepay_link).toBe("https://app.abacatepay.com/pay/bill_123");
    expect(paymentInsert.provider_checkout_url).toBe("https://app.abacatepay.com/pay/bill_123");
    expect(paymentInsert.pix_brcode).toBeNull();
    expect(paymentInsert.checkout_amount_cents).toBe(15000);
  });
});
