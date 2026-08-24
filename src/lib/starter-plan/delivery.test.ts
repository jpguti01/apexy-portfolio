import { describe, expect, it } from 'vitest';
import { buildStarterPlan } from './engine';
import { buildStarterWhatsAppMessage, deliveryStatus, normalizeWhatsAppPhone } from './delivery';

describe('starter plan WhatsApp delivery helpers', () => {
  it('normalizes Brazilian and international phone numbers', () => {
    expect(normalizeWhatsAppPhone('(11) 99876-5432')).toBe('5511998765432');
    expect(normalizeWhatsAppPhone('+55 11 99876-5432')).toBe('5511998765432');
    expect(normalizeWhatsAppPhone('+1 415 555 0100', 'US')).toBe('14155550100');
    expect(normalizeWhatsAppPhone('123')).toBeNull();
  });

  it('builds transparent 30-day copy without promising professional review', () => {
    const bundle = buildStarterPlan({
      patientName: 'Ana Souza', sex: 'female', birthDate: '1995-01-01', heightCm: 165,
      weightKg: 62, activityLevel: 'moderate', nutritionGoal: 'maintenance', restrictions: [],
      bodyFocusRegions: ['corpo_todo'], trainingLevel: 3, nutritionLevel: 2,
      trainingDaysPerWeek: 3, trainingEnvironment: 'gym',
    }, new Date('2026-06-01T12:00:00-03:00'));
    const message = buildStarterWhatsAppMessage('Ana Souza', bundle);

    expect(message).toContain('Ana, seu programa inicial Apexy está pronto.');
    expect(message).toContain('2026-06-01 a 2026-06-30');
    expect(message).toContain('ponto de partida automatizado');
  });

  it('derives sent, partial and failed delivery states', () => {
    expect(deliveryStatus({ nutrition: 'n', workout: 'w', errors: [] })).toBe('sent');
    expect(deliveryStatus({ nutrition: 'n', errors: ['workout'] })).toBe('partial');
    expect(deliveryStatus({ errors: ['nutrition', 'workout'] })).toBe('failed');
  });
});
