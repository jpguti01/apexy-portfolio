import { describe, it, expect } from 'vitest';
import { CLINICO_WIDGET_TOOLS, dispatchTool } from './index';
import type { ToolContext } from './types';

describe('CLINICO_WIDGET_TOOLS', () => {
  it('exporta exatamente 5 tools', () => {
    expect(CLINICO_WIDGET_TOOLS).toHaveLength(5);
  });

  it('todos os nomes esperados estão presentes', () => {
    const names = CLINICO_WIDGET_TOOLS.map((t) => t.name);
    expect(names).toEqual([
      'get_patient_by_phone',
      'get_patient_summary',
      'get_recent_checkins',
      'get_appointments',
      'get_active_plan',
    ]);
  });

  it('cada tool tem name, description, input_schema', () => {
    for (const t of CLINICO_WIDGET_TOOLS) {
      expect(t.name).toBeTruthy();
      expect(t.description).toBeTruthy();
      expect(t.input_schema).toBeTruthy();
    }
  });
});

describe('dispatchTool', () => {
  const baseCtx: ToolContext = {
    role: 'admin',
    doctorId: null,
    sessionPatientId: 'pat-1',
    supabase: {} as never,
  };

  it('rejeita tool desconhecida', async () => {
    const res = await dispatchTool('inexistente', { foo: 'bar' }, baseCtx);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/desconhecida/i);
  });

  it('rejeita input inválido com Zod', async () => {
    const res = await dispatchTool('get_patient_by_phone', { phone: '' }, baseCtx);
    expect(res.ok).toBe(false);
  });
});
