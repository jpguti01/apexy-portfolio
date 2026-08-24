import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const PrefsSchema = z.object({
  inapp_enabled: z.boolean().optional(),
  email_enabled: z.boolean().optional(),
  whatsapp_enabled: z.boolean().optional(),
  quiet_hours_start: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).optional(),
  quiet_hours_end: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).optional(),
  timezone: z.string().optional(),
});

async function resolvePatient(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from('profiles').select('id').eq('user_id', user.id).maybeSingle();
  if (!profile) return null;
  const { data: patient } = await supabase
    .from('patients').select('id').eq('profile_id', profile.id).maybeSingle();
  return patient;
}

export async function GET() {
  const supabase = await createClient();
  const patient = await resolvePatient(supabase);
  if (!patient) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { data } = await supabase
    .from('apex_delivery_preferences')
    .select('*')
    .eq('patient_id', patient.id)
    .maybeSingle();
  return NextResponse.json({ preferences: data });
}

export async function PUT(req: Request) {
  const supabase = await createClient();
  const patient = await resolvePatient(supabase);
  if (!patient) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  let body: z.infer<typeof PrefsSchema>;
  try {
    body = PrefsSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: 'invalid_payload' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('apex_delivery_preferences')
    .upsert({
      patient_id: patient.id,
      ...body,
      updated_at: new Date().toISOString(),
    })
    .select()
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ preferences: data });
}
