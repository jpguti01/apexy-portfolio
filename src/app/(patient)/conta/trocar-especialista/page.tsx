import Link from 'next/link';
import { redirect } from 'next/navigation';
import QRCode from 'qrcode';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { decideChange } from '@/lib/specialist/change-rules';
import { ChangePicker, type ChangeCandidate } from './_components/change-picker';
import { PendingPixCard, CancelPendingButton } from './_components/pending-pix-card';

export const dynamic = 'force-dynamic';

export default async function TrocarEspecialistaPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, name')
    .eq('user_id', user.id)
    .single();
  if (!profile) redirect('/login');

  const admin = createAdminClient();
  const { data: patient } = await admin
    .from('patients')
    .select('id, subscription_tier, assigned_doctor_id, subscription_expires_at, pending_change_doctor_id, pending_change_fee_payment_id')
    .eq('profile_id', profile.id)
    .maybeSingle();
  if (!patient) redirect('/conta');
  if (patient.subscription_tier !== 'master') redirect('/conta/plano');
  if (!patient.assigned_doctor_id) redirect('/conta/escolher-especialista');

  const decision = decideChange({ subscriptionExpiresAt: patient.subscription_expires_at });

  // Se ja' tem pending change com fee payment pendente, recupera o QR Code
  // pra mostrar de novo (cliente fechou a aba mas a cobrança continua valida).
  // Geramos o QR no servidor via lib qrcode — independente do AbacatePay
  // retornar brCodeBase64 e sem dependencia de API externa (CSP-safe).
  let pendingPixData: { brCode: string; qrDataUrl: string; status: string; pendingDoctorName: string | null } | null = null;
  if (patient.pending_change_doctor_id && patient.pending_change_fee_payment_id) {
    const { data: payment } = await admin
      .from('payments')
      .select('pix_brcode, status')
      .eq('id', patient.pending_change_fee_payment_id)
      .maybeSingle();

    if (payment && payment.status === 'pending' && payment.pix_brcode) {
      const { data: pendingDoctor } = await admin
        .from('doctors')
        .select('profile_id')
        .eq('id', patient.pending_change_doctor_id)
        .maybeSingle();
      const { data: pendingDoctorProfile } = pendingDoctor?.profile_id
        ? await admin.from('profiles').select('name').eq('id', pendingDoctor.profile_id).maybeSingle()
        : { data: null };

      // Gera QR Code como data URL (PNG inline) — funciona em qualquer CSP
      let qrDataUrl = '';
      try {
        qrDataUrl = await QRCode.toDataURL(payment.pix_brcode, {
          width: 280,
          margin: 1,
          errorCorrectionLevel: 'M',
          color: { dark: '#000000', light: '#ffffff' },
        });
      } catch (err) {
        console.error('[trocar-especialista] QR generation failed', err);
      }

      pendingPixData = {
        brCode: payment.pix_brcode,
        qrDataUrl,
        status: payment.status,
        pendingDoctorName: pendingDoctorProfile?.name ?? null,
      };
    }
  }

  // Doctor atual (pra mostrar)
  const { data: currentDoctor } = await admin
    .from('doctors')
    .select('id, specialty, profile_id')
    .eq('id', patient.assigned_doctor_id)
    .maybeSingle();
  const currentDoctorProfile = currentDoctor?.profile_id
    ? (await admin.from('profiles').select('name').eq('id', currentDoctor.profile_id).maybeSingle()).data
    : null;

  // Lista de doctors disponíveis (mesma logica do escolher-especialista, mas exclui o atual)
  const { data: doctorRows } = await admin
    .from('doctors')
    .select('id, specialty, accepting_master_patients, max_master_patients, profile_id')
    .eq('accepting_master_patients', true)
    .neq('id', patient.assigned_doctor_id);

  const candidates: ChangeCandidate[] = [];
  if (doctorRows && doctorRows.length > 0) {
    const doctorIds = doctorRows.map((d) => d.id);
    const profileIds = doctorRows.map((d) => d.profile_id).filter(Boolean) as string[];

    const [{ data: profs }, { data: setts }, { data: assigns }] = await Promise.all([
      admin.from('profiles').select('id, name, avatar_url').in('id', profileIds),
      admin.from('doctor_settings').select('doctor_id, bio, photo_url, tagline, years_experience').in('doctor_id', doctorIds),
      admin.from('specialist_assignments').select('doctor_id').in('doctor_id', doctorIds).eq('tier', 'master').is('ended_at', null),
    ]);

    const profileById = new Map((profs ?? []).map((p) => [p.id, p]));
    const settingsByDoctorId = new Map((setts ?? []).map((s) => [s.doctor_id, s]));
    const countByDoctor = new Map<string, number>();
    for (const a of assigns ?? []) {
      countByDoctor.set(a.doctor_id, (countByDoctor.get(a.doctor_id) ?? 0) + 1);
    }

    for (const d of doctorRows) {
      const active = countByDoctor.get(d.id) ?? 0;
      const max = d.max_master_patients ?? 10;
      if (active >= max) continue;
      if (!d.profile_id) continue;
      const prof = profileById.get(d.profile_id);
      if (!prof) continue;
      const settings = settingsByDoctorId.get(d.id);
      candidates.push({
        id: d.id,
        name: prof.name ?? 'Especialista',
        avatar_url: settings?.photo_url ?? prof.avatar_url ?? null,
        specialty: d.specialty ?? 'general',
        tagline: settings?.tagline ?? null,
        bio: settings?.bio ?? null,
        years_experience: settings?.years_experience ?? null,
        slots_left: max - active,
      });
    }
  }

  const currentDoctorName = currentDoctorProfile?.name ?? 'Especialista atual';

  return (
    <div data-design="2.0" className="max-w-3xl mx-auto px-4 md:px-6 pt-8 md:pt-10 pb-32 space-y-6">
      <div>
        <Link href="/hoje" className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-text-primary mb-3 transition-colors">
          <ArrowLeft size={12} /> Voltar
        </Link>
        <p className="text-[10px] uppercase tracking-widest text-amber-300 font-syne font-bold mb-1">
          Plano Master
        </p>
        <h1 className="font-syne text-3xl md:text-4xl font-extrabold text-text-primary leading-tight">
          Trocar de especialista
        </h1>
        <p className="text-sm text-text-muted mt-2">
          Você está atualmente com <strong className="text-text-primary">{currentDoctorName}</strong>.
        </p>
      </div>

      {/* Regra explicada */}
      <div
        className={`rounded-cardLg border p-5 ${
          decision.kind === 'free'
            ? 'bg-brand-primary-soft-5 border-brand-primary-soft-30'
            : 'bg-amber-500/5 border-amber-500/30'
        }`}
      >
        <div className="flex items-start gap-3">
          <AlertTriangle
            size={18}
            className={decision.kind === 'free' ? 'text-brand-primary' : 'text-amber-400'}
          />
          <div className="flex-1">
            {decision.kind === 'free' && (
              <>
                <p className="font-syne font-bold text-text-primary mb-1">
                  Troca grátis disponível
                </p>
                <p className="text-sm text-text-muted leading-relaxed">
                  Sua renovação é em {decision.daysUntilRenewal} {decision.daysUntilRenewal === 1 ? 'dia' : 'dias'}.
                  Escolha um novo especialista — a troca acontece automaticamente quando o plano renovar, sem custo extra.
                </p>
              </>
            )}
            {decision.kind === 'fee' && (
              <>
                <p className="font-syne font-bold text-text-primary mb-1">
                  Troca antecipada · R$ {(decision.feeCents / 100).toFixed(2).replace('.', ',')}
                </p>
                <p className="text-sm text-text-muted leading-relaxed">
                  Faltam {decision.daysUntilRenewal} dias pra renovação. O plano deste mês já está
                  comprometido com {currentDoctorName} (60% do valor já foi creditado a {currentDoctorName.split(' ')[0]}).
                  Pra trocar agora, é necessário pagar R$ {(decision.feeCents / 100).toFixed(2).replace('.', ',')} via PIX —
                  a taxa cobre o início do acompanhamento com o novo especialista até a renovação
                  (60% do valor vai pro novo especialista, 40% pra Apex). Ou aguarde {Math.max(decision.daysUntilRenewal - 7, 0)} dia(s)
                  e troque sem custo.
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {pendingPixData ? (
        <PendingPixCard
          brCode={pendingPixData.brCode}
          qrDataUrl={pendingPixData.qrDataUrl}
          pendingDoctorName={pendingPixData.pendingDoctorName}
          currentDoctorName={currentDoctorName}
        />
      ) : patient.pending_change_doctor_id ? (
        <div className="bg-purple-500/5 border border-purple-500/30 rounded-cardLg p-5">
          <p className="font-syne font-bold text-text-primary mb-1">Troca agendada pra renovação</p>
          <p className="text-sm text-text-muted mb-3">
            Sua troca de especialista vai acontecer automaticamente na próxima renovação do plano.
          </p>
          <CancelPendingButton />
        </div>
      ) : (
        <ChangePicker
          candidates={candidates}
          decision={decision}
          currentDoctorName={currentDoctorName}
        />
      )}
    </div>
  );
}
