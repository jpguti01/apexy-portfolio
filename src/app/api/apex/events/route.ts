import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isFeatureEnabled } from '@/lib/feature-flags';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ events: [] }, { status: 401 });

  const { data: profile } = await supabase
    .from('profiles').select('id').eq('user_id', user.id).maybeSingle();
  if (!profile) return NextResponse.json({ events: [] });

  const enabled = await isFeatureEnabled(supabase, 'apex_proactive', profile.id);

  const { data: patient } = await supabase
    .from('patients').select('id').eq('profile_id', profile.id).maybeSingle();
  if (!patient) return NextResponse.json({ events: [] });

  let query = supabase
    .from('apex_proactive_events')
    .select('*')
    .eq('patient_id', patient.id)
    .in('status', ['pending', 'delivered', 'seen'])
    .is('dismissed_at', null)
    .order('created_at', { ascending: false })
    .limit(50);

  // Plan changes must reach every patient, even if the broader proactive
  // assistant rollout is disabled for that profile.
  if (!enabled) {
    query = query.eq('trigger_type', 'new_plan_generated');
  }

  const { data, error } = await query;

  if (error) return NextResponse.json({ events: [], error: error.message }, { status: 500 });

  const events = data ?? [];
  const checkinTriggerTypes = new Set(['missed_checkin_2d', 'streak_breaking']);
  const hasCheckinNudge = events.some((event) => checkinTriggerTypes.has(event.trigger_type));
  if (!hasCheckinNudge) return NextResponse.json({ events });

  const today = new Date().toLocaleDateString('en-CA', {
    timeZone: 'America/Sao_Paulo',
  });
  const { data: todayCheckin } = await supabase
    .from('daily_checkins')
    .select('id')
    .eq('patient_id', patient.id)
    .eq('date', today)
    .maybeSingle();

  if (!todayCheckin) return NextResponse.json({ events });

  const staleIds = events
    .filter((event) => checkinTriggerTypes.has(event.trigger_type))
    .map((event) => event.id);

  if (staleIds.length > 0) {
    await supabase
      .from('apex_proactive_events')
      .update({
        status: 'dismissed',
        dismissed_at: new Date().toISOString(),
      })
      .in('id', staleIds);
  }

  return NextResponse.json({
    events: events.filter((event) => !checkinTriggerTypes.has(event.trigger_type)),
  });
}
