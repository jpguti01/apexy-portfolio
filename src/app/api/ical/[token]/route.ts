import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { buildICal, type ICalEvent } from '@/lib/integrations/ical';

/**
 * Feed iCal público (read-only) — usuário cola essa URL em qualquer app de
 * calendário pra ver a agenda. Não tem auth via cookie; protege via token
 * único e rotativo (`doctor_settings.ical_feed_token`). Se rotacionar, links
 * antigos param de funcionar.
 *
 * Apps de calendário fazem GET periódico — endpoint precisa ser idempotente
 * e cacheável.
 */
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!token || token.length < 32) {
    return NextResponse.json({ error: 'invalid_token' }, { status: 404 });
  }

  const admin = createAdminClient();
  const { data: settings } = await admin
    .from('doctor_settings')
    .select('doctor_id, doctors!inner(id, profiles!inner(name))')
    .eq('ical_feed_token', token)
    .maybeSingle();

  if (!settings) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  const doctorId = settings.doctor_id;
  const doctorName =
    (settings as unknown as { doctors: { profiles: { name: string } } }).doctors?.profiles?.name ??
    'Apexy';

  // Pega slots agendados (futuros + últimos 30 dias)
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();

  const { data: appointments } = await admin
    .from('appointments')
    .select(
      `id, type, status, notes, created_at,
       available_slots!inner(date, time, duration_min),
       patients!inner(profiles!inner(name))`,
    )
    .eq('doctor_id', doctorId)
    .in('status', ['confirmed', 'pre_reservado', 'aguardando_pagamento'])
    .gte('available_slots.date', since.slice(0, 10));

  const events: ICalEvent[] = (appointments ?? [])
    .map((a): ICalEvent | null => {
      const slot = (a as unknown as { available_slots: { date: string; time: string; duration_min: number } }).available_slots;
      const patient = (a as unknown as { patients: { profiles: { name: string } } }).patients;
      if (!slot) return null;
      const start = new Date(`${slot.date}T${slot.time}-03:00`);
      const end = new Date(start.getTime() + (slot.duration_min ?? 60) * 60_000);
      // LGPD: nao incluir nome do paciente no SUMMARY. Feed iCal viaja em
      // logs de proxy/CDN/calendar apps e Referer headers — qualquer dado
      // sensivel exposto aqui vaza fora da nossa fronteira.
      // Iniciais (J.S.) preservam utilidade visual sem expor PII.
      const fullName = patient?.profiles?.name ?? '';
      const initials = fullName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((n) => n[0]?.toUpperCase() ?? '')
        .join('.');
      const label = initials ? `Consulta (${initials})` : 'Consulta';
      return {
        uid: a.id,
        startUtc: start,
        endUtc: end,
        summary: label,
        description: '',
        location: 'Apexy',
        status: a.status === 'confirmed' ? 'CONFIRMED' : 'TENTATIVE',
      };
    })
    .filter((e): e is ICalEvent => e !== null);

  const ics = buildICal({
    calendarName: `Apexy — ${doctorName}`,
    events,
  });

  return new NextResponse(ics, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `inline; filename="apexy-${doctorId.slice(0, 8)}.ics"`,
      // private impede que proxies/CDNs intermediarios cacheiem o feed.
      'Cache-Control': 'private, max-age=300',
    },
  });
}
