import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  createBoletoCharge,
  createCheckout,
  createCustomer,
  createPixCharge,
  createProduct,
} from "../client";

const ORIG_FETCH = globalThis.fetch;

function mockFetch(response: unknown, status = 200) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => response,
  } as Response);
}

describe("createBoletoCharge", () => {
  beforeEach(() => {
    process.env.ABACATEPAY_API_KEY = "test-key";
  });
  afterEach(() => {
    globalThis.fetch = ORIG_FETCH;
    vi.clearAllMocks();
  });

  it("envia method=BOLETO e amount em centavos pro endpoint correto", async () => {
    const fetchMock = mockFetch({
      data: {
        id: "char_boleto_123",
        status: "PENDING",
        amount: 7900,
        barCode: "23793.39001 60000.000000 00000.000000 0 00000000000000",
        url: "https://abacatepay.com/boleto/char_boleto_123.pdf",
        expiresAt: "2026-05-28T23:59:59Z",
        createdAt: "2026-05-21T10:00:00Z",
      },
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await createBoletoCharge({
      amount: 79.0,
      description: "Apexy Pro",
      customer: {
        name: "Maria Silva",
        taxId: "12345678901",
        email: "maria@example.com",
        cellphone: "11999990000",
      },
      externalId: "sub_doctor_pro_uuid_1700000000000",
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("/transparents/create");

    const body = JSON.parse((init as RequestInit).body as string) as {
      method: string;
      data: { amount: number; interest: { value: number }; fine: { value: number; type: string } };
    };
    expect(body.method).toBe("BOLETO");
    expect(body.data.amount).toBe(7900); // 79.00 → 7900 centavos
    // Default CDC: 1%/mês de juros, 2% de multa
    expect(body.data.interest.value).toBe(100);
    expect(body.data.fine.value).toBe(200);
    expect(body.data.fine.type).toBe("PERCENTAGE");

    expect(result.id).toBe("char_boleto_123");
    expect(result.barCode).toContain("23793");
    expect(result.url).toContain(".pdf");
  });

  it("aceita override de juros/multa", async () => {
    const fetchMock = mockFetch({
      data: {
        id: "char_boleto_custom",
        status: "PENDING",
        amount: 19900,
        barCode: "barcode",
        url: "https://abacatepay.com/boleto/char_boleto_custom.pdf",
        expiresAt: "2026-05-28T23:59:59Z",
        createdAt: "2026-05-21T10:00:00Z",
      },
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await createBoletoCharge({
      amount: 199.0,
      description: "Apexy Master",
      customer: { name: "X", taxId: "00000000000", email: "x@x.com", cellphone: "11999990000" },
      externalId: "sub_master_uuid_1",
      interestPctMonthly: 200, // 2%/mês
      finePct: 1000, // 10% multa
    });

    const body = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string) as {
      data: { interest: { value: number }; fine: { value: number } };
    };
    expect(body.data.interest.value).toBe(200);
    expect(body.data.fine.value).toBe(1000);
  });

  it("PIX continua intacto — não envia campos de boleto", async () => {
    const fetchMock = mockFetch({
      data: {
        id: "char_pix_1",
        status: "PENDING",
        amount: 7900,
        brCode: "00020126...",
        brCodeBase64: "iVBOR...",
        url: "https://abacatepay.com/pix",
        expiresAt: "2026-05-24T23:59:59Z",
      },
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await createPixCharge({
      amount: 79.0,
      description: "Apexy Pro",
      customer: { name: "X", taxId: "00000000000", email: "x@x.com", cellphone: "11999990000" },
      externalId: "sub_pro_uuid_1",
    });

    const body = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string) as {
      method: string;
      data: { interest?: unknown; fine?: unknown };
    };
    expect(body.method).toBe("PIX");
    expect(body.data.interest).toBeUndefined();
    expect(body.data.fine).toBeUndefined();
  });

  it("cria cliente, produto e checkout de cartão no gateway hospedado", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            id: "cust_123",
            email: "ana@example.com",
            name: "Ana Carolina",
            cellphone: "11999990000",
            taxId: "12345678901",
          },
          success: true,
          error: null,
        }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            id: "prod_123",
            externalId: "appointment_appt_123_card",
            name: "Primeira Consulta",
            price: 15000,
            currency: "BRL",
            status: "ACTIVE",
          },
          success: true,
          error: null,
        }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            id: "bill_123",
            externalId: "appt_123",
            url: "https://app.abacatepay.com/pay/bill_123",
            amount: 15000,
            status: "PENDING",
          },
          success: true,
          error: null,
        }),
      } as Response);
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const customer = await createCustomer({
      email: "ana@example.com",
      name: "Ana Carolina",
      taxId: "12345678901",
      cellphone: "11999990000",
    });
    const product = await createProduct({
      externalId: "appointment_appt_123_card",
      name: "Primeira Consulta",
      priceCents: 15000,
      description: "Consulta Apexy",
    });
    const checkout = await createCheckout({
      items: [{ id: product.id, quantity: 1 }],
      externalId: "appt_123",
      customerId: customer.id,
      methods: ["CARD"],
      card: { maxInstallments: 6 },
      returnUrl: "https://apexy.app/pagar/appt_123",
      completionUrl: "https://apexy.app/pagar/appt_123",
      metadata: { source: "agenda" },
    });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[0][0]).toContain("/customers/create");
    expect(fetchMock.mock.calls[1][0]).toContain("/products/create");
    expect(fetchMock.mock.calls[2][0]).toContain("/checkouts/create");

    const checkoutBody = JSON.parse((fetchMock.mock.calls[2][1] as RequestInit).body as string) as {
      customerId: string;
      externalId: string;
      methods: string[];
      card: { maxInstallments: number };
      items: { id: string; quantity: number }[];
    };
    expect(checkoutBody.customerId).toBe("cust_123");
    expect(checkoutBody.externalId).toBe("appt_123");
    expect(checkoutBody.methods).toEqual(["CARD"]);
    expect(checkoutBody.card.maxInstallments).toBe(6);
    expect(checkoutBody.items).toEqual([{ id: "prod_123", quantity: 1 }]);
    expect(checkout.url).toContain("bill_123");
  });
});
