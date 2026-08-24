// Marketplace Sprint 7 — Weekly recap email pra doctors com plano de agentes.
// Cron domingo 12h UTC (vercel.json). Salta doctors sem atividade nem pending.

import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { getMarketplaceWeeklyRecapEntries, WINDOW_DAYS } from '@/lib/agents/weekly-recap';
import { sendMarketplaceWeeklyRecap } from '@/lib/email/client';

const TEMPLATE_LABELS: Record<string, string> = {
  resumo_manha: 'Resumo da Manhã',
  lembrete_retorno: 'Lembrete de Retorno',
  cobranca_educada: 'Cobrança Educada',
  reengajamento: 'Reengajamento',
  rascunho_plano: 'Rascunho de Plano',
  analise_adesao: 'Análise de Adesão',
};

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const CRON_SECRET = process.env.CRON_SECRET;

export async function GET(request: Request): Promise<NextResponse> {
  const authHeader = request.headers.get('authorization') ?? '';
  if (!CRON_SECRET || authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const supabase = createAdminClient();

  const entries = await getMarketplaceWeeklyRecapEntries(supabase);

  let sent = 0;
  let skipped = 0;
  let failed = 0;
  const errors: string[] = [];

  for (const entry of entries) {
    if (!entry.shouldSend) {
      skipped++;
      continue;
    }

    // Resolve email via auth admin (não temos profile_id → user_id mapeado aqui)
    // Buscamos via doctor → profile → user_id
    const sbAny = supabase as unknown as {
      from: (t: string) => {
        select: (c: string) => {
          eq: (col: string, val: unknown) => {
            maybeSingle: () => Promise<{ data: unknown }>;
          };
        };
      };
    };
    const { data: doctorData } = await sbAny.from('doctors')
      .select('profile_id').eq('id', entry.doctorId).maybeSingle();
    const profileId = (doctorData as { profile_id?: string } | null)?.profile_id;
    if (!profileId) { skipped++; continue; }

    const { data: profileData } = await sbAny.from('profiles')
      .select('user_id').eq('id', profileId).maybeSingle();
    const userId = (profileData as { user_id?: string } | null)?.user_id;
    if (!userId) { skipped++; continue; }

    const { data: authData } = await supabase.auth.admin.getUserById(userId);
    const email = authData?.user?.email;
    if (!email) { skipped++; continue; }

    try {
      const topLabel = entry.stats.topAgent ? TEMPLATE_LABELS[entry.stats.topAgent] ?? entry.stats.topAgent : null;
      await sendMarketplaceWeeklyRecap(email, {
        doctorName: entry.doctorName,
        draftsCreated: entry.stats.draftsCreated,
        draftsApproved: entry.stats.draftsApproved,
        sentCount: entry.stats.sentCount,
        pendingNow: entry.stats.pendingNow,
        approvalRate: entry.stats.approvalRate,
        topAgentLabel: topLabel,
        topAgentCount: entry.stats.topAgentCount,
        sendSuccessRate: entry.stats.sendSuccessRate,
      });
      sent++;
    } catch (err) {
      failed++;
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${entry.doctorId}: ${msg.slice(0, 200)}`);
      console.error('[marketplace-weekly-recap]', entry.doctorId, msg);
    }
  }

  return NextResponse.json({
    ok: true,
    windowDays: WINDOW_DAYS,
    eligible: entries.length,
    sent,
    skipped,
    failed,
    errors: errors.slice(0, 10),
  });
}
