import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { createAdminClient } from '@/lib/supabase/server';
import { MatchResultCard } from '@/components/matchmaking/match-result-card';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Suas recomendações | Apex',
};

interface PageProps {
  searchParams: Promise<{ brief?: string }>;
}

export default async function ResultadoPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  if (!sp.brief) notFound();

  const admin = createAdminClient();

  const { data: brief } = await admin
    .from('matchmaking_briefs')
    .select('id, specialty, goal')
    .eq('id', sp.brief)
    .maybeSingle();

  if (!brief) notFound();

  const { data: matches } = await admin
    .from('matchmaking_matches')
    .select(`
      score, rank, reason,
      doctor:doctors!inner (
        id, public_slug, specialty,
        profiles!inner ( name, avatar_url ),
        doctor_settings ( tagline, photo_url, years_experience, price_primeira_consulta ),
        public_city
      )
    `)
    .eq('brief_id', sp.brief)
    .order('rank', { ascending: true });

  const rows = (matches ?? []) as unknown as Array<{
    score: number;
    rank: number;
    reason: string;
    doctor: {
      id: string;
      public_slug: string;
      specialty: string;
      public_city: string | null;
      profiles: { name: string | null; avatar_url: string | null } | Array<{ name: string | null; avatar_url: string | null }>;
      doctor_settings: { tagline: string | null; photo_url: string | null; years_experience: number | null; price_primeira_consulta: number | null } | Array<{ tagline: string | null; photo_url: string | null; years_experience: number | null; price_primeira_consulta: number | null }> | null;
    } | Array<{
      id: string;
      public_slug: string;
      specialty: string;
      public_city: string | null;
      profiles: { name: string | null; avatar_url: string | null } | Array<{ name: string | null; avatar_url: string | null }>;
      doctor_settings: { tagline: string | null; photo_url: string | null; years_experience: number | null; price_primeira_consulta: number | null } | Array<{ tagline: string | null; photo_url: string | null; years_experience: number | null; price_primeira_consulta: number | null }> | null;
    }>;
  }>;

  return (
    <main className="min-h-screen bg-app-bg text-text-primary">
      <div className="max-w-xl mx-auto px-4 py-10 space-y-6">
        <header>
          <h1 className="text-2xl font-bold">Suas recomendações</h1>
          <p className="text-text-muted text-sm mt-1">
            Apex IA analisou seu objetivo e selecionou os 5 que mais combinam com você.
          </p>
        </header>

        {(() => {
          // Filtra matches com slug nulo (doctor desativou perfil público após match)
          // pra evitar links quebrados em /nutricionistas/?utm_source=...
          const validRows = rows.filter((m) => {
            const d = Array.isArray(m.doctor) ? m.doctor[0] : m.doctor;
            return d?.public_slug && d?.id;
          });

          if (validRows.length === 0) {
            return (
              <div className="apex-card p-6 text-center space-y-3">
                <p className="text-sm">Nenhum profissional encontrado pra esses critérios.</p>
                <Link href="/matchmaking" className="text-brand-primary text-sm underline">
                  Tentar com outros filtros
                </Link>
              </div>
            );
          }

          return (
            <div className="space-y-3">
              {validRows.map((m) => {
                const doctor = Array.isArray(m.doctor) ? m.doctor[0] : m.doctor;
                const profile = doctor?.profiles
                  ? Array.isArray(doctor.profiles) ? doctor.profiles[0] : doctor.profiles
                  : null;
                const settings = doctor?.doctor_settings
                  ? Array.isArray(doctor.doctor_settings) ? doctor.doctor_settings[0] : doctor.doctor_settings
                  : null;
                return (
                  <MatchResultCard
                    key={doctor?.id ?? m.rank}
                    rank={m.rank}
                    score={m.score}
                    reason={m.reason}
                    briefId={brief.id}
                    doctor={{
                      id: doctor?.id ?? '',
                      name: profile?.name ?? 'Profissional',
                      slug: doctor?.public_slug ?? '',
                      photo: settings?.photo_url ?? profile?.avatar_url ?? null,
                      tagline: settings?.tagline ?? null,
                      years: settings?.years_experience ?? null,
                      price_first_cents: settings?.price_primeira_consulta ?? null,
                      city: doctor?.public_city ?? null,
                    }}
                  />
                );
              })}
            </div>
          );
        })()}

        <div className="text-center pt-4">
          <Link href="/matchmaking" className="text-xs text-text-muted underline">
            Refazer com outros critérios
          </Link>
        </div>
      </div>
    </main>
  );
}
