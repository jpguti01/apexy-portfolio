import { describe, it, expect } from 'vitest';
import { renderPlanPdf, type PlanJson } from '../plan-pdf';

const validPlan: PlanJson = {
  target_kcal: 2200,
  target_macros: { protein_g: 165, carb_g: 220, fat_g: 73 },
  meals: [
    {
      slot: 'cafe',
      time: '07:00',
      title: 'Café da manhã proteico',
      items: [
        { name: 'Ovos mexidos', qty_g: 100 },
        { name: 'Pão integral', qty_g: 50 },
        { name: 'Banana', qty_g: 100 },
      ],
      estimated_kcal: 410,
    },
    {
      slot: 'almoco',
      time: '12:30',
      title: 'Almoço completo',
      items: [
        { name: 'Arroz integral', qty_g: 150 },
        { name: 'Feijão preto', qty_g: 100 },
        { name: 'Frango grelhado', qty_g: 150 },
        { name: 'Salada verde', qty_g: 200 },
      ],
      estimated_kcal: 720,
    },
  ],
};

const PDF_TEST_TIMEOUT_MS = 15_000;

describe('renderPlanPdf', () => {
  it('produces a non-empty PDF buffer for valid plan', async () => {
    const buffer = await renderPlanPdf({
      patientName: 'João Silva',
      doctorName: 'Dra. Maria Oliveira',
      generatedAt: '2026-05-28T15:00:00Z',
      plan: validPlan,
    });
    expect(buffer).toBeInstanceOf(Uint8Array);
    expect(buffer.length).toBeGreaterThan(1000); // PDF mínimo > 1KB
  }, PDF_TEST_TIMEOUT_MS);

  it('starts with PDF magic bytes %PDF', async () => {
    const buffer = await renderPlanPdf({
      patientName: 'Test',
      doctorName: 'Dr. Test',
      generatedAt: new Date().toISOString(),
      plan: validPlan,
    });
    const header = new TextDecoder().decode(buffer.slice(0, 4));
    expect(header).toBe('%PDF');
  }, PDF_TEST_TIMEOUT_MS);

  it('handles plan with notes', async () => {
    const buffer = await renderPlanPdf({
      patientName: 'Maria',
      doctorName: 'Dra. Ana',
      generatedAt: new Date().toISOString(),
      plan: validPlan,
      notes: 'Importante: tomar muita água ao longo do dia (mínimo 2.5L).',
    });
    expect(buffer.length).toBeGreaterThan(1000);
  }, PDF_TEST_TIMEOUT_MS);

  it('handles plan with all 5 meal slots', async () => {
    const fullPlan: PlanJson = {
      ...validPlan,
      meals: [
        { slot: 'cafe', time: '07:00', title: 'Café', items: [{ name: 'X', qty_g: 50 }], estimated_kcal: 200 },
        { slot: 'lanche', time: '10:00', title: 'Lanche AM', items: [{ name: 'Y', qty_g: 30 }], estimated_kcal: 150 },
        { slot: 'almoco', time: '13:00', title: 'Almoço', items: [{ name: 'Z', qty_g: 200 }], estimated_kcal: 600 },
        { slot: 'jantar', time: '19:00', title: 'Jantar', items: [{ name: 'W', qty_g: 150 }], estimated_kcal: 500 },
        { slot: 'ceia', time: '22:00', title: 'Ceia', items: [{ name: 'V', qty_g: 100 }], estimated_kcal: 200 },
      ],
    };
    const buffer = await renderPlanPdf({
      patientName: 'Full Plan',
      doctorName: 'Dr. Full',
      generatedAt: new Date().toISOString(),
      plan: fullPlan,
    });
    expect(buffer.length).toBeGreaterThan(1000);
  }, PDF_TEST_TIMEOUT_MS);
});
