import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { upsertDoctorFaq, deactivateDoctorFaq } from '@/lib/marketplace/faqs';

const UpsertBody = z.object({
  id: z.string().uuid().nullable(),
  question: z.string().min(5).max(200),
  answer: z.string().min(10).max(1000),
  display_order: z.number().int().optional(),
});

export async function POST(req: Request) {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle();
  if (!doctor) return NextResponse.json({ error: 'no_doctor_row' }, { status: 412 });

  let body: z.infer<typeof UpsertBody>;
  try {
    body = UpsertBody.parse(await req.json());
  } catch (e) {
    return NextResponse.json({ error: 'invalid_body', details: String(e) }, { status: 400 });
  }

  try {
    const faq = await upsertDoctorFaq(supabase, doctor.id, body.id, body);
    return NextResponse.json({ ok: true, faq });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'failed' }, { status: 500 });
  }
}

const DeleteBody = z.object({ id: z.string().uuid() });

export async function DELETE(req: Request) {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id')
    .eq('profile_id', profile.id)
    .maybeSingle();
  if (!doctor) return NextResponse.json({ error: 'no_doctor_row' }, { status: 412 });

  let body: z.infer<typeof DeleteBody>;
  try {
    body = DeleteBody.parse(await req.json());
  } catch {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }

  try {
    await deactivateDoctorFaq(supabase, doctor.id, body.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'failed' }, { status: 500 });
  }
}
