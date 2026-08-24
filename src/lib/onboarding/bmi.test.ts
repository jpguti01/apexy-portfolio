import { describe, it, expect } from 'vitest';
import { calculateBmi, bmiMessage } from './bmi';

describe('calculateBmi', () => {
  it('retorna IMC correto com 1 casa decimal', () => {
    expect(calculateBmi(70, 175)).toBe(22.9);
    expect(calculateBmi(90, 180)).toBe(27.8);
    expect(calculateBmi(50, 160)).toBe(19.5);
  });

  it('retorna null para entradas invalidas', () => {
    expect(calculateBmi(0, 175)).toBeNull();
    expect(calculateBmi(70, 0)).toBeNull();
  });
});

describe('bmiMessage', () => {
  it('retorna mensagem motivacional por faixa', () => {
    expect(bmiMessage(17)).toContain('abaixo');
    expect(bmiMessage(22)).toContain('saudavel');
    expect(bmiMessage(27)).toContain('sobrepeso');
    expect(bmiMessage(32)).toContain('obesidade');
  });
});
