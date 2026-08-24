// AbacatePay client.
// Docs: https://docs.abacatepay.com (REST API v1)
// Auth: Bearer token via ABACATEPAY_API_KEY.

const BASE_URL =
  process.env.ABACATEPAY_API_BASE_URL ?? "https://api.abacatepay.com/v2";

interface ApiEnvelope<T> {
  data: T;
  error?: string | null;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.ABACATEPAY_API_KEY!}`,
      ...options.headers,
    },
  });

  let json: ApiEnvelope<T>;
  try {
    json = (await res.json()) as ApiEnvelope<T>;
  } catch {
    throw new Error(`AbacatePay ${res.status}: invalid JSON response`);
  }

  if (!res.ok || json.error) {
    throw new Error(`AbacatePay ${res.status}: ${json.error ?? "unknown error"}`);
  }

  return json.data;
}

// ─── Charges (PIX one-off) ────────────────────────────────────────────────────

export interface CreatePixChargeParams {
  /** Valor em reais (ex: 150.00). Convertido pra centavos antes de enviar. */
  amount: number;
  description: string;
  customer: {
    name: string;
    /** CPF (11 dígitos numéricos, sem pontuação) */
    taxId: string;
    email: string;
    /** Telefone com DDD; aceito tanto E.164 quanto nacional */
    cellphone: string;
  };
  /** appointment_id pra reconciliação no webhook */
  externalId: string;
  /** Tempo em segundos até a cobrança expirar. Default 3 dias (259200s). */
  expiresIn?: number;
}

export interface AbacatePayCharge {
  id: string;
  status: "PENDING" | "PAID" | "EXPIRED" | "CANCELLED" | "REFUNDED";
  amount: number;
  brCode: string;
  brCodeBase64: string;
  /** URL pública hospedada do AbacatePay com QR + copia-e-cola.
   *  No response real do AbacatePay v2 esse campo se chama `url`. */
  url: string;
  expiresAt: string;
}

export function createPixCharge(
  params: CreatePixChargeParams,
): Promise<AbacatePayCharge> {
  return request<AbacatePayCharge>("/transparents/create", {
    method: "POST",
    body: JSON.stringify({
      method: "PIX",
      data: {
        amount: Math.round(params.amount * 100),
        expiresIn: params.expiresIn ?? 259200,
        description: params.description,
        customer: params.customer,
        externalId: params.externalId,
      },
    }),
  });
}

// Hosted checkout for payment methods that need the gateway UI.
// Card data never touches Apexy; we only store provider ids, status and URL.
export interface CreateCustomerParams {
  email: string;
  name?: string;
  taxId?: string;
  cellphone?: string;
  metadata?: Record<string, unknown>;
}

export interface AbacatePayCustomer {
  id: string;
  email: string;
  name?: string | null;
  cellphone?: string | null;
  taxId?: string | null;
  devMode?: boolean;
}

export function createCustomer(params: CreateCustomerParams): Promise<AbacatePayCustomer> {
  return request<AbacatePayCustomer>("/customers/create", {
    method: "POST",
    body: JSON.stringify({
      email: params.email,
      name: params.name,
      taxId: params.taxId,
      cellphone: params.cellphone,
      metadata: params.metadata,
    }),
  });
}

export interface CreateProductParams {
  externalId: string;
  name: string;
  priceCents: number;
  description?: string;
  imageUrl?: string;
}

export interface AbacatePayProduct {
  id: string;
  externalId: string;
  name: string;
  price: number;
  currency: "BRL";
  status: "ACTIVE" | "INACTIVE";
}

export function createProduct(params: CreateProductParams): Promise<AbacatePayProduct> {
  return request<AbacatePayProduct>("/products/create", {
    method: "POST",
    body: JSON.stringify({
      externalId: params.externalId,
      name: params.name,
      price: params.priceCents,
      currency: "BRL",
      description: params.description,
      imageUrl: params.imageUrl,
    }),
  });
}

export type CheckoutPaymentMethod = "PIX" | "CARD" | "BOLETO";

export interface CreateCheckoutParams {
  items: { id: string; quantity: number }[];
  externalId: string;
  customerId?: string;
  returnUrl?: string;
  completionUrl?: string;
  methods?: CheckoutPaymentMethod[];
  card?: {
    maxInstallments?: number;
  };
  metadata?: Record<string, unknown>;
}

export interface AbacatePayCheckout {
  id: string;
  externalId?: string | null;
  url: string;
  amount: number;
  status: "PENDING" | "EXPIRED" | "CANCELLED" | "PAID" | "REFUNDED";
  installmentsCount?: number | null;
  receiptUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export function createCheckout(params: CreateCheckoutParams): Promise<AbacatePayCheckout> {
  return request<AbacatePayCheckout>("/checkouts/create", {
    method: "POST",
    body: JSON.stringify({
      items: params.items,
      externalId: params.externalId,
      customerId: params.customerId,
      returnUrl: params.returnUrl,
      completionUrl: params.completionUrl,
      methods: params.methods,
      card: params.card,
      metadata: params.metadata,
    }),
  });
}

// ─── Charges (Boleto bancário) ────────────────────────────────────────────────
//
// Mesmo endpoint do PIX (/transparents/create), muda só `method: "BOLETO"`.
// Vencimento (`expiresAt`) é server-side da AbacatePay — não configurável.
// Juros/multa pós-vencimento ficam por conta da AbacatePay com base na config
// abaixo (CDC + Lei 9.298/96):
//   - multa: 2% (PERCENTAGE, value=200 = 2.00%)
//   - juros: 1% ao mês (value=100 = 1.00%/mês, prorata diária)
//
// AbacatePay retorna o boleto registrado: barCode (linha digitável 47 dígitos)
// + url (PDF público pra download/print) + brCode/brCodeBase64 (PIX alternativo
// embutido no boleto, opcional). Boleto NÃO oferecido pra consulta avulsa —
// compensação 1-3 dias úteis quebra a UX de confirmação rápida.

export interface CreateBoletoChargeParams {
  amount: number;
  description: string;
  customer: {
    name: string;
    taxId: string;
    email: string;
    cellphone: string;
  };
  externalId: string;
  /** Juros mensais em centésimos de %. Default 100 = 1%/mês (CDC). */
  interestPctMonthly?: number;
  /** Multa em centésimos de %. Default 200 = 2% (CDC). */
  finePct?: number;
}

export interface AbacatePayBoletoCharge {
  id: string;
  status: "PENDING" | "PAID" | "EXPIRED" | "CANCELLED" | "REFUNDED" | "UNDER_DISPUTE";
  amount: number;
  /** Linha digitável (47 dígitos) — pra copia-e-cola em app bancário */
  barCode: string;
  /** URL pública pro PDF do boleto */
  url: string;
  /** PIX alternativo embutido no boleto (opcional) */
  brCode?: string;
  brCodeBase64?: string;
  /** Vencimento — ISO 8601. Pós isso, juros+multa aplicáveis. */
  expiresAt: string;
  createdAt: string;
}

export function createBoletoCharge(
  params: CreateBoletoChargeParams,
): Promise<AbacatePayBoletoCharge> {
  return request<AbacatePayBoletoCharge>("/transparents/create", {
    method: "POST",
    body: JSON.stringify({
      method: "BOLETO",
      data: {
        amount: Math.round(params.amount * 100),
        description: params.description,
        customer: params.customer,
        externalId: params.externalId,
        interest: { value: params.interestPctMonthly ?? 100 },
        fine: { type: "PERCENTAGE", value: params.finePct ?? 200 },
      },
    }),
  });
}

export function getCharge(id: string): Promise<AbacatePayCharge> {
  return request<AbacatePayCharge>(
    `/transparents/check?id=${encodeURIComponent(id)}`,
  );
}
