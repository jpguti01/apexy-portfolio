import { describe, it, expect } from 'vitest';
import type { ToolContext, ToolResult } from './types';

describe('ToolContext', () => {
  it('aceita role doctor com doctor_id', () => {
    const ctx: ToolContext = {
      role: 'doctor',
      doctorId: 'doc-1',
      sessionPatientId: 'pat-1',
      supabase: {} as never,
    };
    expect(ctx.role).toBe('doctor');
    expect(ctx.doctorId).toBe('doc-1');
  });

  it('aceita role admin sem doctorId', () => {
    const ctx: ToolContext = {
      role: 'admin',
      doctorId: null,
      sessionPatientId: 'pat-1',
      supabase: {} as never,
    };
    expect(ctx.role).toBe('admin');
    expect(ctx.doctorId).toBeNull();
  });
});

describe('ToolResult', () => {
  it('aceita formato success com data', () => {
    const ok: ToolResult<{ x: number }> = { ok: true, data: { x: 1 } };
    expect(ok.ok).toBe(true);
  });

  it('aceita formato error com message', () => {
    const err: ToolResult<unknown> = { ok: false, error: 'falhou' };
    expect(err.ok).toBe(false);
  });
});
