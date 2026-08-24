import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { getDoctorIdFromProfile } from '@/lib/rewards';
import { randomBytes } from 'crypto';

export async function POST() {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();
  const doctorId = await getDoctorIdFromProfile(supabase, profile.id);
  if (!doctorId) return NextResponse.json({ error: 'doctor_required' }, { status: 400 });

  const token = randomBytes(24).toString('hex');
  // Upsert garante que doctor sem doctor_settings row recebe um token.
  const { error } = await supabase
    .from('doctor_settings')
    .upsert(
      { doctor_id: doctorId, ical_feed_token: token },
      { onConflict: 'doctor_id' },
    );

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ token });
}
