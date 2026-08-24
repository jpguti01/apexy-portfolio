import Link from "next/link";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Flame,
  Gem,
  Handshake,
  Medal,
  Sparkles,
  Star,
  Target,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { ACHIEVEMENT_DEFS, type AchievementKind } from "@/lib/rewards/achievements";
import { ApexyIconBadge, apexyIconToneFromRgb } from "@/components/brand/apexy-icon-badge";

interface PageProps {
  params: Promise<{ doctorId: string; kind: string }>;
}

// Static gen disabled — depends on doctor/achievement state
export const dynamic = "force-dynamic";

const ACHIEVEMENT_ICON_BY_KIND: Record<string, LucideIcon> = {
  first_paid: Target,
  consultations_50: Medal,
  consultations_500: Trophy,
  first_5_star: Star,
  five_stars_10: BadgeCheck,
  referrals_5: Handshake,
  streak_30: Flame,
  platina_reached: Gem,
};

export async function generateMetadata({ params }: PageProps) {
  const { doctorId, kind } = await params;
  const def = ACHIEVEMENT_DEFS[kind as AchievementKind];
  if (!def) return { title: "Apex Rewards" };

  const admin = createAdminClient();
  const { data: doctorRow } = await admin
    .from("doctors")
    .select("profile_id, profiles!inner(name)")
    .eq("id", doctorId)
    .maybeSingle();

  type ProfileShape = { name?: string } | { name?: string }[] | null;
  const profile = (doctorRow as { profiles: ProfileShape } | null)?.profiles;
  const profilesArr = Array.isArray(profile) ? profile : profile ? [profile] : [];
  const doctorName = profilesArr[0]?.name?.split(" ")[0] ?? "Profissional";

  const title = `${doctorName} desbloqueou: ${def.title} — Apex Rewards`;
  const description = `${def.description}. Conheça a Apex — gestão pra nutricionistas com programa de fidelidade.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [
        {
          url: `/share/achievement/${doctorId}/${kind}/og`,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`/share/achievement/${doctorId}/${kind}/og`],
    },
  };
}

export default async function AchievementSharePage({ params }: PageProps) {
  const { doctorId, kind } = await params;
  const def = ACHIEVEMENT_DEFS[kind as AchievementKind];
  if (!def) notFound();

  const admin = createAdminClient();

  // Confirma que o doctor realmente tem esse achievement (anti-fraude)
  const { data: ach } = await admin
    .from("doctor_achievements")
    .select("unlocked_at")
    .eq("doctor_id", doctorId)
    .eq("achievement_kind", kind)
    .maybeSingle();
  if (!ach) notFound();

  const { data: doctorRow } = await admin
    .from("doctors")
    .select("profile_id, public_slug, specialty, profiles!inner(name)")
    .eq("id", doctorId)
    .maybeSingle();

  type ProfileShape = { name?: string } | { name?: string }[] | null;
  const profile = (doctorRow as { profiles: ProfileShape } | null)?.profiles;
  const profilesArr = Array.isArray(profile) ? profile : profile ? [profile] : [];
  const doctorName = profilesArr[0]?.name ?? "Profissional";
  const publicSlug = (doctorRow as { public_slug: string | null } | null)?.public_slug ?? null;
  const Icon = ACHIEVEMENT_ICON_BY_KIND[kind] ?? Award;

  return (
    <main className="min-h-screen bg-app-bg text-text-primary">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse at top, rgb(${def.rgb} / 0.18), transparent 60%), radial-gradient(ellipse at bottom right, rgb(212 175 95 / 0.1), transparent 60%)`,
          }}
          aria-hidden
        />
        <div className="relative max-w-3xl mx-auto px-5 py-16 md:py-24 text-center">
          <ApexyIconBadge
            icon={Icon}
            rgb={def.rgb}
            tone={apexyIconToneFromRgb(def.rgb)}
            size="xl"
            active
            className="mx-auto mb-6"
          />
          <p
            className="text-[10px] uppercase tracking-widest font-bold mb-2"
            style={{ color: `rgb(${def.rgb})` }}
          >
            Conquista Apex desbloqueada
          </p>
          <h1
            className="text-4xl md:text-6xl font-bold text-text-primary leading-[1.05] mb-3"
            style={{ letterSpacing: "-0.025em" }}
          >
            {def.title}
          </h1>
          <p className="text-base md:text-lg text-text-muted max-w-xl mx-auto mb-2 leading-relaxed">
            {def.description}.
          </p>
          <p className="text-sm font-medium text-text-primary mt-4">
            Conquistada por <strong style={{ color: `rgb(${def.rgb})` }}>{doctorName}</strong> ·{" "}
            {new Date(ach.unlocked_at as string).toLocaleDateString("pt-BR", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            })}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
            {publicSlug && (
              <Link
                href={`/nutricionistas/${publicSlug}`}
                className="inline-flex items-center gap-2 text-sm font-semibold rounded-input px-5 py-3 border border-[var(--color-border)] hover:border-[var(--color-border-mid)] text-text-primary transition-colors"
              >
                Ver perfil de {doctorName.split(" ")[0]}
              </Link>
            )}
            <Link
              href="/indique"
              className="inline-flex items-center gap-2 text-sm font-semibold rounded-input px-5 py-3 hover:opacity-90 transition-opacity"
              style={{
                background: `linear-gradient(135deg, rgb(${def.rgb}), rgb(212 175 95))`,
                color: "var(--color-on-primary, #0a0a0d)",
              }}
            >
              Conhecer Apex
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* About Apex Rewards */}
      <section className="max-w-3xl mx-auto px-5 py-12 md:py-16 border-t border-[var(--color-border)] text-center">
        <div className="inline-flex items-center gap-2 mb-4">
          <Sparkles size={14} className="text-brand-primary" />
          <span className="text-[10px] uppercase tracking-widest text-text-muted">
            Sobre o programa
          </span>
        </div>
        <h2 className="text-2xl md:text-3xl font-bold text-text-primary mb-3" style={{ letterSpacing: "-0.02em" }}>
          Apex Rewards: você cresce, a gente recompensa
        </h2>
        <p className="text-sm md:text-base text-text-muted leading-relaxed max-w-2xl mx-auto mb-8">
          Plataforma completa pra nutricionistas com IA, marketplace e programa de fidelidade
          integrado. Cada consulta atendida, paciente trazido, conteúdo publicado vira pontos —
          que você troca por créditos, upgrades ou meses grátis.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-8">
          <div className="bg-surface border border-[var(--color-border)] rounded-card p-4 text-left">
            <Award size={16} className="text-brand-primary mb-2" />
            <p className="text-sm font-semibold text-text-primary mb-1">Achievements vitalícios</p>
            <p className="text-xs text-text-muted">Marcos como esse ficam permanentes no perfil.</p>
          </div>
          <div className="bg-surface border border-[var(--color-border)] rounded-card p-4 text-left">
            <Sparkles size={16} className="text-brand-primary mb-2" />
            <p className="text-sm font-semibold text-text-primary mb-1">Missões + streaks</p>
            <p className="text-xs text-text-muted">Pontos diários e semanais por uso real.</p>
          </div>
          <div className="bg-surface border border-[var(--color-border)] rounded-card p-4 text-left">
            <ArrowRight size={16} className="text-brand-primary mb-2" />
            <p className="text-sm font-semibold text-text-primary mb-1">Recompensas reais</p>
            <p className="text-xs text-text-muted">Master por 30 dias, mês grátis, descontos.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
