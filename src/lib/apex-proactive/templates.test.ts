// src/lib/apex-proactive/templates.test.ts
import { describe, it, expect } from 'vitest';
import { renderTemplate } from './templates';

describe('templates', () => {
  it('morning_briefing interpola nome + treino + refeicao', () => {
    const out = renderTemplate('morning_briefing', {
      profileName: 'Joao',
      trainingName: 'Treino B',
      highlightMeal: 'almoco',
    });
    expect(out.title).toContain('Bom dia');
    expect(out.body).toContain('Joao');
    expect(out.body).toContain('Treino B');
    expect(out.body).toContain('almoco');
  });

  it('streak_breaking mostra horas restantes e contador', () => {
    const out = renderTemplate('streak_breaking', { streakCount: 12, hoursLeft: 4 });
    expect(out.body).toContain('12');
    expect(out.body).toContain('4');
    expect(out.cta_href).toBe('/hoje#checkin');
  });

  it('streak_milestone 7 dias usa texto limpo', () => {
    const out = renderTemplate('streak_milestone', { profileName: 'Joao', streakCount: 7 });
    expect(out.body).not.toMatch(/\u{1F525}|fogo/iu);
    expect(out.body).toContain('7');
  });

  it('missed_checkin_2d tem tom empatico', () => {
    const out = renderTemplate('missed_checkin_2d', { profileName: 'Joao' });
    expect(out.body.toLowerCase()).toMatch(/senti sua falta|tudo bem/);
    expect(out.cta_href).toBe('/hoje#checkin');
  });

  it('achievement_unlocked inclui titulo e descricao', () => {
    const out = renderTemplate('achievement_unlocked', {
      title: '7 dias seguidos',
      description: 'Uma semana inteira de check-ins.',
    });
    expect(out.title).toContain('7 dias seguidos');
    expect(out.body).toContain('Uma semana inteira');
  });

  it('new_plan_generated lista mudancas', () => {
    const out = renderTemplate('new_plan_generated', {
      diffSummary: 'mais proteina no cafe da manha',
    });
    expect(out.body).toContain('mais proteina');
  });

  it('nao substitui por undefined quando prop falta', () => {
    const out = renderTemplate('morning_briefing', {
      profileName: 'Joao',
      trainingName: 'Treino A',
    });
    expect(out.body).not.toContain('undefined');
  });
});
