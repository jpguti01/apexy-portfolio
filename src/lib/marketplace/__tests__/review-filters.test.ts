import { describe, it, expect } from "vitest";
import { validateReviewComment } from "../review-filters";

describe("validateReviewComment", () => {
  it("aceita texto limpo", () => {
    expect(validateReviewComment("Atendimento excelente, recomendo")).toEqual({ ok: true });
  });
  it("aceita comment null/empty", () => {
    expect(validateReviewComment(null)).toEqual({ ok: true });
    expect(validateReviewComment("")).toEqual({ ok: true });
  });
  it("bloqueia CPF formatado", () => {
    const r = validateReviewComment("Meu CPF é 123.456.789-00");
    expect(r).toEqual({ ok: false, reason: "cpf" });
  });
  it("bloqueia CPF sem pontuação (11 dígitos)", () => {
    const r = validateReviewComment("Liga 12345678900 que ajudo");
    expect(r).toEqual({ ok: false, reason: "cpf" });
  });
  it("bloqueia email", () => {
    const r = validateReviewComment("Manda mensagem para foo@bar.com");
    expect(r).toEqual({ ok: false, reason: "email" });
  });
  it("bloqueia telefone formatado", () => {
    const r = validateReviewComment("Liga (11) 99999-9999");
    expect(r).toEqual({ ok: false, reason: "phone" });
  });
  it("bloqueia palavrão", () => {
    const r = validateReviewComment("Atendimento foi uma merda");
    expect(r).toEqual({ ok: false, reason: "profanity" });
  });
  it("palavrão case-insensitive", () => {
    const r = validateReviewComment("Foi MERDA");
    expect(r.ok).toBe(false);
  });
  it("não confunde palavras parciais com palavrões", () => {
    expect(validateReviewComment("amerendado")).toEqual({ ok: true });
  });
  it("texto longo limpo passa", () => {
    const t = "Atendimento muito bom. Profissional atencioso. Recomendo bastante.".repeat(10);
    expect(validateReviewComment(t)).toEqual({ ok: true });
  });
});
