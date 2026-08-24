import { createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { SectionFrame } from '../../_components/section-frame';
import { NotificacoesForm } from './_form';

export default async function Page() {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from('doctors').select('id').eq('profile_id', profile.id).maybeSingle();
  const { data: settings } = doctor
    ? await supabase
        .from('doctor_settings')
        .select(
          'notify_new_appointment, notify_payment_confirmed, notify_cancellation, notify_channel_email, notify_channel_whatsapp, notify_channel_app, quiet_hours_start, quiet_hours_end',
        )
        .eq('doctor_id', doctor.id)
        .maybeSingle()
    : { data: null };
  const { data: pushSettings } = await supabase
    .from('profiles')
    .select('push_opt_in, push_appointment_reminder_enabled')
    .eq('id', profile.id)
    .maybeSingle();

  return (
    <SectionFrame title="Notificações" subtitle="Escolha o que receber e por onde">
      <NotificacoesForm
        initial={{
          notify_new_appointment: settings?.notify_new_appointment ?? true,
          notify_payment_confirmed: settings?.notify_payment_confirmed ?? true,
          notify_cancellation: settings?.notify_cancellation ?? true,
          notify_channel_email: settings?.notify_channel_email ?? true,
          notify_channel_whatsapp: settings?.notify_channel_whatsapp ?? true,
          notify_channel_app: settings?.notify_channel_app ?? true,
          quiet_hours_start: settings?.quiet_hours_start ?? null,
          quiet_hours_end: settings?.quiet_hours_end ?? null,
          push_opt_in: pushSettings?.push_opt_in ?? false,
          push_appointment_reminder_enabled: pushSettings?.push_appointment_reminder_enabled ?? true,
        }}
      />
    </SectionFrame>
  );
}
