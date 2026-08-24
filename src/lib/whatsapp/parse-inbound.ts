// Parser puro do payload `messages.upsert` da Evolution API V2.
// Extrai dados úteis pra gravação em chat_histories.
//
// Devolve `null` quando a mensagem deve ser ignorada:
// - Não é texto (audio/sticker sem caption)
// - É mensagem que NÓS enviamos (key.fromMe = true)
// - Payload mal-formado / event diferente

export interface InboundMessage {
  /** Phone com DDI sem `+`, ex: `5511940697546` */
  phone: string;
  /** Texto extraído (conversation | extendedTextMessage.text | imageMessage.caption) */
  text: string;
  /** Nome no perfil do WhatsApp do remetente (best-effort) */
  pushName: string | null;
  /** Message id do WhatsApp */
  messageId: string;
  /** Unix timestamp em segundos */
  timestamp: number;
  /** Tipo de mídia anexada, se houver */
  mediaType: "image" | "audio" | "video" | "document" | null;
}

interface RawKey {
  remoteJid?: string;
  fromMe?: boolean;
  id?: string;
}

interface RawMessageContent {
  conversation?: string;
  extendedTextMessage?: { text?: string };
  imageMessage?: { caption?: string };
  audioMessage?: unknown;
  videoMessage?: { caption?: string };
  documentMessage?: { caption?: string; fileName?: string };
}

interface RawData {
  key?: RawKey;
  pushName?: string;
  message?: RawMessageContent;
  messageType?: string;
  messageTimestamp?: number | string;
}

interface RawPayload {
  event?: string;
  instance?: string;
  data?: RawData;
}

function jidToPhone(jid: string | undefined): string | null {
  if (!jid) return null;
  // Evolution v2: `5511999999999@s.whatsapp.net` (DM) ou `5511...@g.us` (grupo)
  if (jid.endsWith("@g.us")) return null; // ignora grupos
  const phone = jid.split("@")[0]?.split(":")[0]; // tira `:device` se existir
  if (!phone || !/^\d{10,15}$/.test(phone)) return null;
  return phone;
}

function extractText(message: RawMessageContent | undefined): { text: string; mediaType: InboundMessage["mediaType"] } {
  if (!message) return { text: "", mediaType: null };
  if (typeof message.conversation === "string" && message.conversation.length > 0) {
    return { text: message.conversation, mediaType: null };
  }
  if (typeof message.extendedTextMessage?.text === "string") {
    return { text: message.extendedTextMessage.text, mediaType: null };
  }
  if (message.imageMessage) {
    return { text: message.imageMessage.caption ?? "", mediaType: "image" };
  }
  if (message.videoMessage) {
    return { text: message.videoMessage.caption ?? "", mediaType: "video" };
  }
  if (message.audioMessage) {
    return { text: "", mediaType: "audio" };
  }
  if (message.documentMessage) {
    const caption = message.documentMessage.caption ?? message.documentMessage.fileName ?? "";
    return { text: caption, mediaType: "document" };
  }
  return { text: "", mediaType: null };
}

export function parseEvolutionInbound(payload: unknown): InboundMessage | null {
  if (!payload || typeof payload !== "object") return null;
  const raw = payload as RawPayload;

  // Aceita "messages.upsert" e variantes case (Evolution v2 envia em UPPERCASE em alguns setups)
  const evt = (raw.event ?? "").toLowerCase().replace(/_/g, ".");
  if (evt !== "messages.upsert") return null;

  const data = raw.data;
  if (!data?.key) return null;

  // Mensagens que enviamos não devem ser logadas como inbound
  if (data.key.fromMe === true) return null;

  const phone = jidToPhone(data.key.remoteJid);
  if (!phone) return null;

  const messageId = data.key.id ?? "";
  if (!messageId) return null;

  const { text, mediaType } = extractText(data.message);

  // Sem texto E sem mídia = nada útil pra logar
  if (text.length === 0 && mediaType === null) return null;

  const timestampRaw = data.messageTimestamp;
  const timestamp =
    typeof timestampRaw === "number"
      ? timestampRaw
      : typeof timestampRaw === "string"
        ? Number.parseInt(timestampRaw, 10) || Math.floor(Date.now() / 1000)
        : Math.floor(Date.now() / 1000);

  return {
    phone,
    text,
    pushName: typeof data.pushName === "string" && data.pushName.length > 0 ? data.pushName : null,
    messageId,
    timestamp,
    mediaType,
  };
}

/** Helper pra renderizar conteúdo a salvar em chat_histories quando há mídia */
export function renderInboundContent(msg: InboundMessage): string {
  if (msg.mediaType === null) return msg.text;
  const tag = `[${msg.mediaType}]`;
  return msg.text.length > 0 ? `${tag} ${msg.text}` : tag;
}
