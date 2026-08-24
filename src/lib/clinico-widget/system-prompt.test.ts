import { describe, it, expect } from 'vitest';
import { buildSystemPrompt } from './system-prompt';

describe('buildSystemPrompt', () => {
  it('inclui contexto do paciente quando fornecido', () => {
    const prompt = buildSystemPrompt({
      patientName: 'Maria',
      patientId: 'pat-1',
      ageYears: 32,
      goal: 'cutting',
      summaryText: 'Plano vigente: Cutting Q2; Próxima consulta: 2026-05-01.',
    });
    expect(prompt).toContain('Maria');
    expect(prompt).toContain('pat-1');
    expect(prompt).toContain('Cutting Q2');
  });

  it('declara papel de assistente do humano (não do paciente)', () => {
    const prompt = buildSystemPrompt({
      patientName: 'Maria',
      patientId: 'pat-1',
      ageYears: null,
      goal: null,
      summaryText: '',
    });
    expect(prompt.toLowerCase()).toMatch(/assistir|operador|humano|atendimento/);
    expect(prompt.toLowerCase()).not.toMatch(/responda ao paciente|responda no whatsapp/);
  });

  it('proíbe write actions explicitamente', () => {
    const prompt = buildSystemPrompt({
      patientName: 'Maria',
      patientId: 'pat-1',
      ageYears: null,
      goal: null,
      summaryText: '',
    });
    expect(prompt.toLowerCase()).toMatch(/não.*(criar|alterar|salvar|escrever)/);
  });
});
