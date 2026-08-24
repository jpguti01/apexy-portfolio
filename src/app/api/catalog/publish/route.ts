import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { publishRecipe, publishWorkout, type PublishOpts } from '@/lib/catalog/actions';

const Envelope = z.object({
  kind: z.enum(['recipe', 'workout']),
  payload: z.unknown().optional(),
}).passthrough();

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
      { error: 'invalid_envelope', details: String(e) },
      { status: 400 }
    );
  }

  // Aceita tanto `{ kind, payload: {...} }` quanto `{ kind, ...payload }` (flat).
  // O segundo formato é o que os publish pages do /criar enviam hoje.
  const flat: Record<string, unknown> = { ...body };
  delete flat.kind;
  delete flat.payload;
  const rawPayload = body.payload ?? flat;

  // Resolve o profile do creator pra detectar role=doctor (faixa=expert).
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!profile) {
    return NextResponse.json({ error: 'no_creator_profile' }, { status: 412 });
  }

  const opts: PublishOpts = {
    creatorRole: profile.role as 'doctor' | 'patient' | 'admin' | null,
    creatorProfileId: profile.id,
  };

  try {
    const result =
      body.kind === 'recipe'
        ? await publishRecipe(rawPayload, opts)
        : await publishWorkout(rawPayload, opts);

    // Trigger achievement check AFTER persist — publisher pode ser patient ou doctor
    const { data: patient } = await supabase
      .from('patients')
      .select('id')
      .eq('profile_id', profile.id)
      .maybeSingle();
    if (patient?.id) {
      try {
        const { checkAchievements } = await import('@/lib/achievements/check');
        await checkAchievements(supabase, patient.id, ['community']);
      } catch (err) {
        console.error('[achievements] community trigger falhou', err);
      }
    }

    // `tokenEarn` viaja como campo da resposta — o client lê e dispara o toast.
    return NextResponse.json({ ok: true, ...result });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'publish_failed';
    const status = msg.includes('no_creator_profile')
      ? 412
      : msg.includes('unauthorized')
      ? 401
      : msg.startsWith('publish_failed')
      ? 500
      : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
