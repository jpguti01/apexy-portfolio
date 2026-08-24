import type { AgentRunner } from './types';

/**
 * Agente "Resumo da Manhã" (free tier).
 *
 * Geração determinística (sem LLM no MVP) — limita custo de aquisição:
 * - Conta atendimentos do dia + lista até 5 com horário e nome.
 * - Conta check-ins criados nas últimas 24h.
 *
 * Output: markdown human-readable + stats numéricas pra UI mostrar contadores.
 */
export const resumoManhaRunner: AgentRunner = async (sb, doctorId) => {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const since = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();

  const [todayApptsRes, recentCheckinsRes] = await Promise.all([
    sb
      .from('appointments')
      .select(
        'id, status, type, available_slots!inner (date, time), patients!inner ( profiles!inner (name) )',
      )
      .eq('doctor_id', doctorId)
      .eq('available_slots.date', today)
      .order('available_slots(time)', { ascending: true }),
    sb
      .from('daily_checkins')
      .select('id, patient_id, created_at, patients!inner ( assigned_doctor_id, profiles!inner (name) )')
      .eq('patients.assigned_doctor_id', doctorId)
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  const todayAppts = todayApptsRes.data ?? [];
  const recentCheckins = recentCheckinsRes.data ?? [];

  const lines: string[] = [];
  lines.push(`## Resumo da Manhã — ${today}`);
  lines.push('');

  // Atendimentos
  if (todayAppts.length === 0) {
    lines.push('**Agenda de hoje:** sem atendimentos marcados.');
  } else {
    lines.push(`**Agenda de hoje:** ${todayAppts.length} atendimento${todayAppts.length === 1 ? '' : 's'}.`);
    lines.push('');
    const top = todayAppts.slice(0, 5).map((a) => {
      const slot = Array.isArray(a.available_slots) ? a.available_slots[0] : a.available_slots;
      const pat = Array.isArray(a.patients) ? a.patients[0] : a.patients;
      const prof = pat ? (Array.isArray(pat.profiles) ? pat.profiles[0] : pat.profiles) : null;
      const time = (slot?.time ?? '').toString().slice(0, 5);
      const name = prof?.name ?? 'Paciente';
      const status = a.status === 'confirmed' ? '' : ` _(${a.status})_`;
      return `- ${time} — ${name}${status}`;
    });
    lines.push(...top);
    if (todayAppts.length > 5) {
      lines.push(`- _(+${todayAppts.length - 5} no resto do dia)_`);
    }
  }

  lines.push('');

  // Check-ins recentes
  if (recentCheckins.length === 0) {
    lines.push('**Check-ins novos (últimas 24h):** nenhum.');
  } else {
    const uniquePatients = new Set(recentCheckins.map((c) => c.patient_id)).size;
    lines.push(
      `**Check-ins novos (últimas 24h):** ${recentCheckins.length} de ${uniquePatients} paciente${uniquePatients === 1 ? '' : 's'}.`,
    );
  }

  return {
    markdown: lines.join('\n'),
    stats: {
      todayAppointments: todayAppts.length,
      recentCheckins: recentCheckins.length,
      uniqueCheckinPatients: new Set(recentCheckins.map((c) => c.patient_id)).size,
    },
    items: todayAppts.map((a) => {
      const slot = Array.isArray(a.available_slots) ? a.available_slots[0] : a.available_slots;
      const pat = Array.isArray(a.patients) ? a.patients[0] : a.patients;
      const prof = pat ? (Array.isArray(pat.profiles) ? pat.profiles[0] : pat.profiles) : null;
      return {
        appointmentId: a.id,
        time: (slot?.time ?? '').toString().slice(0, 5),
        patientName: prof?.name ?? null,
        status: a.status,
      };
    }),
  };
};
