import { describe, expect, it } from "vitest";
import { Webhook } from "svix";
import { JunctionSignatureError, verifyJunctionSignature } from "./signature";

const TEST_SECRET = "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw";

interface SignedRequest {
  rawBody: string;
  headers: Headers;
}

function sign(secret: string, body: object, msgId = "msg_1abc", at = new Date()): SignedRequest {
  const rawBody = JSON.stringify(body);
  const wh = new Webhook(secret);
  const signature = wh.sign(msgId, at, rawBody);
  const headers = new Headers({
    "svix-id": msgId,
    "svix-timestamp": Math.floor(at.getTime() / 1000).toString(),
    "svix-signature": signature,
  });
  return { rawBody, headers };
}

const VALID_ENVELOPE = {
  event_type: "daily.data.body.created",
  user_id: "junc-user-1",
  data: { calendar_date: "2026-04-26", weight: 80.5 },
};

describe("verifyJunctionSignature", () => {
  it("retorna o envelope quando a assinatura é válida", () => {
    const { rawBody, headers } = sign(TEST_SECRET, VALID_ENVELOPE);
    const result = verifyJunctionSignature({
      rawBody,
      headers,
      secret: TEST_SECRET,
    });
    expect(result.event_type).toBe("daily.data.body.created");
    expect(result.user_id).toBe("junc-user-1");
  });

  it("lança missing_secret quando o secret está vazio", () => {
    const { rawBody, headers } = sign(TEST_SECRET, VALID_ENVELOPE);
    expect(() =>
      verifyJunctionSignature({ rawBody, headers, secret: "" }),
    ).toThrow(JunctionSignatureError);
    try {
      verifyJunctionSignature({ rawBody, headers, secret: "" });
    } catch (err) {
      expect((err as JunctionSignatureError).message).toBe("missing_secret");
    }
  });

  it("lança missing_svix_headers quando faltam headers svix-*", () => {
    const rawBody = JSON.stringify(VALID_ENVELOPE);
    const headers = new Headers(); // sem nada
    expect(() =>
      verifyJunctionSignature({ rawBody, headers, secret: TEST_SECRET }),
    ).toThrow(/missing_svix_headers/);
  });

  it("lança invalid_signature quando o secret é diferente", () => {
    const { rawBody, headers } = sign(TEST_SECRET, VALID_ENVELOPE);
    const wrongSecret = "whsec_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
    expect(() =>
      verifyJunctionSignature({ rawBody, headers, secret: wrongSecret }),
    ).toThrow(/invalid_signature/);
  });

  it("lança invalid_signature quando o body foi adulterado", () => {
    const { headers } = sign(TEST_SECRET, VALID_ENVELOPE);
    const tampered = JSON.stringify({ ...VALID_ENVELOPE, user_id: "attacker" });
    expect(() =>
      verifyJunctionSignature({ rawBody: tampered, headers, secret: TEST_SECRET }),
    ).toThrow(/invalid_signature/);
  });

  it("lança malformed_envelope se o JSON não tem os campos esperados", () => {
    const { rawBody, headers } = sign(TEST_SECRET, { foo: "bar" });
    expect(() =>
      verifyJunctionSignature({ rawBody, headers, secret: TEST_SECRET }),
    ).toThrow(/malformed_envelope/);
  });
});
