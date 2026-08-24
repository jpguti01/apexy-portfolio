import { describe, it, expect } from "vitest";
import { maskCpf, unmaskCpf, isValidCpf } from "../cpf";

describe("maskCpf", () => {
  it("formata 11 dígitos como 000.000.000-00", () => {
    expect(maskCpf("12345678909")).toBe("123.456.789-09");
  });
  it("formata progressivamente conforme o usuário digita", () => {
    expect(maskCpf("123")).toBe("123");
    expect(maskCpf("1234")).toBe("123.4");
    expect(maskCpf("123456")).toBe("123.456");
    expect(maskCpf("1234567")).toBe("123.456.7");
    expect(maskCpf("123456789")).toBe("123.456.789");
    expect(maskCpf("1234567890")).toBe("123.456.789-0");
  });
  it("ignora caracteres não numéricos no input", () => {
    expect(maskCpf("123.456.789-09")).toBe("123.456.789-09");
    expect(maskCpf("abc12def345")).toBe("123.45");
  });
  it("trunca acima de 11 dígitos", () => {
    expect(maskCpf("123456789012345")).toBe("123.456.789-01");
  });
});

describe("unmaskCpf", () => {
  it("remove pontuação", () => {
    expect(unmaskCpf("123.456.789-09")).toBe("12345678909");
  });
});

describe("isValidCpf", () => {
  it("aceita CPF válido", () => {
    expect(isValidCpf("11144477735")).toBe(true);
  });
  it("rejeita CPF com tamanho errado", () => {
    expect(isValidCpf("12345")).toBe(false);
    expect(isValidCpf("123456789012")).toBe(false);
  });
  it("rejeita CPF com todos dígitos iguais", () => {
    expect(isValidCpf("11111111111")).toBe(false);
    expect(isValidCpf("00000000000")).toBe(false);
  });
  it("rejeita CPF com DV errado", () => {
    expect(isValidCpf("12345678900")).toBe(false);
  });
  it("aceita CPF formatado e desformatado", () => {
    expect(isValidCpf("111.444.777-35")).toBe(true);
  });
});
