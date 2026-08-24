import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/server';
import { requireUserApi } from '@/lib/auth/require';
import { createVideoUploadUrl } from '@/lib/marketplace/videos';

const Body = z.object({
  filename: z.string().min(1).max(255),
});

export async function POST(req: Request) {
  const auth = await requireUserApi();
  if (!auth.ok) {
    return NextResponse.json({ error: 'unauthorized' }, { status: auth.status });
  }
  const { profile } = auth.ctx;
  const supabase = createAdminClient();

  let ownerFolderId = profile.id;
  if (profile.role === 'doctor') {
    const { data: doctor } = await supabase
      .from('doctors')
      .select('id')
      .eq('profile_id', profile.id)
      .maybeSingle();
    if (!doctor) return NextResponse.json({ error: 'no_doctor_row' }, { status: 412 });
    ownerFolderId = doctor.id;
  }

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }

  try {
    const result = await createVideoUploadUrl(supabase, ownerFolderId, body.filename);
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'failed' }, { status: 500 });
  }
}
