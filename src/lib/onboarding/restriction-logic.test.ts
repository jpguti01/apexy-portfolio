import { describe, expect, it } from 'vitest';
import {
  clinicalAccuracy,
  deriveClinicalAdaptations,
  requiredRestrictionValues,
  searchRestrictions,
  toggleRestriction,
  withRequiredRestrictions,
} from './restriction-logic';

describe('restriction clinical logic', () => {
  it('keeps nenhuma mutually exclusive', () => {
    expect([...toggleRestriction(new Set(['vegano']), 'nenhuma')]).toEqual(['nenhuma']);
    expect([...toggleRestriction(new Set(['nenhuma']), 'vegano')]).toEqual(['vegano']);
  });

  it('requires and locks gluten-free when celiac disease is selected', () => {
    const selected = toggleRestriction(new Set(['nenhuma']), 'doenca_celiaca');
    expect(selected).toEqual(new Set(['doenca_celiaca', 'sem_gluten']));
    expect(requiredRestrictionValues(selected)).toContain('sem_gluten');
    expect(toggleRestriction(selected, 'sem_gluten')).toEqual(selected);
  });

  it('normalizes older saved profiles with missing inferred restrictions', () => {
    expect(withRequiredRestrictions(new Set(['doenca_celiaca']))).toContain('sem_gluten');
  });

  it('derives workout and nutrition safeguards', () => {
    expect(deriveClinicalAdaptations(['lesao_joelho', 'hipertensao'])).toMatchObject({
      lowImpactTraining: true,
      avoidJumping: true,
      limitSodium: true,
      limitStimulants: true,
    });
  });

  it('finds predictive results using aliases', () => {
    expect(searchRestrictions('Gastr').map((item) => item.value)).toContain('gastrite_refluxo');
    expect(searchRestrictions('pressao alta').map((item) => item.value)).toContain('hipertensao');
  });

  it('raises accuracy as the clinical map becomes more complete', () => {
    expect(clinicalAccuracy(new Set())).toBe(0);
    expect(clinicalAccuracy(new Set(['vegano']))).toBe(30);
    expect(clinicalAccuracy(new Set(['vegano', 'sem_lactose', 'hipertensao']))).toBe(90);
  });
});
