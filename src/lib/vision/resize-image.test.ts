import { describe, it, expect } from "vitest";
import { computeTarget } from "./resize-image";

describe("computeTarget", () => {
  it("não escala se imagem já cabe em maxDim", () => {
    expect(computeTarget(800, 600, 1024)).toEqual({ width: 800, height: 600 });
    expect(computeTarget(1024, 1024, 1024)).toEqual({ width: 1024, height: 1024 });
  });

  it("escala landscape (width > height) reduzindo pro maxDim no width", () => {
    const out = computeTarget(2048, 1024, 1024);
    expect(out.width).toBe(1024);
    expect(out.height).toBe(512);
  });

  it("escala portrait (height > width) reduzindo pro maxDim no height", () => {
    const out = computeTarget(1024, 2048, 1024);
    expect(out.width).toBe(512);
    expect(out.height).toBe(1024);
  });

  it("mantém aspect ratio em escala fracionária", () => {
    const out = computeTarget(3000, 2000, 1024);
    expect(out.width).toBe(1024);
    // 1024 * (2000/3000) = 682.66 → arredondado 683
    expect(out.height).toBe(683);
  });

  it("retorna zero pra entrada inválida", () => {
    expect(computeTarget(0, 100, 1024)).toEqual({ width: 0, height: 0 });
    expect(computeTarget(100, 0, 1024)).toEqual({ width: 0, height: 0 });
  });

  it("respeita maxDim diferente", () => {
    expect(computeTarget(2000, 1000, 500)).toEqual({ width: 500, height: 250 });
  });

  it("quadrado escala ambos os lados igual", () => {
    expect(computeTarget(4000, 4000, 1024)).toEqual({ width: 1024, height: 1024 });
  });
});
