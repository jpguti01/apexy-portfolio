import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const BodySchema = z.object({
  status: z.enum(['completed', 'skipped']).default('completed'),
});

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  let parsedStatus: 'completed' | 'skipped' = 'completed';
  try {
    const json = await request.json();
    const parsed = BodySchema.safeParse(json);
    if (parsed.success) parsedStatus = parsed.data.status;
  } catch {
    // body opcional — segue com default
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .update({ tutorial_completed_at: new Date().toISOString() })
    .eq('user_id', user.id)
    .select('id')
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Trigger achievement check AFTER persist — apenas em completion (não skip)
  if (parsedStatus === 'completed' && profile?.id) {
    const { data: patient } = await supabase
      .from('patients')
      .select('id')
      .eq('profile_id', profile.id)
      .maybeSingle();
    if (patient?.id) {
      try {
        const { checkAchievements } = await import('@/lib/achievements/check');
        await checkAchievements(supabase, patient.id, ['platform', 'journey']);
      } catch (err) {
        console.error('[achievements] platform tour trigger falhou', err);
      }
    }
  }

  return NextResponse.json({ ok: true, status: parsedStatus });
}

export async function DELETE() {
  // Reset: permite usuário refazer o tour
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { error } = await supabase
    .from('profiles')
    .update({ tutorial_completed_at: null })
    .eq('user_id', user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
