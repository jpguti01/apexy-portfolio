/**
 * Cliente server-side do Junction (ex-Vital).
 *
 * Docs: https://docs.tryvital.io/api-reference/user
 *
 * Usado pelo onboarding do app móvel pra registrar um paciente como user no
 * Junction. Recebe de volta um `user_id` que persistimos em
 * `patients.junction_user_id` — e que o SDK móvel usa pra abrir o link widget.
 *
 * Webhook handler não depende deste módulo. Existe pra fechar o loop quando
 * o app móvel for plugado.
 */

const BASE_URL =
  process.env.JUNCTION_API_BASE_URL ?? "https://api.tryvital.io/v2";

interface JunctionRequestOptions extends Omit<RequestInit, "headers"> {
  headers?: Record<string, string>;
}

async function request<T>(path: string, options: JunctionRequestOptions = {}): Promise<T> {
  const apiKey = process.env.JUNCTION_API_KEY;
  if (!apiKey) {
    throw new Error("JUNCTION_API_KEY not configured");
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "x-vital-api-key": apiKey,
      ...(options.headers ?? {}),
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Junction ${res.status}: ${text}`);
  }

  return (await res.json()) as T;
}

export interface CreateUserParams {
  /** ID do paciente no nosso sistema (`patients.id`). Junction guarda como `client_user_id`. */
  clientUserId: string;
}

export interface JunctionUser {
  user_id: string;
  client_user_id: string;
  team_id?: string;
}

export function createUser(params: CreateUserParams): Promise<JunctionUser> {
  return request<JunctionUser>("/user/", {
    method: "POST",
    body: JSON.stringify({ client_user_id: params.clientUserId }),
  });
}

export interface LinkTokenParams {
  userId: string; // Junction user_id
  /** Deep link pra abrir o app de volta após o link. */
  redirectUrl?: string;
}

export interface LinkToken {
  link_token: string;
  expires_at: string;
}

/**
 * Gera um token efêmero pro link widget mobile/web do Junction.
 * O app móvel passa esse token pro SDK pra abrir o fluxo de conexão.
 */
export function createLinkToken(params: LinkTokenParams): Promise<LinkToken> {
  return request<LinkToken>("/link/token/", {
    method: "POST",
    body: JSON.stringify({
      user_id: params.userId,
      ...(params.redirectUrl ? { redirect_url: params.redirectUrl } : {}),
    }),
  });
}
