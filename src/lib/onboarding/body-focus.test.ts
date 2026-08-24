import { describe, expect, it } from 'vitest';
import {
  bodyFocusInsight,
  matchingPreset,
  normalizeBodyFocusRegions,
  safeModeRegions,
} from './body-focus';

describe('body focus logic', () => {
  it('normalizes the legacy arms region', () => {
    expect(normalizeBodyFocusRegions(['bracos'])).toEqual(['biceps', 'antebraco']);
  });

  it('recognizes classic workout presets independent of order', () => {
    expect(matchingPreset(['triceps', 'peito', 'ombros'])).toBe('push');
    expect(matchingPreset(['costas', 'biceps', 'trapezio'])).toBe('pull');
  });

  it('maps injuries to safe-mode muscle regions', () => {
    const safe = safeModeRegions(['lesao_joelho', 'hernia_disco']);
    expect(safe).toContain('pernas');
    expect(safe).toContain('posteriores');
    expect(safe).toContain('core');
    expect(safe).toContain('costas');
  });

  it('creates a contextual insight for a push workout', () => {
    expect(bodyFocusInsight(
      ['peito', 'ombros', 'triceps'],
      { peito: 'primary', ombros: 'secondary', triceps: 'secondary' },
    )).toContain('Push Day');
  });
});
