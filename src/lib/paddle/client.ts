import type { CurrencyCode } from '@/lib/pricing/catalog';

const API_VERSION = '1';

function getBaseUrl(): string {
  return process.env.PADDLE_ENVIRONMENT === 'production'
    ? 'https://api.paddle.com'
    : 'https://sandbox-api.paddle.com';
}

interface PaddleEnvelope<T> {
  data: T;
  meta?: { request_id?: string };
}

async function paddleRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const apiKey = process.env.PADDLE_API_KEY;
  if (!apiKey) throw new Error('PADDLE_API_KEY missing');

  const res = await fetch(`${getBaseUrl()}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Paddle-Version': API_VERSION,
      Authorization: `Bearer ${apiKey}`,
      ...options.headers,
    },
  });

  const text = await res.text();
  let json: PaddleEnvelope<T> | { error?: { detail?: string; type?: string }; message?: string };
  try {
    json = JSON.parse(text) as typeof json;
  } catch {
    throw new Error(`Paddle ${res.status}: invalid JSON response`);
  }

  if (!res.ok) {
    const detail =
      'error' in json
        ? json.error?.detail ?? json.error?.type
        : 'message' in json
          ? json.message
          : null;
    throw new Error(`Paddle ${res.status}: ${detail ?? 'unknown error'}`);
  }

  if (!('data' in json)) throw new Error(`Paddle ${res.status}: missing data envelope`);
  return json.data;
}

export interface PaddleTransaction {
  id: string;
  status: string;
  customer_id: string | null;
  subscription_id: string | null;
  currency_code: CurrencyCode;
  checkout: { url: string | null } | null;
  details?: {
    totals?: {
      total?: string;
      grand_total?: string;
      currency_code?: CurrencyCode;
    };
  } | null;
}

export function createPaddleTransaction(args: {
  priceId: string;
  quantity?: number;
  currencyCode?: CurrencyCode;
  customData: Record<string, string | number | boolean | null>;
}): Promise<PaddleTransaction> {
  return paddleRequest<PaddleTransaction>('/transactions', {
    method: 'POST',
    body: JSON.stringify({
      collection_mode: 'automatic',
      currency_code: args.currencyCode,
      items: [
        {
          price_id: args.priceId,
          quantity: args.quantity ?? 1,
        },
      ],
      custom_data: args.customData,
    }),
  });
}
