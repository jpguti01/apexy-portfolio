import type { AgentRunner } from './types';

/**
 * Rascunho de Plano — gera rascunho de plano alimentar baseado em histórico
 * do paciente. **on_demand**: não roda no cron diário, dispara via UI
 * quando doctor clica "Gerar rascunho pra Patient X".
 *
 * MVP: retorna stub informando que precisa do paciente alvo. Endpoint
 * separado `/api/agents/rascunho-plano` recebe patient_id e dispara
 * geração real via Claude.
 */
export const rascunhoPlanoRunner: AgentRunner = async (_sb, _doctorId) => {
  return {
    markdown: `## Rascunho de Plano (on-demand)

Esse agente é **manual** — dispara pelo botão "Gerar rascunho" na ficha do paciente.

Vai gerar:
- Plano alimentar com 4-5 refeições baseado no perfil + restrições
- Macros estimados (kcal, P/L/C)
- Rascunho pronto pra você revisar e ajustar

⚠ Rascunho **não** é prescrição — você revisa antes de enviar.`,
    stats: { onDemandReady: 1 },
  };
};
