import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { requireRoleApi } from '@/lib/auth/require';
import { sendCampaignLaunch } from '@/lib/email/client';
import { ensureEmailPreferences } from '@/lib/email/preferences';

export const dynamic = 'force-dynamic';

const ACTION_LABEL: Record<string, string> = {
  all: 'todas as ações',
  consultation_paid: 'consultas pagas',
  marketplace_lead: 'pacientes do marketplace',
  review_5_star: 'avaliações 5★',
  referral_converted: 'indicações',
  content_post: 'conteúdo publicado',
};

const REWARD_LABEL: Record<string, string> = {
  apex_credits_50: '+50 mensagens Apex',
  marketplace_boost_7d: 'boost no marketplace 7d',
  upgrade_master_30d: 'Master por 30 dias',
  invoice_discount_50: 'R$ 50 desconto',
  badge_top_nutri: 'badge Top Nutri',
  free_month: '1 mês grátis',
};

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRoleApi(['admin']);
  if (!auth.ok) return NextResponse.json({ error: 'unauthorized' }, { status: auth.status });

  const { id } = await params;
  const admin = createAdminClient();

  // Busca campanha
  const { data: campaign } = await admin
    .from('doctor_rewards_campaigns')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (!campaign) return NextResponse.json({ error: 'campaign_not_found' }, { status: 404 });

  // Busca todos doctors enrolled
  const { data: enrolled } = await admin
    .from('doctor_rewards')
    .select('doctor_id, doctors!inner(profile_id, profiles!inner(name, user_id))');

  if (!enrolled || enrolled.length === 0) {
    return NextResponse.json({ ok: true, sent: 0, total: 0 });
  }

  const multiplierText = campaign.multiplier_value
    ? `${campaign.multiplier_value}× pts em ${ACTION_LABEL[(campaign.multiplier_action as string) ?? 'all']}`
    : null;
  const discountText = campaign.discount_pct
    ? `${campaign.discount_pct}% off em ${REWARD_LABEL[(campaign.discount_reward as string) ?? '']}`
    : null;

  let sent = 0;
  let failed = 0;
  let skipped = 0;
  let optedOut = 0;

  // Cap 100 emails por execução pra Resend rate limit
  const targets = enrolled.slice(0, 100);

  for (const row of targets) {
    const doctors = row.doctors as { profile_id: string; profiles: { name: string; user_id: string } | { name: string; user_id: string }[] } | null;
    if (!doctors) {
      skipped++;
      continue;
    }
    const profile = Array.isArray(doctors.profiles) ? doctors.profiles[0] : doctors.profiles;
    if (!profile?.user_id) {
      skipped++;
      continue;
    }

    const { data: authUser } = await admin.auth.admin.getUserById(profile.user_id);
    const email = authUser?.user?.email;
    if (!email) {
      skipped++;
      continue;
    }

    // LGPD: pular doctors que optaram por não receber marketing.
    const prefs = await ensureEmailPreferences(admin, profile.user_id);
    if (prefs && !prefs.marketingOptedIn) {
      optedOut++;
      continue;
    }

    try {
      await sendCampaignLaunch(email, {
        doctorName: profile.name?.split(' ')[0] ?? 'profissional',
        campaignName: campaign.name as string,
        description: (campaign.description as string | null) ?? null,
        bannerText: (campaign.banner_text as string | null) ?? null,
        bannerRgb: (campaign.banner_rgb as string) ?? '212 175 95',
        multiplierText,
        discountText,
        endsAtIso: campaign.ends_at as string,
        unsubscribeToken: prefs?.unsubscribeToken,
      });
      sent++;
    } catch (err) {
      console.warn('[campaigns/notify] send failed', { campaignId: id, err });
      failed++;
    }
  }

  return NextResponse.json({
    ok: true,
    sent,
    failed,
    skipped,
    optedOut,
    total: enrolled.length,
    capped: enrolled.length > 100,
  });
}
