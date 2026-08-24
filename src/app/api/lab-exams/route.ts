import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { requireRoleApi } from '@/lib/auth/require';

const BodySchema = z.object({
  patient_id: z.string().uuid(),
  exam_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  lab_name: z.string().max(255).optional().nullable(),
  file_url: z.string().url().optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
  status: z.string().optional().default('completed'),
  results: z.unknown().optional(),
});

// POST /api/lab-exams — insere exame laboratorial e dispara achievements do paciente
export async function POST(request: NextRequest) {
  const auth = await requireRoleApi(['doctor', 'admin']);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? 'Não autorizado' : 'Acesso negado' },
      { status: auth.status },
    );
  }

  let parsed;
  try {
    parsed = BodySchema.safeParse(await request.json());
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid body', details: parsed.error.issues }, { status: 400 });
  }

  const { patient_id, exam_date, lab_name, file_url, notes, status, results } = parsed.data;

  const supabase = await createClient();

  // Resolve doctor_id from current user
  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', auth.ctx.userId)
    .maybeSingle();

  const { data: doctor } = profile
    ? await supabase
        .from('doctors')
        .select('id')
        .eq('profile_id', profile.id)
        .maybeSingle()
    : { data: null };

  const { data: inserted, error } = await supabase
    .from('lab_exams')
    .insert({
      patient_id,
      doctor_id: doctor?.id ?? null,
      exam_date,
      lab_name: lab_name ?? null,
      file_url: file_url ?? null,
      notes: notes ?? null,
      status: status ?? 'completed',
      results: (results as never) ?? [],
    })
    .select('*')
    .single();

  if (error) {
    console.error('[lab-exams] insert failed', error);
    return NextResponse.json({ error: 'Falha ao inserir exame' }, { status: 500 });
  }

  // Trigger achievement check AFTER persist
  try {
    const { checkAchievements } = await import('@/lib/achievements/check');
    await checkAchievements(supabase, patient_id, ['health_data', 'body']);
  } catch (err) {
    console.error('[achievements] health_data trigger falhou', err);
  }

  return NextResponse.json({ ok: true, id: inserted.id, exam: inserted }, { status: 201 });
}
