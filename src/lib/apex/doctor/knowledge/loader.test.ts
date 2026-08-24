import { describe, expect, it } from 'vitest';
import { getProtocolBySlug, listProtocols, searchProtocols } from './loader';

describe('Apex clinical knowledge bundle', () => {
  it('includes the curated protocols added by the evidence review', () => {
    const slugs = listProtocols().map((protocol) => protocol.slug);

    expect(slugs).toContain('periodizacao-treinamento-resistido');
    expect(slugs).toContain('exercicio-oncologia');
    expect(slugs).toContain('nutricao-precisao-ia');
    expect(slugs).toContain('intervalo-descanso-treino-resistido');
    expect(slugs).toContain('personalizacao-ia-aderencia-treino');
    expect(slugs).toContain('sono-recuperacao-desempenho');
    expect(slugs).toContain('baixa-disponibilidade-energetica-reds');
    expect(slugs).toContain('treino-concorrente-forca-endurance');
    expect(slugs).toContain('testosterona-trt-hipogonadismo');
    expect(slugs).toContain('anabolizantes-reducao-danos');
  });

  it('preserves safety limits in the oncology protocol', () => {
    const protocol = getProtocolBySlug('exercicio-oncologia');

    expect(protocol?.body).toContain('não extrapolar o resultado');
    expect(protocol?.body).toContain('Nunca prometer cura');
    expect(protocol?.sources.join(' ')).toContain('PMID 40450658');
  });

  it('finds periodization and precision nutrition by keyword', () => {
    expect(searchProtocols('periodização')[0]?.slug).toBe('periodizacao-treinamento-resistido');
    expect(searchProtocols('microbioma')[0]?.slug).toBe('nutricao-precisao-ia');
  });

  it('keeps the new evidence corrections discoverable', () => {
    expect(searchProtocols('intervalo descanso')[0]?.slug).toBe('intervalo-descanso-treino-resistido');
    expect(searchProtocols('aderencia machine learning')[0]?.slug).toBe('personalizacao-ia-aderencia-treino');

    const nutrition = getProtocolBySlug('nutricao-peri-treino');
    expect(nutrition?.body).toContain('não encontrou efeito significativo');
    expect(nutrition?.body).toContain('Não existe uma janela anabólica rígida');
  });

  it('finds recovery, RED-S, and concurrent training safeguards', () => {
    expect(searchProtocols('sono recuperação')[0]?.slug).toBe('sono-recuperacao-desempenho');
    expect(searchProtocols('baixa disponibilidade energética')[0]?.slug).toBe('baixa-disponibilidade-energetica-reds');
    expect(searchProtocols('treino concorrente cardio')[0]?.slug).toBe('treino-concorrente-forca-endurance');

    expect(getProtocolBySlug('sono-recuperacao-desempenho')?.body).toContain('não exige automaticamente cancelar');
    expect(getProtocolBySlug('baixa-disponibilidade-energetica-reds')?.body).toContain('não deve diagnosticar RED-S');
  });

  it('preserves hormone-care diagnosis and harm-reduction guardrails', () => {
    expect(searchProtocols('TRT hipogonadismo')[0]?.slug).toBe('testosterona-trt-hipogonadismo');
    expect(searchProtocols('anabolizantes redução de danos')[0]?.slug).toBe('anabolizantes-reducao-danos');
    expect(getProtocolBySlug('testosterona-trt-hipogonadismo')?.body).toContain('Não criar protocolo, ciclo');
    expect(getProtocolBySlug('anabolizantes-reducao-danos')?.body).toContain('não pode montar ciclo');
  });
});
