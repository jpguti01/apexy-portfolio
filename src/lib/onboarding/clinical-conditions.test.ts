import { describe, it, expect } from 'vitest';
import {
  hasBlockingClinicalConditions,
  getBlockingConditions,
} from './clinical-conditions';

describe('clinical-conditions', () => {
  describe('hasBlockingClinicalConditions', () => {
    it('retorna false para array vazio', () => {
      expect(hasBlockingClinicalConditions([])).toBe(false);
    });

    it('retorna false para apenas estilos alimentares', () => {
      expect(hasBlockingClinicalConditions(['vegano', 'sem_lactose'])).toBe(false);
    });

    it('retorna true para diabetes tipo 1', () => {
      expect(hasBlockingClinicalConditions(['diabetes_tipo_1'])).toBe(true);
    });

    it('retorna true mesmo se misturado com nao-bloqueantes', () => {
      expect(hasBlockingClinicalConditions(['vegano', 'gravidez'])).toBe(true);
    });

    it('retorna false para patologias nao-bloqueantes', () => {
      expect(hasBlockingClinicalConditions(['pre_diabetes', 'hipertensao'])).toBe(false);
    });

    it('ignora codigos desconhecidos', () => {
      expect(hasBlockingClinicalConditions(['xpto_inexistente'])).toBe(false);
    });
  });

  describe('getBlockingConditions', () => {
    it('retorna array vazio quando nao ha bloqueio', () => {
      expect(getBlockingConditions(['vegano'])).toEqual([]);
    });

    it('retorna entradas Restriction completas dos bloqueios', () => {
      const result = getBlockingConditions(['diabetes_tipo_1', 'gravidez', 'vegano']);
      expect(result).toHaveLength(2);
      expect(result.map((r) => r.value)).toEqual(['diabetes_tipo_1', 'gravidez']);
      expect(result[0].label).toBe('Diabetes tipo 1');
      expect(result[1].label).toBe('Gravidez');
    });

    it('preserva a ordem do catalogo, nao do input', () => {
      // gravidez vem depois de diabetes_tipo_1 no catalogo
      const result = getBlockingConditions(['gravidez', 'diabetes_tipo_1']);
      expect(result.map((r) => r.value)).toEqual(['diabetes_tipo_1', 'gravidez']);
    });
  });
});
