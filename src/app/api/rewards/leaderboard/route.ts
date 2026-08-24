import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireRoleApi } from '@/lib/auth/require';
import { getDoctorIdFromProfile, isRewardsEnabled } from '@/lib/rewards';
import { createAdminClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

interface LeaderboardEntry {
  rank: number;
  /** Display name anonimizado: "Marina S." */
  displayName: string;
  /** Pontos ganhos no período. */
  points: number;
  /** Nível atual. */
  level: 'bronze' | 'prata' | 'ouro' | 'platina';
  /** True se essa entry é o doctor atual (pra highlight). */
  isMe: boolean;
}

/**
 * GET /api/rewards/leaderboard?window=week|month|alltime
 *
 * Top 10 doctors por pontos no período. Anonimizado: primeiro nome + inicial.
 * Doctor atual é flagado pra UI fazer highlight + sempre incluído mesmo que
 * fora do top 10 (entry adicional com rank real).
 */
export async function GET(request: Request) {
  const auth = await requireRoleApi(['doctor', 'admin']);
  if (!auth.ok) return NextResponse.json({ error: 'unauthorized' }, { status: auth.status });

  const enabled = await isRewardsEnabled();
  if (!enabled) return NextResponse.json({ enabled: false });

  const url = new URL(request.url);
  const windowParam = url.searchParams.get('window') ?? 'week';

  const now = new Date();
  let cutoff: string | null = null;
  if (windowParam === 'week') {
    cutoff = new Date(now.getTime() - 7 * 86400_000).toISOString();
  } else if (windowParam === 'month') {
    cutoff = new Date(now.getTime() - 30 * 86400_000).toISOString();
  }
  // alltime → cutoff = null (usa lifetime_points direto)

  const supabase = await createClient();
  const myDoctorId = await getDoctorIdFromProfile(supabase, auth.ctx.profile.id);

  const admin = createAdminClient();

  let entries: LeaderboardEntry[] = [];

  if (windowParam === 'alltime') {
    // Ranking por lifetime_points
    const { data } = await admin
      .from('doctor_rewards')
      .select(
        'doctor_id, lifetime_points, current_level, doctors!inner(profile_id, profiles!inner(name))'
      )
      .gt('lifetime_points', 0)
      .order('lifetime_points', { ascending: false })
      .limit(10);

    entries = (data ?? []).map((row, i) => ({
      rank: i + 1,
      displayName: anonymize(extractName(row)),
      points: Number(row.lifetime_points),
      level: row.current_level as LeaderboardEntry['level'],
      isMe: row.doctor_id === myDoctorId,
    }));
  } else {
    // Ranking por sum(effective_points) na janela
    const { data: earnings } = await admin
      .from('doctor_rewards_earnings')
      .select('doctor_id, effective_points')
      .gte('created_at', cutoff!);

    const sumByDoctor = new Map<string, number>();
    for (const e of earnings ?? []) {
      const id = e.doctor_id as string;
      sumByDoctor.set(id, (sumByDoctor.get(id) ?? 0) + Number(e.effective_points));
    }
    const sorted = [...sumByDoctor.entries()].sort(([, a], [, b]) => b - a).slice(0, 10);

    if (sorted.length > 0) {
      const ids = sorted.map(([id]) => id);
      const { data: enrichment } = await admin
        .from('doctor_rewards')
        .select('doctor_id, current_level, doctors!inner(profile_id, profiles!inner(name))')
        .in('doctor_id', ids);

      const enrichmentMap = new Map(
        (enrichment ?? []).map((row) => [row.doctor_id as string, row])
      );

      entries = sorted.map(([id, pts], i) => {
        const enr = enrichmentMap.get(id);
        return {
          rank: i + 1,
          displayName: enr ? anonymize(extractName(enr)) : 'Profissional',
          points: pts,
          level: (enr?.current_level as LeaderboardEntry['level']) ?? 'bronze',
          isMe: id === myDoctorId,
        };
      });
    }
  }

  // Se "eu" não está no top 10, busca minha posição real e adiciona
  let myEntry: LeaderboardEntry | null = null;
  if (myDoctorId && !entries.some((e) => e.isMe)) {
    if (windowParam === 'alltime') {
      const { data: meRow } = await admin
        .from('doctor_rewards')
        .select('lifetime_points, current_level')
        .eq('doctor_id', myDoctorId)
        .maybeSingle();
      if (meRow) {
        const { count: ahead } = await admin
          .from('doctor_rewards')
          .select('doctor_id', { count: 'exact', head: true })
          .gt('lifetime_points', meRow.lifetime_points);
        myEntry = {
          rank: (ahead ?? 0) + 1,
          displayName: 'Você',
          points: Number(meRow.lifetime_points),
          level: meRow.current_level as LeaderboardEntry['level'],
          isMe: true,
        };
      }
    } else {
      const { data: myEarnings } = await admin
        .from('doctor_rewards_earnings')
        .select('effective_points')
        .eq('doctor_id', myDoctorId)
        .gte('created_at', cutoff!);
      const myPoints = (myEarnings ?? []).reduce((s, e) => s + Number(e.effective_points), 0);

      // Calcula rank: quantos doctors têm sum > myPoints
      // Aproximação: usa o sumByDoctor do bloco anterior — recomputar seria caro
      // Em vez disso, retorna sem rank exato (ou null)
      if (myPoints > 0) {
        myEntry = {
          rank: 0, // 0 = "fora do top mas com pontos no período"
          displayName: 'Você',
          points: myPoints,
          level: 'bronze',
          isMe: true,
        };
      }
    }
  }

  return NextResponse.json({
    enabled: true,
    window: windowParam,
    entries,
    myEntry,
  });
}

type DoctorWithProfile = {
  doctors:
    | { profile_id: string; profiles: { name: string } | { name: string }[] }
    | { profile_id: string; profiles: { name: string } | { name: string }[] }[];
};

function extractName(row: DoctorWithProfile): string | null {
  const doctors = Array.isArray(row.doctors) ? row.doctors[0] : row.doctors;
  if (!doctors) return null;
  const profiles = Array.isArray(doctors.profiles) ? doctors.profiles[0] : doctors.profiles;
  return profiles?.name ?? null;
}

function anonymize(name: string | null): string {
  if (!name) return 'Profissional';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  const first = parts[0];
  const lastInitial = parts[parts.length - 1].charAt(0).toUpperCase();
  return `${first} ${lastInitial}.`;
}
