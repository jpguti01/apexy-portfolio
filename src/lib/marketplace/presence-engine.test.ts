import { describe, expect, it } from 'vitest';
import {
  buildMarketplaceCreationHref,
  computePresenceScore,
  estimateMacroLead,
  macroLeadSummary,
} from './presence-engine';

describe('marketplace presence engine', () => {
  it('weights public presence completion', () => {
    const score = computePresenceScore([
      { id: 'slug', label: 'Link publico', detail: '', done: true, weight: 2 },
      { id: 'reviews', label: 'Reviews', detail: '', done: false },
      { id: 'content', label: 'Conteudo', detail: '', done: true },
    ]);

    expect(score.percent).toBe(75);
    expect(score.completed.map((signal) => signal.id)).toEqual(['slug', 'content']);
    expect(score.missing.map((signal) => signal.id)).toEqual(['reviews']);
  });

  it('builds publication hrefs with assistant context', () => {
    expect(
      buildMarketplaceCreationHref('recipe', {
        topic: 'Cafe da manha para hipertrofia sem ovos',
        source: 'search-demand',
        angle: 'Receita em 2 min',
      }),
    ).toBe(
      '/marketplace/conteudo/receitas/novo?topic=Cafe+da+manha+para+hipertrofia+sem+ovos&source=search-demand&angle=Receita+em+2+min',
    );
  });

  it('estimates macros inside sane clinical bounds', () => {
    const estimate = estimateMacroLead({
      sex: 'female',
      age: 32,
      weightKg: 68,
      heightCm: 168,
      activity: 'moderate',
      goal: 'hypertrophy',
    });

    expect(estimate.calories).toBeGreaterThan(1900);
    expect(estimate.proteinG).toBe(136);
    expect(estimate.carbsG).toBeGreaterThan(180);
    expect(macroLeadSummary({
      sex: 'female',
      age: 32,
      weightKg: 68,
      heightCm: 168,
      activity: 'moderate',
      goal: 'hypertrophy',
    }, estimate)).toContain('hipertrofia');
  });
});
