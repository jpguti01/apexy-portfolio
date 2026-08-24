import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { toggleInteraction, addToPlan } from '@/lib/catalog/actions';

const Envelope = z.union([
  z.object({
    content_id: z.string().uuid(),
    action: z.enum(['like', 'unlike', 'save', 'unsave', 'share']),
  }),
  z.object({
    content_id: z.string().uuid(),
    action: z.literal('add_to_plan'),
    target: z.enum(['meal_free', 'workout_extra']),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    notes: z.string().max(280).optional(),
  }),
]);

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  let body: z.infer<typeof Envelope>;
  try {
    body = Envelope.parse(await req.json());
  } catch (e) {
    return NextResponse.json(
      { error: 'invalid_body', details: String(e) },
      { status: 400 }
    );
  }

  try {
    if (body.action === 'add_to_plan') {
      const r = await addToPlan({
        content_id: body.content_id,
        kind: body.target,
        date: body.date,
        notes: body.notes,
      });
      if (!r.ok) {
        const status =
          r.error === 'quota_exceeded'
            ? 402
            : r.error === 'content_not_found'
            ? 404
            : 400;
        return NextResponse.json(r, { status });
      }
      return NextResponse.json(r);
    }
    const r = await toggleInteraction(body);

    // Trigger achievement check AFTER persist — apenas em saves novos
    if (body.action === 'save' && r.state === 'on') {
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();
      const { data: patient } = profile
        ? await supabase
            .from('patients')
            .select('id')
            .eq('profile_id', profile.id)
            .maybeSingle()
        : { data: null };
      const patientId = patient?.id;
      if (patientId) {
        try {
          const { checkAchievements } = await import('@/lib/achievements/check');
          await checkAchievements(supabase, patientId, ['discovery']);
        } catch (err) {
          console.error('[achievements] discovery trigger falhou', err);
        }
      }
    }

    return NextResponse.json(r);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'interact_failed';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
