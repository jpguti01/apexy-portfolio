'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BellRing, MonitorSmartphone } from 'lucide-react';
import { useAutoSave } from '../../_components/hooks/use-auto-save';
import { useExplicitSave } from '../../_components/hooks/use-explicit-save';
import { usePushSubscription } from '@/components/patient/push/use-push-subscription';

type Initial = {
  notify_new_appointment: boolean; notify_payment_confirmed: boolean; notify_cancellation: boolean;
  notify_channel_email: boolean; notify_channel_whatsapp: boolean; notify_channel_app: boolean;
  quiet_hours_start: string | null; quiet_hours_end: string | null;
  push_opt_in: boolean; push_appointment_reminder_enabled: boolean;
};

export function NotificacoesForm({ initial }: { initial: Initial }) {
  const router = useRouter();
  const push = usePushSubscription();
  const [events, setEvents] = useState({
    new_appointment: initial.notify_new_appointment,
    payment_confirmed: initial.notify_payment_confirmed,
    cancellation: initial.notify_cancellation,
  });
  const [channels, setChannels] = useState({
    email: initial.notify_channel_email,
    whatsapp: initial.notify_channel_whatsapp,
    app: initial.notify_channel_app,
  });
  const [quietStart, setQuietStart] = useState(initial.quiet_hours_start);
  const [quietEnd, setQuietEnd] = useState(initial.quiet_hours_end);
  const [pushOptIn, setPushOptIn] = useState(initial.push_opt_in);
  const [appointmentReminder, setAppointmentReminder] = useState(initial.push_appointment_reminder_enabled);
  const [pushFeedback, setPushFeedback] = useState<string | null>(null);

  useAutoSave({
    value: events,
    initial: {
      new_appointment: initial.notify_new_appointment,
      payment_confirmed: initial.notify_payment_confirmed,
      cancellation: initial.notify_cancellation,
    },
    onSave: async (v) => {
      const res = await fetch('/api/doctor-settings', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notify_new_appointment: v.new_appointment,
          notify_payment_confirmed: v.payment_confirmed,
          notify_cancellation: v.cancellation,
        }),
      });
      if (!res.ok) throw new Error(((await res.json()) as { error?: string }).error ?? 'Erro');
    },
  });

  useAutoSave({
    value: channels,
    initial: {
      email: initial.notify_channel_email,
      whatsapp: initial.notify_channel_whatsapp,
      app: initial.notify_channel_app,
    },
    onSave: async (v) => {
      const res = await fetch('/api/doctor-settings', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notify_channel_email: v.email,
          notify_channel_whatsapp: v.whatsapp,
          notify_channel_app: v.app,
        }),
      });
      if (!res.ok) throw new Error(((await res.json()) as { error?: string }).error ?? 'Erro');
    },
  });

  const explicit = useExplicitSave({
    values: { start: quietStart, end: quietEnd },
    initial: { start: initial.quiet_hours_start, end: initial.quiet_hours_end },
    onSave: async (v) => {
      const res = await fetch('/api/doctor-settings', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quiet_hours_start: v.start, quiet_hours_end: v.end }),
      });
      if (!res.ok) throw new Error(((await res.json()) as { error?: string }).error ?? 'Erro');
    },
  });

  async function setAppointmentReminderEnabled(value: boolean) {
    const previous = appointmentReminder;
    setAppointmentReminder(value);
    setPushFeedback(null);
    const res = await fetch('/api/push/preferences', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ push_appointment_reminder_enabled: value }),
    });
    if (!res.ok) {
      setAppointmentReminder(previous);
      setPushFeedback('Nao consegui salvar o lembrete de consulta agora.');
    }
  }

  async function toggleDesktopPush() {
    setPushFeedback(null);
    if (!pushOptIn) {
      const res = await push.subscribe();
      if (res.ok) {
        setPushOptIn(true);
        setPushFeedback('Notificacoes ativadas neste computador.');
        router.refresh();
      } else {
        setPushFeedback('Nao foi possivel ativar. Confira a permissao de notificacao do navegador.');
      }
      return;
    }

    const res = await fetch('/api/push/unsubscribe', { method: 'POST', body: JSON.stringify({}) });
    if (res.ok) {
      setPushOptIn(false);
      setPushFeedback('Notificacoes deste computador desativadas.');
      router.refresh();
    } else {
      setPushFeedback('Nao consegui desativar as notificacoes agora.');
    }
  }

  return (
    <div className="space-y-6">
      <section className="bg-surface border border-[var(--color-border)] rounded-card p-6 space-y-1">
        <p className="label-eyebrow mb-3">Tipos de evento</p>
        <ToggleRow label="Novo agendamento" description="Quando um paciente marca consulta"
          checked={events.new_appointment} onChange={(v) => setEvents({ ...events, new_appointment: v })} />
        <ToggleRow label="Consulta proxima" description="Aviso operacional 15 min antes no sino, computador e PWA"
          checked={appointmentReminder} onChange={(v) => void setAppointmentReminderEnabled(v)} />
        <ToggleRow label="Pagamento confirmado" description="Quando o gateway confirma"
          checked={events.payment_confirmed} onChange={(v) => setEvents({ ...events, payment_confirmed: v })} />
        <ToggleRow label="Cancelamento" description="Quando paciente cancela"
          checked={events.cancellation} onChange={(v) => setEvents({ ...events, cancellation: v })} />
      </section>

      <section className="bg-surface border border-[var(--color-border)] rounded-card p-6 space-y-1">
        <p className="label-eyebrow mb-3">Canais</p>
        <ToggleRow label="E-mail" checked={channels.email} onChange={(v) => setChannels({ ...channels, email: v })} />
        <ToggleRow label="WhatsApp" checked={channels.whatsapp} onChange={(v) => setChannels({ ...channels, whatsapp: v })} />
        <ToggleRow label="App (no browser)" checked={channels.app} onChange={(v) => setChannels({ ...channels, app: v })} />
      </section>

      <section className="bg-surface border border-[var(--color-border)] rounded-card p-6 space-y-4">
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="label-eyebrow flex items-center gap-2">
              <BellRing className="size-3.5 text-brand-primary" />
              Push no computador
            </p>
            <p className="text-[11px] text-text-faint mt-1">
              Ative neste navegador para receber o alerta mesmo com a Apexy em segundo plano.
            </p>
          </div>
          <MonitorSmartphone className="size-5 text-text-muted" />
        </header>
        {push.permission === 'unsupported' && (
          <p className="rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2 text-[11px] text-text-muted">
            Este navegador nao suporta push. No app/PWA, a mesma preferencia sera reaproveitada.
          </p>
        )}
        {push.permission === 'denied' && (
          <p className="rounded-input border border-brand-orange/40 bg-brand-orange/10 px-3 py-2 text-[11px] text-brand-orange">
            A permissao esta bloqueada no navegador. Reative nas configuracoes do site para receber no computador.
          </p>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-text-primary">
              {pushOptIn ? 'Ativo neste dispositivo' : 'Computador ainda sem push'}
            </p>
            <p className="text-[11px] text-text-muted">
              O sino interno continua funcionando dentro da plataforma.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void toggleDesktopPush()}
            disabled={push.permission === 'unsupported' || push.permission === 'denied' || push.state === 'subscribing'}
            className={pushOptIn ? 'btn-secondary px-4 py-2 text-sm' : 'btn-primary w-auto px-4 py-2 text-sm'}
          >
            {push.state === 'subscribing' ? 'Ativando...' : pushOptIn ? 'Desativar neste computador' : 'Ativar neste computador'}
          </button>
        </div>
        {pushFeedback && <p className="text-[11px] text-text-muted">{pushFeedback}</p>}
      </section>

      <section className="bg-surface border border-[var(--color-border)] rounded-card p-6 space-y-4">
        <header>
          <p className="label-eyebrow">Não perturbe</p>
          <p className="text-[11px] text-text-faint mt-0.5">Não envia notificações neste intervalo</p>
        </header>
        <div className="grid grid-cols-2 gap-3 max-w-sm">
          <label className="block">
            <span className="text-[11px] text-text-muted block mb-1">De</span>
            <input
              type="time" value={quietStart ?? ''}
              onChange={(e) => setQuietStart(e.target.value || null)}
              className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none"
            />
          </label>
          <label className="block">
            <span className="text-[11px] text-text-muted block mb-1">Até</span>
            <input
              type="time" value={quietEnd ?? ''}
              onChange={(e) => setQuietEnd(e.target.value || null)}
              className="w-full bg-[var(--material-control)] border border-[var(--color-border)] rounded-input px-3 py-2 text-sm text-text-primary outline-none"
            />
          </label>
        </div>
        {explicit.dirty && (
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-hairline)]">
            <button
              onClick={() => {
                const s = explicit.discard();
                setQuietStart(s.start); setQuietEnd(s.end);
              }}
              className="btn-secondary px-4 py-2 text-sm"
            >
              Descartar
            </button>
            <button onClick={() => void explicit.save()} className="btn-primary w-auto px-5 py-2 text-sm">
              Salvar
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

function ToggleRow({
  label, description, checked, onChange,
}: { label: string; description?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 py-2.5 cursor-pointer">
      <div className="flex-1 min-w-0">
        <p className="text-sm text-text-primary">{label}</p>
        {description && <p className="text-[11px] text-text-muted mt-0.5">{description}</p>}
      </div>
      <button
        type="button" onClick={() => onChange(!checked)}
        className={`relative w-9 h-5 rounded-full shrink-0 transition-colors ${
          checked ? 'bg-brand-primary' : 'bg-[var(--material-active)]'
        }`}
      >
        <span className={`absolute top-0.5 size-4 bg-white rounded-full transition-all ${
          checked ? 'left-[18px]' : 'left-0.5'
        }`} />
      </button>
    </label>
  );
}
