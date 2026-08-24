import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/server';
import { requireRoleApi } from '@/lib/auth/require';

export const dynamic = 'force-dynamic';

const ACTIONS = [
  'all',
  'consultation_paid',
  'marketplace_lead',
  'review_5_star',
  'referral_converted',
  'content_post',
] as const;

const REWARDS = [
  'apex_credits_50',
  'marketplace_boost_7d',
  'upgrade_master_30d',
  'invoice_discount_50',
  'badge_top_nutri',
  'free_month',
] as const;

const bodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(400).nullable().optional(),
  banner_text: z.string().trim().max(120).nullable().optional(),
  banner_rgb: z.string().regex(/^\d+\s+\d+\s+\d+$/).default('212 175 95'),
  starts_at: z.string().datetime(),
  ends_at: z.string().datetime(),
  multiplier_action: z.enum(ACTIONS).nullable().optional(),
  multiplier_value: z.number().min(1.5).max(5).nullable().optional(),
  discount_reward: z.enum(REWARDS).nullable().optional(),
  discount_pct: z.number().int().min(5).max(75).nullable().optional(),
  active: z.boolean().default(true),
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
  if (new Date(data.ends_at) <= new Date(data.starts_at)) {
    return NextResponse.json({ error: 'ends_at_must_be_after_starts_at' }, { status: 400 });
  }

  // Sanity: pelo menos 1 efeito
  const hasMultiplier = data.multiplier_action && data.multiplier_value;
  const hasDiscount = data.discount_reward && data.discount_pct;
  const hasBanner = data.banner_text;
  if (!hasMultiplier && !hasDiscount && !hasBanner) {
    return NextResponse.json({ error: 'at_least_one_effect_required' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: row, error } = await admin
    .from('doctor_rewards_campaigns')
    .insert({
      name: data.name,
      description: data.description ?? null,
      banner_text: data.banner_text ?? null,
      banner_rgb: data.banner_rgb,
      starts_at: data.starts_at,
      ends_at: data.ends_at,
      multiplier_action: data.multiplier_action ?? null,
      multiplier_value: data.multiplier_value ?? null,
      discount_reward: data.discount_reward ?? null,
      discount_pct: data.discount_pct ?? null,
      active: data.active,
      created_by: auth.ctx.profile.id,
    })
    .select('id')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id: row.id });
}
