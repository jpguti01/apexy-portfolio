import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { resolveCurrentDoctorId } from '@/lib/academy/ownership';
import { listPendingApprovals } from '@/lib/agents/approvals';
import { APPOINTMENT_REMINDER_NOTIFICATION_TYPES } from '@/lib/doctor/appointment-reminder-notifications';
import { PATIENT_MEDIA_NOTIFICATION_TYPES } from '@/lib/doctor/media-notifications';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { data: profile } = await sb.from('profiles').select('id, role').eq('user_id', user.id).single();
  const profileRow = profile as { id?: string; role?: string } | null;
  const role = profileRow?.role;
  if (role !== 'doctor' && role !== 'admin') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }
  const doctorId = await resolveCurrentDoctorId(sb, user.id);
  if (!doctorId || !profileRow?.id) {
    return NextResponse.json({
      approvals: [],
      patientMediaUnreadCount: 0,
      appointmentReminderUnreadCount: 0,
    });
  }

  const [approvals, mediaUnread, appointmentUnread] = await Promise.all([
    listPendingApprovals(sb as never, doctorId),
    sb
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('recipient_id', profileRow.id)
      .in('type', [...PATIENT_MEDIA_NOTIFICATION_TYPES])
      .is('read_at', null),
    sb
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('recipient_id', profileRow.id)
      .in('type', [...APPOINTMENT_REMINDER_NOTIFICATION_TYPES])
      .is('read_at', null),
  ]);
  return NextResponse.json({
    approvals,
    profileId: profileRow.id,
    patientMediaUnreadCount: mediaUnread.count ?? 0,
    appointmentReminderUnreadCount: appointmentUnread.count ?? 0,
  });
}
