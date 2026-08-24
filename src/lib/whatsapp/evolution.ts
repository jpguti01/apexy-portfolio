// Evolution API client. Configure EVOLUTION_API_URL with your own provider host.
// Docs oficiais: https://doc.evolution-api.com
//
// Endpoints usados:
//   POST {EVOLUTION_API_URL}/message/sendText/{instance}
//
// Auth: header `apikey: {EVOLUTION_API_KEY}`.
// Phone format: dígitos com DDI sem +/espaços (ex: 5511999999999) — mesmo da Z-API antiga.

export interface EvolutionConfig {
  baseUrl: string;
  apiKey: string;
  instance: string;
}

export interface SendTextParams {
  phone: string;
  message: string;
}

export interface SendLinkParams extends SendTextParams {
  linkUrl: string;
  title?: string;
  linkDescription?: string;
}

export interface EvolutionMessageResponse {
  key: { id: string; remoteJid: string; fromMe: boolean };
  status?: string;
  messageTimestamp?: number;
}

function getConfig(): EvolutionConfig {
  const baseUrl = process.env.EVOLUTION_API_URL;
  const apiKey = process.env.EVOLUTION_API_KEY;
  const instance = process.env.EVOLUTION_INSTANCE_NAME;
  if (!baseUrl || !apiKey || !instance) {
    throw new Error(
      "[evolution] missing env: EVOLUTION_API_URL / EVOLUTION_API_KEY / EVOLUTION_INSTANCE_NAME",
    );
  }
  return { baseUrl, apiKey, instance };
}

export function buildSendTextUrl(cfg: EvolutionConfig): string {
  const base = cfg.baseUrl.replace(/\/+$/, "");
  return `${base}/message/sendText/${encodeURIComponent(cfg.instance)}`;
}

export function buildSendTextBody(params: SendTextParams): Record<string, unknown> {
  return { number: params.phone, text: params.message };
}

export function buildSendLinkBody(params: SendLinkParams): Record<string, unknown> {
  const text = `${params.message}\n\n${params.linkUrl}`;
  return { number: params.phone, text, linkPreview: true };
}

async function postJson<T>(url: string, body: unknown, apiKey: string): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: apiKey },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Evolution API ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

export function sendText(params: SendTextParams): Promise<EvolutionMessageResponse> {
  const cfg = getConfig();
  return postJson<EvolutionMessageResponse>(
    buildSendTextUrl(cfg),
    buildSendTextBody(params),
    cfg.apiKey,
  );
}

export function sendLink(params: SendLinkParams): Promise<EvolutionMessageResponse> {
  const cfg = getConfig();
  return postJson<EvolutionMessageResponse>(
    buildSendTextUrl(cfg),
    buildSendLinkBody(params),
    cfg.apiKey,
  );
}

export interface SendMediaParams {
  phone: string;
  mediaBase64: string;        // base64 (sem prefixo data:)
  mimetype: string;           // ex: 'application/pdf'
  filename: string;
  caption?: string;
  mediatype?: 'document' | 'image' | 'video' | 'audio';
}

export function buildSendMediaUrl(cfg: EvolutionConfig): string {
  const base = cfg.baseUrl.replace(/\/+$/, '');
  return `${base}/message/sendMedia/${encodeURIComponent(cfg.instance)}`;
}

export function buildSendMediaBody(params: SendMediaParams): Record<string, unknown> {
  return {
    number: params.phone,
    mediatype: params.mediatype ?? 'document',
    mimetype: params.mimetype,
    caption: params.caption ?? '',
    media: params.mediaBase64,
    fileName: params.filename,
  };
}

export function sendMedia(params: SendMediaParams): Promise<EvolutionMessageResponse> {
  const cfg = getConfig();
  return postJson<EvolutionMessageResponse>(
    buildSendMediaUrl(cfg),
    buildSendMediaBody(params),
    cfg.apiKey,
  );
}
