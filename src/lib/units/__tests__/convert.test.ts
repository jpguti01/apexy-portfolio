import { describe, expect, it } from 'vitest';
import { kgToLb, lbToKg, cmToFtIn, ftInToCm, mlToFlOz, flOzToMl } from '../convert';

describe('weight', () => {
  it('kgToLb', () => expect(kgToLb(100)).toBeCloseTo(220.462, 2));
  it('lbToKg', () => expect(lbToKg(220.462)).toBeCloseTo(100, 2));
  it('round-trips kg→lb→kg', () => expect(lbToKg(kgToLb(74.8))).toBeCloseTo(74.8, 5));
});

describe('height', () => {
  it('cmToFtIn 178 → 5ft 10in', () => {
    const { ft, inch } = cmToFtIn(178);
    expect(ft).toBe(5);
    expect(inch).toBe(10);
  });
  it('ftInToCm 5ft10in ≈ 177.8', () => expect(ftInToCm(5, 10)).toBeCloseTo(177.8, 1));
  it('propagates 12in carry to next foot (182cm → 6ft 0in, not 5ft 12in)', () => {
    // 182cm ≈ 71.65in → 5ft + round(11.65)=12in → carries to 6ft 0in
    const { ft, inch } = cmToFtIn(182);
    expect(ft).toBe(6);
    expect(inch).toBe(0);
  });
});

describe('volume', () => {
  it('mlToFlOz', () => expect(mlToFlOz(1000)).toBeCloseTo(33.814, 2));
  it('round-trips ml→flOz→ml', () => expect(flOzToMl(mlToFlOz(2000))).toBeCloseTo(2000, 4));
});
