import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/server';
import { requireRoleApi } from '@/lib/auth/require';

export const dynamic = 'force-dynamic';

const KINDS = [
  'consultations_3',
  'consultations_5',
  'consultations_10',
  'review_5_star',
  'review_5_star_x2',
  'content_publish',
  'referral_registered',
  'marketplace_lead',
] as const;

const AUDIENCES = [
  'all',
  'tier_free',
  'tier_pro',
  'tier_master',
  'top_10_lifetime',
  'active_last_7d',
] as const;

const bodySchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(400).optional().nullable(),
  mission_kind: z.enum(KINDS),
  target_count: z.number().int().min(1).max(50),
  reward_points: z.number().int().min(50).max(10000),
  expires_at: z.string().datetime(),
  campaign_id: z.string().uuid().optional().nullable(),
  /** Quantos doctors atingir (cap). Default = todos enrolled. */
  doctor_limit: z.number().int().min(1).max(500).optional(),
  /** Filtro de cohort. Default = todos. */
  audience: z.enum(AUDIENCES).default('all'),
});

export async function POST(request: Request) {
  const auth = await requireRoleApi(['admin']);
  if (!auth.ok) return NextResponse.json({ error: 'unauthorized' }, { status: auth.status });

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'validation_failed', details: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  const expiresAt = new Date(data.expires_at);
  if (expiresAt <= new Date()) {
    return NextResponse.json({ error: 'expires_at_must_be_future' }, { status: 400 });
  }

  const admin = createAdminClient();

  // Resolve cohort de doctors baseado na audience
  let doctorIds: string[] = [];

  if (data.audience === 'tier_free' || data.audience === 'tier_pro' || data.audience === 'tier_master') {
    const tierMap: Record<string, string> = {
      tier_free: 'free',
      tier_pro: 'pro',
      tier_master: 'master',
    };
    const tier = tierMap[data.audience];
    const { data: docs } = await admin
      .from('doctors')
      .select('id, doctor_rewards!inner(doctor_id)')
      .eq('subscription_tier', tier);
    doctorIds = (docs ?? []).map((d) => d.id as string);
  } else if (data.audience === 'top_10_lifetime') {
    // Top 10% por lifetime_points
    const { data: all } = await admin
      .from('doctor_rewards')
      .select('doctor_id, lifetime_points')
      .order('lifetime_points', { ascending: false });
    const topCount = Math.max(1, Math.ceil((all?.length ?? 0) * 0.1));
    doctorIds = (all ?? []).slice(0, topCount).map((r) => r.doctor_id as string);
  } else if (data.audience === 'active_last_7d') {
    const day7 = new Date(Date.now() - 7 * 86400_000).toISOString();
    const { data: recent } = await admin
      .from('doctor_rewards_earnings')
      .select('doctor_id')
      .gte('created_at', day7);
    doctorIds = Array.from(new Set((recent ?? []).map((r) => r.doctor_id as string)));
  } else {
    // 'all' — todos enrolled
    const { data: enrolled } = await admin.from('doctor_rewards').select('doctor_id');
    doctorIds = (enrolled ?? []).map((d) => d.doctor_id as string);
  }

  if (doctorIds.length === 0) {
    return NextResponse.json({ ok: true, created: 0, total: 0, audience: data.audience });
  }

  const targets = doctorIds.slice(0, data.doctor_limit ?? 500);

  // Reusa week_start do calendário pra satisfy NOT NULL constraint da column.
  // Pra customs, week_start é apenas placeholder; lógica de janela usa expires_at.
  const today = new Date();
  const weekStart = today.toISOString().slice(0, 10);

  const rows = targets.map((doctorId) => ({
    doctor_id: doctorId,
    mission_kind: data.mission_kind,
    target_count: data.target_count,
    current_count: 0,
    reward_points: data.reward_points,
    week_start: weekStart,
    status: 'active',
    is_custom: true,
    custom_title: data.title,
    custom_description: data.description ?? null,
    expires_at: data.expires_at,
    campaign_id: data.campaign_id ?? null,
  }));

  // Insert em batch — sem unique constraint pra customs (drop feito na migration).
  const { error, count } = await admin
    .from('doctor_missions')
    .insert(rows, { count: 'exact' });

  if (error) {
    console.error('[admin/missions] insert failed', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    created: count ?? rows.length,
    total: doctorIds.length,
    audience: data.audience,
    capped: doctorIds.length > targets.length,
  });
}
