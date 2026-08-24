/**
 * Apex Rewards — Onboarding Missions (Sprint 20).
 *
 * Cria 3 missões custom de boas-vindas no primeiro signup do doctor.
 * Targets propositalmente baixos pra dar primeiras vitórias rápidas e
 * criar hábito antes do churn da primeira semana.
 *
 * Janela: 14 dias a partir da criação da row em doctor_rewards.
 */
import 'server-only';
import { createAdminClient } from '@/lib/supabase/server';

interface OnboardingMissionTpl {
  kind: 'consultations_3' | 'content_publish' | 'referral_registered';
  title: string;
  description: string;
  target: number;
  rewardPoints: number;
}

const ONBOARDING_MISSIONS: OnboardingMissionTpl[] = [
  {
    kind: 'consultations_3',
    title: 'Boas-vindas: primeira consulta confirmada',
    description: 'Confirme sua primeira consulta paga via Apex nos próximos 14 dias e ganhe 200 pts bônus.',
    target: 1,
    rewardPoints: 200,
  },
  {
    kind: 'content_publish',
    title: 'Boas-vindas: primeiro conteúdo no catálogo',
    description: 'Publique 1 receita ou treino no catálogo profissional. Aumenta sua visibilidade no marketplace.',
    target: 1,
    rewardPoints: 300,
  },
  {
    kind: 'referral_registered',
    title: 'Boas-vindas: convide um colega',
    description: 'Use seu código de indicação pra trazer 1 colega. Vocês ganham juntos.',
    target: 1,
    rewardPoints: 500,
  },
];

/**
 * Cria as 3 missões de onboarding pra um doctor recém-criado em doctor_rewards.
 * Idempotente: se já existem missões custom com prefix "Boas-vindas:", não re-cria.
 */
export async function ensureOnboardingMissions(doctorId: string): Promise<{ created: number }> {
  const admin = createAdminClient();

  // Idempotência: checa se já tem missão de onboarding criada
  const { count: existingCount } = await admin
    .from('doctor_missions')
    .select('id', { count: 'exact', head: true })
    .eq('doctor_id', doctorId)
    .eq('is_custom', true)
    .like('custom_title', 'Boas-vindas:%');
  if ((existingCount ?? 0) >= 3) {
    return { created: 0 };
  }

  const today = new Date();
  const weekStart = today.toISOString().slice(0, 10);
  const expiresAt = new Date(today.getTime() + 14 * 86400_000).toISOString();

  const rows = ONBOARDING_MISSIONS.map((tpl) => ({
    doctor_id: doctorId,
    mission_kind: tpl.kind,
    target_count: tpl.target,
    current_count: 0,
    reward_points: tpl.rewardPoints,
    week_start: weekStart,
    status: 'active',
    is_custom: true,
    custom_title: tpl.title,
    custom_description: tpl.description,
    expires_at: expiresAt,
  }));

  const { error, count } = await admin
    .from('doctor_missions')
    .insert(rows, { count: 'exact' });

  if (error) {
    console.warn('[onboarding-missions/insert]', error);
    return { created: 0 };
  }
  return { created: count ?? rows.length };
}
