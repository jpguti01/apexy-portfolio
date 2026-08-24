import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getSpecialistContext } from '@/lib/specialist/data';
import { SlotPicker, type SlotDay } from './_slot-picker';

const WEEKDAY_LABELS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'] as const;
const MONTH_LABELS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'] as const;

function formatPretty(dateStr: string): string {
  // dateStr é YYYY-MM-DD. Construir com hora 12 evita issue de timezone.
  const d = new Date(`${dateStr}T12:00:00`);
  return `${d.getDate()} de ${MONTH_LABELS[d.getMonth()]}`;
}

function formatWeekday(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00`);
  return WEEKDAY_LABELS[d.getDay()];
}

export default async function AgendaPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single();
  if (!profile) redirect('/login');

  const { data: patient } = await supabase
    .from('patients')
    .select('id, subscription_tier, assigned_doctor_id')
    .eq('profile_id', profile.id)
    .maybeSingle();
  if (!patient) redirect('/onboarding');

  // Free → leva pro marketplace público (descoberta).
  if (patient.subscription_tier !== 'master') {
    redirect('/nutricionistas');
  }

  // Master sem especialista → wizard de seleção
  if (!patient.assigned_doctor_id) {
    redirect('/conta/escolher-especialista');
  }

  const specialistCtx = await getSpecialistContext(supabase, patient.id);
  if (!specialistCtx) {
    redirect('/conta/escolher-especialista');
  }

  // Busca slots disponíveis dos próximos 14 dias do doctor atribuído
  const today = new Date().toISOString().slice(0, 10);
  const in14Days = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);

  const { data: slotsRaw } = await supabase
    .from('available_slots')
    .select('id, date, time, duration_min')
    .eq('doctor_id', patient.assigned_doctor_id)
    .eq('is_available', true)
    .gte('date', today)
    .lte('date', in14Days)
    .order('date', { ascending: true })
    .order('time', { ascending: true });

  // Agrupa por data
  const dayMap = new Map<string, SlotDay>();
  for (const s of slotsRaw ?? []) {
    if (!dayMap.has(s.date)) {
      dayMap.set(s.date, {
        date: s.date,
        weekday: formatWeekday(s.date),
        prettyDate: formatPretty(s.date),
        slots: [],
      });
    }
    dayMap.get(s.date)!.slots.push({
      id: s.id,
      time: s.time,
      duration_min: s.duration_min ?? 50,
    });
  }
  const days = Array.from(dayMap.values());

  return (
    <div data-design="2.0" className="max-w-3xl mx-auto px-4 md:px-6 pt-8 md:pt-10 pb-32 space-y-6">
      <div>
        <Link
          href="/especialistas#consultas"
          className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-text-primary mb-3 transition-colors"
        >
          <ArrowLeft size={12} /> Voltar
        </Link>
        <p className="text-[10px] uppercase tracking-widest text-purple-300/80 font-syne font-bold mb-1">
          Sua consulta inclusa
        </p>
        <h1 className="font-syne text-3xl md:text-4xl font-extrabold text-text-primary leading-tight">
          Agendar com {specialistCtx.doctor.name.split(' ')[0]}
        </h1>
        <p className="text-sm text-text-muted mt-2">
          {specialistCtx.consultationsAvailable}/1 disponível este mês · escolha um horário nos próximos 14 dias.
        </p>
      </div>

      <SlotPicker
        doctorName={specialistCtx.doctor.name}
        consultationsAvailable={specialistCtx.consultationsAvailable}
        days={days}
      />
    </div>
  );
}
