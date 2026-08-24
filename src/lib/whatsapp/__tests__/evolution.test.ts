import { describe, it, expect } from "vitest";
import {
  buildSendTextUrl,
  buildSendTextBody,
  buildSendLinkBody,
  type EvolutionConfig,
} from "../evolution";

const CFG: EvolutionConfig = {
  baseUrl: "https://evolution.example.com",
  apiKey: "test-api-key",
  instance: "apexy",
};

describe("buildSendTextUrl", () => {
  it("monta URL no formato /message/sendText/{instance}", () => {
    expect(buildSendTextUrl(CFG)).toBe(
      "https://evolution.example.com/message/sendText/apexy",
    );
  });

  it("encoda nome de instance com espaço", () => {
    expect(buildSendTextUrl({ ...CFG, instance: "minha apex" })).toBe(
      "https://evolution.example.com/message/sendText/minha%20apex",
    );
  });

  it("remove trailing slash do baseUrl", () => {
    expect(buildSendTextUrl({ ...CFG, baseUrl: "https://example.com/" })).toBe(
      "https://example.com/message/sendText/apexy",
    );
  });
});

describe("buildSendTextBody", () => {
  it("usa keys 'number' e 'text' (formato Evolution)", () => {
    expect(buildSendTextBody({ phone: "5511999999999", message: "olá" })).toEqual({
      number: "5511999999999",
      text: "olá",
    });
  });
});

describe("buildSendLinkBody", () => {
  it("appenda linkUrl ao texto e ativa linkPreview", () => {
    const body = buildSendLinkBody({
      phone: "5511999999999",
      message: "Pagamento PIX:",
      linkUrl: "https://abacatepay.com/p/abc",
    });
    expect(body).toEqual({
      number: "5511999999999",
      text: "Pagamento PIX:\n\nhttps://abacatepay.com/p/abc",
      linkPreview: true,
    });
  });
});
