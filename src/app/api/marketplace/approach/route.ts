import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';

const Body = z.object({
  approach: z.string().max(1500).nullable(),
});

export async function PATCH(req: Request) {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle();
  if (!doctor) return NextResponse.json({ error: 'no_doctor_row' }, { status: 412 });

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }

  const { error } = await supabase
    .from('doctor_settings')
    .update({ approach: body.approach })
    .eq('doctor_id', doctor.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
