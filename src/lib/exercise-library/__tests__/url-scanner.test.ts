import { describe, expect, it } from 'vitest';
import { assertSupportedExerciseUrl, extractExerciseCandidate } from '../url-scanner';

describe('exercise url scanner', () => {
  it('extracts a Befit exercise title and body part', () => {
    const html = `
      <html>
        <head><title>Chest Press Machine - Befit</title></head>
        <body>
          <a>Chest</a>
          <h1>Chest Press Machine</h1>
          <p>The chest press machine is a strength exercise.</p>
        </body>
      </html>
    `;
    const candidate = extractExerciseCandidate('https://appbefit.com/exercises/chest-press-machine/', html);
    expect(candidate.provider).toBe('appbefit');
    expect(candidate.name).toBe('Chest Press Machine');
    expect(candidate.bodyPart).toBe('peito');
    expect(candidate.warnings[0]).toContain('Mídias de terceiros');
  });

  it('extracts SmartWorkout localized and alternate names', () => {
    const html = `
      <html>
        <body>
          <h1>Supino Inclinado com Barra</h1>
          <h2>Incline Barbell Bench Press</h2>
          <p>exercise_detail.body_part: enums.body_part.CHEST</p>
        </body>
      </html>
    `;
    const candidate = extractExerciseCandidate(
      'https://smartworkout.app/pt/biblioteca-de-exerc%C3%ADcios/peito/supino-inclinado-com-barra',
      html,
    );
    expect(candidate.provider).toBe('smartworkout');
    expect(candidate.name).toBe('Supino Inclinado com Barra');
    expect(candidate.alternateName).toBe('Incline Barbell Bench Press');
    expect(candidate.bodyPart).toBe('peito');
  });

  it('rejects unsupported hosts', () => {
    expect(() => assertSupportedExerciseUrl('https://example.com/exercise')).toThrow('unsupported_host');
  });
});
