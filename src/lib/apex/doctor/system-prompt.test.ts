import { describe, expect, it } from 'vitest';
import { buildSystemPrompt } from './system-prompt';

describe('doctor Apex system prompt locale', () => {
  it('keeps the clinical rules and requires English responses when English is selected', () => {
    const prompt = buildSystemPrompt('patient', null, 'en');
    expect(prompt).toContain('consultar_diretriz');
    expect(prompt).toContain('Respond entirely in English');
  });

  it('uses the selected German locale for operational modes as well', () => {
    const prompt = buildSystemPrompt(null, 'autofill', 'de');
    expect(prompt).toContain('Respond entirely in German');
  });

  it('rejects false precision and unvalidated personalization in clinical mode', () => {
    const prompt = buildSystemPrompt('patient', null, 'pt-BR');

    expect(prompt).toContain('não se torna evidência validada');
    expect(prompt).toContain('previsão individual exata');
    expect(prompt).toContain('Não use somatotipos');
    expect(prompt).toContain('exercicio-oncologia');
  });

  it('uses the evidence protocols instead of rigid hypertrophy ranges', () => {
    const prompt = buildSystemPrompt('patient', null, 'pt-BR');

    expect(prompt).toContain('volume-treino-hipertrofia');
    expect(prompt).toContain('periodizacao-treinamento-resistido');
    expect(prompt).toContain('intervalo-descanso-treino-resistido');
    expect(prompt).toContain('personalizacao-ia-aderencia-treino');
    expect(prompt).toContain('nutricao-peri-treino');
    expect(prompt).toContain('sono-recuperacao-desempenho');
    expect(prompt).toContain('baixa-disponibilidade-energetica-reds');
    expect(prompt).toContain('treino-concorrente-forca-endurance');
    expect(prompt).toContain('testosterona-trt-hipogonadismo');
    expect(prompt).toContain('anabolizantes-reducao-danos');
    expect(prompt).toContain('Recuse montar ou otimizar ciclo');
    expect(prompt).toContain('trilha de auditoria');
    expect(prompt).toContain('risco imediato');
    expect(prompt).not.toContain('10–20 séries efetivas');
    expect(prompt).not.toContain('Reps de hipertrofia em 6–12');
  });
});
