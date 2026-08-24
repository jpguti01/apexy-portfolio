import { describe, it, expect } from "vitest";
import crypto from "node:crypto";
import { verifySignature } from "../verify-signature";

const TEST_KEY = "test-public-key-abc123";

function signPayload(payload: string, key: string): string {
  return crypto.createHmac("sha256", key).update(Buffer.from(payload, "utf8")).digest("base64");
}

describe("verifySignature", () => {
  it("retorna true para assinatura válida (base64)", () => {
    const payload = '{"event":"transparent.completed","data":{"transparent":{"id":"x"}}}';
    const sig = signPayload(payload, TEST_KEY);
    expect(verifySignature(payload, sig, TEST_KEY)).toBe(true);
  });

  it("retorna false para assinatura inválida (key errada)", () => {
    const payload = '{"event":"transparent.completed","data":{"transparent":{"id":"x"}}}';
    const sig = signPayload(payload, "wrong-key");
    expect(verifySignature(payload, sig, TEST_KEY)).toBe(false);
  });

  it("retorna false para payload alterado", () => {
    const payload = '{"event":"transparent.completed","data":{"transparent":{"id":"x"}}}';
    const sig = signPayload(payload, TEST_KEY);
    const tampered = '{"event":"transparent.completed","data":{"transparent":{"id":"y"}}}';
    expect(verifySignature(tampered, sig, TEST_KEY)).toBe(false);
  });

  it("retorna false para signature de tamanho diferente sem crashar", () => {
    const payload = '{"x":1}';
    expect(verifySignature(payload, "abc", TEST_KEY)).toBe(false);
  });

  it("retorna false para signature vazia", () => {
    const payload = '{"x":1}';
    expect(verifySignature(payload, "", TEST_KEY)).toBe(false);
  });

  it("usa a public key padrão do AbacatePay quando override é omitido", () => {
    const payload = '{"x":1}';
    // Sem override, a verificação usa a public key hardcoded do módulo.
    // Sig de teste assinada com key arbitrária NÃO deve passar contra a key padrão.
    const sigComKeyArbitraria = signPayload(payload, "outra-key");
    expect(verifySignature(payload, sigComKeyArbitraria)).toBe(false);
  });
});
