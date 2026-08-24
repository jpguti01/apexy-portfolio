import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { requireRoleApi } from '@/lib/auth/require';
import { getDoctorIdFromProfile } from '@/lib/rewards';
import { canDoctorUseAgent, getAgentRequiredTier, type ScheduleConfig } from '@/lib/agents/registry';
import { computeNextRunAt } from '@/lib/agents/scheduler';

export const dynamic = 'force-dynamic';

const bodySchema = z.object({
  template_kind: z.string().min(1).max(64),
  enabled: z.boolean(),
});

export async function POST(req: Request) {
  const auth = await requireRoleApi(['doctor', 'admin']);
  if (!auth.ok) return NextResponse.json({ error: 'unauthorized' }, { status: auth.status });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_payload', issues: parsed.error.issues }, { status: 400 });
  }

  const supabase = await createClient();
  const doctorId = await getDoctorIdFromProfile(supabase, auth.ctx.profile.id);
  if (!doctorId) {
    return NextResponse.json({ error: 'no_doctor_row' }, { status: 404 });
  }

  const { data: template, error: tplErr } = await supabase
    .from('agent_templates')
    .select('kind, is_premium, default_schedule')
    .eq('kind', parsed.data.template_kind)
    .maybeSingle();
  if (tplErr || !template) {
    return NextResponse.json({ error: 'unknown_template' }, { status: 404 });
  }

  if (parsed.data.enabled) {
    const canUse = await canDoctorUseAgent(supabase, doctorId, {
      kind: template.kind,
      isPremium: template.is_premium,
    });

    if (!canUse) {
      return NextResponse.json(
        {
          error: 'subscription_required',
          required_tier: getAgentRequiredTier({ kind: template.kind, isPremium: template.is_premium }),
        },
        { status: 402 },
      );
    }
  }

  const schedule = template.default_schedule as unknown as ScheduleConfig;
  const nextRunDate = parsed.data.enabled ? computeNextRunAt(schedule) : null;
  const nextRunAt = nextRunDate ? nextRunDate.toISOString() : null;

  const { error: upsertErr } = await supabase
    .from('doctor_agents')
    .upsert(
      {
        doctor_id: doctorId,
        template_kind: parsed.data.template_kind,
        enabled: parsed.data.enabled,
        next_run_at: nextRunAt,
      },
      { onConflict: 'doctor_id,template_kind' },
    );

  if (upsertErr) {
    return NextResponse.json({ error: 'db_error', details: upsertErr.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    template_kind: parsed.data.template_kind,
    enabled: parsed.data.enabled,
    next_run_at: nextRunAt,
  });
}
