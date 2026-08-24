import { describe, it, expect, vi } from 'vitest';
import { runAgent } from './agent';
import type { ToolContext } from './tools/types';

const baseCtx: ToolContext = {
  role: 'admin',
  doctorId: null,
  sessionPatientId: 'pat-1',
  supabase: {} as never,
};

function fakeAnthropic(scripts: Array<{ stop_reason: string; content: unknown[] }>) {
  let i = 0;
  return {
    messages: {
      create: vi.fn(async () => {
        const r = scripts[i++];
        return r ?? { stop_reason: 'end_turn', content: [{ type: 'text', text: 'fim' }] };
      }),
    },
  } as never;
}

describe('runAgent', () => {
  it('caso simples: end_turn na primeira chamada', async () => {
    const anthropic = fakeAnthropic([
      { stop_reason: 'end_turn', content: [{ type: 'text', text: 'olá' }] },
    ]);
    const out = await runAgent({
      anthropic,
      systemPrompt: 'você é apex',
      messages: [{ role: 'user', content: 'oi' }],
      ctx: baseCtx,
      dispatch: async () => ({ ok: true, data: 'ok' }),
    });
    expect(out.ok).toBe(true);
    if (out.ok) expect(out.text).toBe('olá');
  });

  it('faz tool call e termina', async () => {
    const anthropic = fakeAnthropic([
      { stop_reason: 'tool_use', content: [
        { type: 'tool_use', id: 'tu_1', name: 'get_patient_summary', input: { patient_id: 'pat-1' } },
      ]},
      { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Maria, 32 anos' }] },
    ]);
    const dispatch = vi.fn(async () => ({ ok: true as const, data: { name: 'Maria' } }));
    const out = await runAgent({
      anthropic,
      systemPrompt: 'p',
      messages: [{ role: 'user', content: 'me resume' }],
      ctx: baseCtx,
      dispatch,
    });
    expect(dispatch).toHaveBeenCalledOnce();
    expect(out.ok).toBe(true);
    if (out.ok) expect(out.text).toBe('Maria, 32 anos');
  });

  it('força end_turn após 5 iterações de tool', async () => {
    const toolUseBlock = {
      type: 'tool_use', id: 'tu_x', name: 'get_patient_summary', input: { patient_id: 'pat-1' },
    };
    const anthropic = fakeAnthropic(Array(10).fill({
      stop_reason: 'tool_use',
      content: [toolUseBlock],
    }));
    const out = await runAgent({
      anthropic,
      systemPrompt: 'p',
      messages: [{ role: 'user', content: 'hi' }],
      ctx: baseCtx,
      dispatch: async () => ({ ok: true, data: 'ok' }),
    });
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.text.toLowerCase()).toMatch(/reformul|esgot|não conseg/);
    }
  });

  it('passa erro de dispatch como tool_result', async () => {
    const anthropic = fakeAnthropic([
      { stop_reason: 'tool_use', content: [
        { type: 'tool_use', id: 'tu_1', name: 'get_active_plan', input: { patient_id: 'pat-1' } },
      ]},
      { stop_reason: 'end_turn', content: [{ type: 'text', text: 'sem plano' }] },
    ]);
    const dispatch = vi.fn(async () => ({ ok: false as const, error: 'paciente sem plano' }));
    const out = await runAgent({
      anthropic,
      systemPrompt: 'p',
      messages: [{ role: 'user', content: 'plano?' }],
      ctx: baseCtx,
      dispatch,
    });
    expect(out.ok).toBe(true);
    if (out.ok) expect(out.text).toBe('sem plano');
    // Inspeciona que tool_result foi enviado com formato de erro
    const createMock = (anthropic as unknown as { messages: { create: ReturnType<typeof vi.fn> } })
      .messages.create;
    const callArgs = createMock.mock.calls[1][0] as {
      messages: Array<{ role: string; content: unknown }>;
    };
    const lastUser = callArgs.messages[callArgs.messages.length - 1];
    expect(lastUser.role).toBe('user');
    expect(JSON.stringify(lastUser.content)).toContain('paciente sem plano');
  });
});
