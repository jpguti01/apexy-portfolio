// src/lib/tokens/e2e.test.ts
//
// Smoke / runbook do fluxo end-to-end de Tokens IA. Está SKIPPED de propósito:
// é o roteiro que um humano roda manualmente antes do GA, contra o projeto
// Supabase real (com a migração 20260425_005 aplicada e a flag
// `tokens_engagement_enabled` ligada).
//
// Para promovê-lo a um teste de integração real, basta:
//   1. Trocar `describe.skip` por `describe`.
//   2. Prover service-role key + uma instância isolada (ou usar Supabase
//      branch + RLS bypass).
//   3. Substituir os comentários do passo-a-passo por chamadas concretas
//      aos helpers `*WithClient` (earn/spend/share/milestone) usando
//      a service role.
//
// Hoje vale como documentação executável do happy-path.

import { describe, it, expect } from 'vitest';

describe.skip('tokens engagement E2E (manual runbook)', () => {
  it('full flow: signup → welcome bonus → checkin → publish → save → milestone', async () => {
    // 1. Cria patient A e patient B via service role.
    //    - Insert profiles + patients via supabase admin client.
    //    - Liga `tokens_engagement_enabled` no feature_flags pra ambos.

    // 2. A completa onboarding (UPDATE patients SET onboarding_completed_at = now()).
    //    - Roda earnTokens(A.id, 'welcome_bonus', { ... }).
    //    - Verifica: A.tokens_balance >= 10.

    // 3. A submete checkin via supabase upsert no daily_checkins (com peso).
    //    - Chama awardCheckinTokenIfEligible({ patientId: A, date, hasWeight: true }).
    //    - Verifica: tokens_balance += 1, transaction reason='checkin', delta=1.

    // 4. A publica receita com >=3 ingredientes + cover via publishRecipeWithClient.
    //    - Verifica: tokens_balance += 5, transaction reason='publish_recipe'.
    //    - tokenEarn vem na resposta.

    // 5. B (e mais 9 contas distintas com idade > 14d e sem reciprocidade)
    //    salvam a receita do A.
    //    - 10 saves limpos disparam o milestone publication_saves_10x.
    //    - Verifica: A recebe +10 tokens, transação com source_id = content_id.

    // 6. A cria share_link via createShareLinkWithClient (surface='publication').
    //    - URL = /s/<id>; abre via IP diferente do owner.
    //    - registerClickWithClient credita +3 tokens (share_publication_clicked).

    // 7. A acumula até 199 tokens nos últimos 30d. Tenta novo earn de +5.
    //    - earnTokensWithClient retorna {ok:false, reason:'monthly_cap'}.
    //    - audit row com delta=0, reason='monthly_cap_blocked' presente.

    // 8. Após 4 semanas com >=2 publicações/semana + claim manual em
    //    evaluateMilestonesForPatient, four_weeks_publishing libera +7 dias Pro.
    //    - Verifica: subscription_expires_at avançou.
    //    - milestone_unlocked emitido em analytics_events.

    expect(true).toBe(true);
  });
});
