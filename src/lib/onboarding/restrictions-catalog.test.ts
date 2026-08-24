import { describe, it, expect } from 'vitest';
import {
  RESTRICTIONS,
  GROUP_LABELS,
  type RestrictionGroup,
} from './restrictions-catalog';

describe('restrictions-catalog', () => {
  it('expoe pelo menos 50 entradas', () => {
    expect(RESTRICTIONS.length).toBeGreaterThanOrEqual(50);
  });

  it('toda entrada tem value, label, group', () => {
    for (const r of RESTRICTIONS) {
      expect(r.value).toBeTruthy();
      expect(r.label).toBeTruthy();
      expect(r.group).toBeTruthy();
    }
  });

  it('todos os values sao unicos', () => {
    const values = RESTRICTIONS.map((r) => r.value);
    expect(new Set(values).size).toBe(values.length);
  });

  it('expoe entradas blocks_ai_plan = true para patologias graves', () => {
    const blockers = RESTRICTIONS.filter((r) => r.blocks_ai_plan).map((r) => r.value);
    const expected = [
      'diabetes_tipo_1',
      'diabetes_tipo_2',
      'doenca_renal',
      'gravidez',
      'amamentacao',
      'transtorno_alimentar',
      'compulsao_alimentar',
      'pos_bariatrica',
    ];
    for (const code of expected) {
      expect(blockers).toContain(code);
    }
    expect(blockers).not.toContain('doenca_celiaca');
    expect(blockers).not.toContain('lesao_joelho');
    expect(blockers).not.toContain('hernia_disco');
  });

  it('estilos alimentares nao sao blocks_ai_plan', () => {
    const stylesNotBlocking = RESTRICTIONS.filter(
      (r) => r.group === 'estilo' && r.blocks_ai_plan === true,
    );
    expect(stylesNotBlocking).toHaveLength(0);
  });

  it('GROUP_LABELS cobre todos os grupos usados', () => {
    const groups = new Set<RestrictionGroup>(RESTRICTIONS.map((r) => r.group));
    for (const g of groups) {
      expect(GROUP_LABELS[g]).toBeTruthy();
    }
  });
});
