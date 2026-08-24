import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { getDoctorIdFromProfile } from '@/lib/rewards';

function sanitizeId(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const trimmed = v.trim();
  if (!trimmed) return null;
  if (!/^[A-Z0-9_.-]+$/i.test(trimmed)) return null;
  if (trimmed.length > 64) return null;
  return trimmed;
}

export async function PUT(req: NextRequest) {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();
  const doctorId = await getDoctorIdFromProfile(supabase, profile.id);
  if (!doctorId) return NextResponse.json({ error: 'doctor_required' }, { status: 400 });

  let body: { meta?: unknown; ga4?: unknown; tiktok?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_payload' }, { status: 400 });
  }

  const updates = {
    meta_pixel_id: body.meta === null || body.meta === '' ? null : sanitizeId(body.meta),
    ga4_measurement_id: body.ga4 === null || body.ga4 === '' ? null : sanitizeId(body.ga4),
    tiktok_pixel_id: body.tiktok === null || body.tiktok === '' ? null : sanitizeId(body.tiktok),
  };

  // Valida: se enviou um campo não-vazio mas inválido, recusa
  if (body.meta && updates.meta_pixel_id === null) {
    return NextResponse.json({ error: 'Meta Pixel ID inválido' }, { status: 400 });
  }
  if (body.ga4 && updates.ga4_measurement_id === null) {
    return NextResponse.json({ error: 'GA4 Measurement ID inválido' }, { status: 400 });
  }
  if (body.tiktok && updates.tiktok_pixel_id === null) {
    return NextResponse.json({ error: 'TikTok Pixel ID inválido' }, { status: 400 });
  }

  // Upsert pra cobrir doctor sem row em doctor_settings — update vazio
  // retornaria { error: null, count: 0 } e o user veria 'ok' sem nada salvo.
  const { error } = await supabase
    .from('doctor_settings')
    .upsert({ doctor_id: doctorId, ...updates }, { onConflict: 'doctor_id' });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
