import { describe, it, expect } from "vitest";
import { parseEvolutionInbound, renderInboundContent } from "../parse-inbound";

function makePayload(overrides: Record<string, unknown> = {}): unknown {
  return {
    event: "messages.upsert",
    instance: "apexy",
    data: {
      key: {
        remoteJid: "5511940697546@s.whatsapp.net",
        fromMe: false,
        id: "ABC123",
      },
      pushName: "João Pedro",
      message: { conversation: "olá" },
      messageType: "conversation",
      messageTimestamp: 1777511609,
      ...overrides,
    },
  };
}

describe("parseEvolutionInbound — happy path", () => {
  it("extrai texto puro de conversation", () => {
    const result = parseEvolutionInbound(makePayload());
    expect(result).toEqual({
      phone: "5511940697546",
      text: "olá",
      pushName: "João Pedro",
      messageId: "ABC123",
      timestamp: 1777511609,
      mediaType: null,
    });
  });

  it("extrai texto de extendedTextMessage (mensagem com formatação)", () => {
    const payload = makePayload({
      message: { extendedTextMessage: { text: "olá *negrito*" } },
    });
    expect(parseEvolutionInbound(payload)?.text).toBe("olá *negrito*");
  });

  it("extrai caption de imagem", () => {
    const payload = makePayload({
      message: { imageMessage: { caption: "minha foto" } },
    });
    const result = parseEvolutionInbound(payload);
    expect(result?.text).toBe("minha foto");
    expect(result?.mediaType).toBe("image");
  });

  it("extrai caption de vídeo", () => {
    const payload = makePayload({
      message: { videoMessage: { caption: "video legal" } },
    });
    expect(parseEvolutionInbound(payload)?.mediaType).toBe("video");
  });

  it("audio sem texto é aceito (text vazio + mediaType=audio)", () => {
    const payload = makePayload({
      message: { audioMessage: { mimetype: "audio/ogg" } },
    });
    const result = parseEvolutionInbound(payload);
    expect(result?.text).toBe("");
    expect(result?.mediaType).toBe("audio");
  });

  it("documento usa caption ou fileName como fallback", () => {
    const payload = makePayload({
      message: { documentMessage: { fileName: "exame.pdf" } },
    });
    const result = parseEvolutionInbound(payload);
    expect(result?.text).toBe("exame.pdf");
    expect(result?.mediaType).toBe("document");
  });
});

describe("parseEvolutionInbound — rejeita corretamente", () => {
  it("retorna null se event não for messages.upsert", () => {
    const payload = makePayload();
    (payload as { event: string }).event = "connection.update";
    expect(parseEvolutionInbound(payload)).toBeNull();
  });

  it("retorna null se fromMe=true (mensagem enviada por nós)", () => {
    const payload = makePayload({
      key: { remoteJid: "5511940697546@s.whatsapp.net", fromMe: true, id: "X" },
    });
    expect(parseEvolutionInbound(payload)).toBeNull();
  });

  it("retorna null pra mensagem de grupo (@g.us)", () => {
    const payload = makePayload({
      key: { remoteJid: "120363012345678901@g.us", fromMe: false, id: "X" },
    });
    expect(parseEvolutionInbound(payload)).toBeNull();
  });

  it("retorna null se phone não tiver formato válido", () => {
    const payload = makePayload({
      key: { remoteJid: "abc@s.whatsapp.net", fromMe: false, id: "X" },
    });
    expect(parseEvolutionInbound(payload)).toBeNull();
  });

  it("retorna null se message ausente E sem mídia", () => {
    const payload = makePayload({ message: {} });
    expect(parseEvolutionInbound(payload)).toBeNull();
  });

  it("retorna null pra payload null/undefined", () => {
    expect(parseEvolutionInbound(null)).toBeNull();
    expect(parseEvolutionInbound(undefined)).toBeNull();
    expect(parseEvolutionInbound("string")).toBeNull();
  });

  it("aceita event MESSAGES_UPSERT (uppercase com underscore)", () => {
    const payload = makePayload();
    (payload as { event: string }).event = "MESSAGES_UPSERT";
    expect(parseEvolutionInbound(payload)).not.toBeNull();
  });
});

describe("parseEvolutionInbound — edge cases", () => {
  it("strip device suffix do JID (ex: 5511...:1@s.whatsapp.net)", () => {
    const payload = makePayload({
      key: { remoteJid: "5511940697546:1@s.whatsapp.net", fromMe: false, id: "X" },
    });
    expect(parseEvolutionInbound(payload)?.phone).toBe("5511940697546");
  });

  it("usa now() se timestamp vier ausente", () => {
    const before = Math.floor(Date.now() / 1000);
    const payload = makePayload({ messageTimestamp: undefined });
    const result = parseEvolutionInbound(payload);
    expect(result?.timestamp).toBeGreaterThanOrEqual(before);
  });

  it("aceita timestamp como string", () => {
    const payload = makePayload({ messageTimestamp: "1777511609" });
    expect(parseEvolutionInbound(payload)?.timestamp).toBe(1777511609);
  });

  it("pushName ausente vira null", () => {
    const payload = makePayload({ pushName: undefined });
    expect(parseEvolutionInbound(payload)?.pushName).toBeNull();
  });
});

describe("renderInboundContent", () => {
  it("texto puro retorna texto direto", () => {
    expect(
      renderInboundContent({
        phone: "5511",
        text: "oi",
        pushName: null,
        messageId: "X",
        timestamp: 0,
        mediaType: null,
      }),
    ).toBe("oi");
  });

  it("imagem com caption: prefixa [image]", () => {
    expect(
      renderInboundContent({
        phone: "5511",
        text: "minha foto",
        pushName: null,
        messageId: "X",
        timestamp: 0,
        mediaType: "image",
      }),
    ).toBe("[image] minha foto");
  });

  it("audio sem texto: só [audio]", () => {
    expect(
      renderInboundContent({
        phone: "5511",
        text: "",
        pushName: null,
        messageId: "X",
        timestamp: 0,
        mediaType: "audio",
      }),
    ).toBe("[audio]");
  });
});
