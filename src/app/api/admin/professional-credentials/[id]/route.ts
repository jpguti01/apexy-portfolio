import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requirePortal } from '@/lib/auth/require';
import { createAdminClient } from '@/lib/supabase/server';
import { untyped } from '@/lib/supabase/untyped';

const BodySchema = z.object({
  decision: z.enum(['verified', 'rejected']),
  notes: z.string().trim().min(3).max(1000),
  expires_at: z.string().datetime().nullable().optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { profile } = await requirePortal('admin');
  const { id } = await params;
  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_payload', issues: parsed.error.issues }, { status: 400 });
  }

  const admin = createAdminClient();
  const db = untyped(admin);
  const { data: credential, error: fetchError } = await db
    .from('professional_credentials')
    .select('id,doctor_id,verification_status')
    .eq('id', id)
    .maybeSingle();
  if (fetchError || !credential) return NextResponse.json({ error: 'not_found' }, { status: 404 });

  const now = new Date().toISOString();
  const { error: updateError } = await db
    .from('professional_credentials')
    .update({
      verification_status: parsed.data.decision,
      verification_notes: parsed.data.notes,
      verified_at: parsed.data.decision === 'verified' ? now : null,
      verified_by_profile_id: profile.id,
      expires_at: parsed.data.expires_at ?? null,
    })
    .eq('id', id);
  if (updateError) return NextResponse.json({ error: 'update_failed' }, { status: 500 });

  await Promise.all([
    db.from('professional_credential_events').insert({
      credential_id: id,
      doctor_id: credential.doctor_id,
      from_status: credential.verification_status,
      to_status: parsed.data.decision,
      notes: parsed.data.notes,
      actor_profile_id: profile.id,
    }),
    db.from('doctors').update({
      is_listed_in_marketplace: parsed.data.decision === 'verified',
    }).eq('id', credential.doctor_id),
  ]);

  return NextResponse.json({ ok: true, verification_status: parsed.data.decision });
}
