'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/components/ui/toast';
import { startRouteProgressForHref, useRouteProgressLink } from '@/components/nav/route-progress-bar';
import { APPOINTMENT_REMINDER_NOTIFICATION_TYPE } from '@/lib/doctor/appointment-reminder-notifications';

interface Props {
  doctorId: string;
}

interface ApprovalRow {
  id: string;
  doctor_id: string;
  status: string;
  template_kind: string;
  kind: string;
  patient_id: string | null;
}

interface NotificationRow {
  id: string;
  type: string;
  actor_id: string;
}

const TEMPLATE_LABELS: Record<string, string> = {
  cobranca_educada: 'Cobranca Educada',
  reengajamento: 'Reengajamento',
  rascunho_plano: 'Rascunho de Plano',
  analise_adesao: 'Analise de Adesao',
};

const MEDIA_NOTIFICATION_TYPES = new Set([
  'progress_photo_uploaded',
  'food_photo_uploaded',
  'workout_media_uploaded',
]);

const APPOINTMENT_NOTIFICATION_TYPES = new Set<string>([APPOINTMENT_REMINDER_NOTIFICATION_TYPE]);

export function ApprovalsBell({ doctorId }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [agentPendingCount, setAgentPendingCount] = useState(0);
  const [mediaUnreadCount, setMediaUnreadCount] = useState(0);
  const [appointmentReminderUnreadCount, setAppointmentReminderUnreadCount] = useState(0);
  const [doctorProfileId, setDoctorProfileId] = useState<string | null>(null);
  const [pulse, setPulse] = useState(false);
  const reviewCount = agentPendingCount + mediaUnreadCount;
  const pendingCount = reviewCount + appointmentReminderUnreadCount;
  const bellHref = reviewCount === 0 && appointmentReminderUnreadCount > 0 ? '/agenda' : '/aprovacoes';
  const handleBellClick = useRouteProgressLink<HTMLAnchorElement>(bellHref, () => {
    if (bellHref === '/agenda') setAppointmentReminderUnreadCount(0);
  });

  useEffect(() => {
    let cancelled = false;
    fetch('/api/agents/approvals')
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (Array.isArray(data.approvals)) {
          setAgentPendingCount(data.approvals.length);
        }
        setMediaUnreadCount(Number(data.patientMediaUnreadCount ?? 0));
        setAppointmentReminderUnreadCount(Number(data.appointmentReminderUnreadCount ?? 0));
        setDoctorProfileId(typeof data.profileId === 'string' ? data.profileId : null);
      })
      .catch(() => { /* silencioso */ });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!doctorId) return;
    const supabase = createClient();

    const channel = supabase
      .channel(`doctor-approvals:${doctorId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'agent_approvals',
          filter: `doctor_id=eq.${doctorId}`,
        },
        (payload) => {
          const row = payload.new as ApprovalRow;
          if (row.status !== 'pending') return;

          setAgentPendingCount((c) => c + 1);
          setPulse(true);
          setTimeout(() => setPulse(false), 1200);
          const label = TEMPLATE_LABELS[row.template_kind] ?? row.template_kind;
          toast.success(`Novo rascunho - ${label}`, {
            description: 'Apex preparou algo para voce revisar.',
            action: {
              label: 'Revisar',
              onClick: () => {
                startRouteProgressForHref('/aprovacoes');
                router.push('/aprovacoes');
              },
            },
          });
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'agent_approvals',
          filter: `doctor_id=eq.${doctorId}`,
        },
        (payload) => {
          const newRow = payload.new as ApprovalRow;
          const oldRow = payload.old as Partial<ApprovalRow>;
          if (oldRow.status === 'pending' && newRow.status !== 'pending') {
            setAgentPendingCount((c) => Math.max(0, c - 1));
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [doctorId, router, toast]);

  useEffect(() => {
    if (!doctorId) return;
    let inFlight = false;

    async function checkUpcomingAppointments() {
      if (inFlight || document.hidden) return;
      inFlight = true;
      try {
        const response = await fetch('/api/doctor/appointment-reminders', { cache: 'no-store' });
        if (!response.ok) return;
        const payload = await response.json().catch(() => null) as { inAppCreated?: number } | null;
        if (Number(payload?.inAppCreated ?? 0) > 0) router.refresh();
      } finally {
        inFlight = false;
      }
    }

    const initialTimer = window.setTimeout(() => void checkUpcomingAppointments(), 3000);
    const interval = window.setInterval(() => void checkUpcomingAppointments(), 60_000);
    const onVisibilityChange = () => {
      if (!document.hidden) void checkUpcomingAppointments();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [doctorId, router]);

  useEffect(() => {
    if (!doctorProfileId) return;
    const supabase = createClient();

    const channel = supabase
      .channel(`doctor-notifications:${doctorProfileId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${doctorProfileId}`,
        },
        async (payload) => {
          const row = payload.new as NotificationRow;
          if (!MEDIA_NOTIFICATION_TYPES.has(row.type) && !APPOINTMENT_NOTIFICATION_TYPES.has(row.type)) return;

          setPulse(true);
          setTimeout(() => setPulse(false), 1200);

          const { data: actor } = await supabase
            .from('profiles')
            .select('name')
            .eq('id', row.actor_id)
            .maybeSingle();

          if (MEDIA_NOTIFICATION_TYPES.has(row.type)) {
            setMediaUnreadCount((c) => c + 1);
            toast.success('Nova midia de paciente', {
              description: actor?.name ? `${actor.name} enviou algo para revisao.` : 'Um paciente enviou midia para revisao.',
              action: {
                label: 'Abrir',
                onClick: () => {
                  startRouteProgressForHref('/aprovacoes');
                  router.push('/aprovacoes');
                },
              },
            });
            router.refresh();
            return;
          }

          setAppointmentReminderUnreadCount((c) => c + 1);
          toast.success('Consulta em breve', {
            description: actor?.name ? `${actor.name} tem uma consulta proxima.` : 'Voce tem uma consulta proxima na agenda.',
            action: {
              label: 'Agenda',
              onClick: () => {
                setAppointmentReminderUnreadCount((c) => Math.max(0, c - 1));
                startRouteProgressForHref('/agenda');
                router.push('/agenda');
              },
            },
          });
          router.refresh();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [doctorProfileId, router, toast]);

  useEffect(() => {
    function onMediaRead() {
      setMediaUnreadCount((count) => Math.max(0, count - 1));
    }
    window.addEventListener('apexy:doctor-media-read', onMediaRead);
    return () => window.removeEventListener('apexy:doctor-media-read', onMediaRead);
  }, []);

  return (
    <Link
      href={bellHref}
      onClick={handleBellClick}
      className={`apple-quiet-button relative flex h-9 w-9 items-center justify-center text-text-muted hover:text-text-primary transition-colors ${pulse ? 'animate-pulse' : ''}`}
      aria-label={`Notificacoes${pendingCount > 0 ? ` (${pendingCount} pendentes)` : ''}`}
      title={pendingCount > 0 ? `${pendingCount} notificacoes pendentes` : 'Sem notificacoes pendentes'}
    >
      <Bell size={15} />
      {pendingCount > 0 && (
        <span
          className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-primary px-1 text-[9px] font-bold text-black"
          aria-hidden
        >
          {pendingCount > 99 ? '99+' : pendingCount}
        </span>
      )}
    </Link>
  );
}
