import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { dispatchWhatsapp } from './dispatcher';

describe('dispatcher.dispatchWhatsapp', () => {
  const originalEnv = process.env.N8N_WEBHOOK_URL;
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue(new Response('ok'));
  });
  afterEach(() => {
    process.env.N8N_WEBHOOK_URL = originalEnv;
    fetchSpy.mockRestore();
  });

  it('POSTa pro webhook n8n com payload correto', async () => {
    process.env.N8N_WEBHOOK_URL = 'https://n8n.example/apex';
    await dispatchWhatsapp({ patientId: 'p1', phone: '+5511999', title: 'Oi', body: 'teste' });
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://n8n.example/apex',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      })
    );
    const body = JSON.parse(((fetchSpy.mock.calls[0]?.[1] as RequestInit | undefined)?.body as string) ?? '{}');
    expect(body).toMatchObject({
      channel: 'apex_proactive',
      patientId: 'p1',
      phone: '+5511999',
      title: 'Oi',
      body: 'teste',
    });
  });

  it('lanca erro quando N8N_WEBHOOK_URL nao esta setado', async () => {
    delete process.env.N8N_WEBHOOK_URL;
    await expect(
      dispatchWhatsapp({ patientId: 'p1', phone: '+5511999', title: 'Oi', body: 'teste' })
    ).rejects.toThrow(/N8N_WEBHOOK_URL/);
  });
});
