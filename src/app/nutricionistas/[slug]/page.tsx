import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Eye, Settings, ShieldCheck } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import {
  getListedDoctorBySlug,
  getOwnerPreviewDoctorBySlug,
  listPublicSlots,
} from "@/lib/marketplace/queries";
import { getDoctorPublicStats } from "@/lib/marketplace/stats";
import { getDoctorReviewSummary, listDoctorReviews } from "@/lib/marketplace/reviews";
import { getDoctorRatingSparkline } from "@/lib/marketplace/sparkline-data";
import { listDoctorPlans } from "@/lib/marketplace/plans";
import { listDoctorFaqs } from "@/lib/marketplace/faqs";
import { RatingSparkline } from "@/components/marketplace/rating-sparkline";
import { listPublishedByDoctor } from "@/lib/doctor/blog";
import { listPublishedPortfolio } from "@/lib/doctor/portfolio";
import { BlogPreview } from "@/components/marketplace/blog-preview";
import { PortfolioGallery } from "@/components/marketplace/portfolio-gallery";
import { ProfileHero } from "@/components/marketplace/profile-hero";
import { PatientConnection, type PatientAppointment } from "@/components/marketplace/patient-connection";
import { ProfileViewTracker } from "@/components/marketplace/profile-view-tracker";
import { TrackPostView } from "@/components/marketplace/track-post-view";
import { ReviewList } from "@/components/marketplace/review-list";
import { getTrustMetrics } from "@/lib/marketplace/trust";
import { TrustSummary } from "@/components/marketplace/trust-summary";
import { ApproachSection } from "@/components/marketplace/approach-section";
import { PlansSection } from "@/components/marketplace/plans-section";
import { FaqSection } from "@/components/marketplace/faq-section";
import { StickyCta } from "@/components/marketplace/sticky-cta";
import { MacroLeadWidget } from "@/components/marketplace/macro-lead-widget";
import { SlotPicker } from "./_components/slot-picker";
import { JsonLd } from "@/components/seo/json-ld";
import { personSchema, breadcrumbsSchema, schemaGraph, webPageSchema, faqSchema } from "@/lib/seo/json-ld";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

const SPECIALTY_LABEL: Record<string, string> = {
  nutricionista: "Nutricionista",
  personal_trainer: "Personal Trainer",
  medico: "Médico",
  psicologo: "Psicólogo",
  fisioterapeuta: "Fisioterapeuta",
};

const MARKDOWN_ALLOWED = ["p", "strong", "em", "ul", "ol", "li", "br"];

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const admin = createAdminClient();
  const listedDoctor = await getListedDoctorBySlug(supabase, slug);
  const ownerPreview = listedDoctor
    ? null
    : await getOwnerPreviewDoctorBySlug(supabase, admin, slug);
  const doctor = listedDoctor ?? ownerPreview?.doctor ?? null;
  if (!doctor) return { title: "Profissional não encontrado | Apexy" };
  const name = doctor.profile_name ?? "Profissional";
  const specialtyLabel = SPECIALTY_LABEL[doctor.specialty ?? ""] ?? "Profissional";
  const desc = doctor.settings_tagline ?? doctor.settings_bio?.slice(0, 160) ?? `Agende consulta com ${name} pela Apexy.`;
  const ogImage = doctor.settings_cover_image_url ?? doctor.settings_photo_url ?? doctor.profile_avatar_url ?? undefined;
  return {
    title: `${name} — ${specialtyLabel} | Apexy`,
    description: desc,
    alternates: { canonical: `/nutricionistas/${slug}` },
    openGraph: {
      title: `${name} — ${specialtyLabel}`,
      description: desc,
      url: `/nutricionistas/${slug}`,
      type: "profile",
      images: ogImage ? [{ url: ogImage }] : [],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function DoctorPage({ params }: { params: Params }) {
  const { slug } = await params;
  const supabase = await createClient();
  const admin = createAdminClient();
  const listedDoctor = await getListedDoctorBySlug(supabase, slug);
  const ownerPreview = listedDoctor
    ? null
    : await getOwnerPreviewDoctorBySlug(supabase, admin, slug);
  const doctor = listedDoctor ?? ownerPreview?.doctor ?? null;
  if (!doctor) notFound();

  const publicReadClient = ownerPreview ? admin : supabase;
  const slots = await listPublicSlots(publicReadClient, doctor.id);

  const [stats, reviewSummary, trustMetrics, recentReviews, sparklinePoints, blogPosts, portfolio, plans, faqs] = await Promise.all([
    getDoctorPublicStats(admin, doctor.id),
    getDoctorReviewSummary(publicReadClient, doctor.id),
    getTrustMetrics(admin, doctor.id),
    listDoctorReviews(publicReadClient, doctor.id, { limit: 5, offset: 0 }),
    getDoctorRatingSparkline(publicReadClient, doctor.id),
    listPublishedByDoctor(publicReadClient, doctor.id, 3),
    listPublishedPortfolio(publicReadClient, doctor.id, 6),
    listDoctorPlans(publicReadClient, doctor.id),
    listDoctorFaqs(publicReadClient, doctor.id),
  ]);

  // Approach não está na view doctors_marketplace; busca direto da tabela.
  const { data: approachRow } = await publicReadClient
    .from("doctor_settings")
    .select("approach")
    .eq("doctor_id", doctor.id)
    .maybeSingle();
  const approach = (approachRow as { approach: string | null } | null)?.approach ?? null;

  // trust_tier vem direto da view doctors_marketplace (migration 005).
  const trustTier = (doctor.trust_tier ?? "unranked") as "unranked" | "bronze" | "silver" | "gold";

  // Apex Rewards — checa badge_top_nutri + public proof (Top X% engajamento) + achievements públicos.
  // Best-effort: programa desligado ou erro retorna false/null/[].
  let hasTopNutriBadge = false;
  let rewardsProof: { badgeText: string | null; rgb: string } | null = null;
  let publicAchievements: { kind: string; title: string; rgb: string }[] = [];
  try {
    const [perksMod, achievementsMod] = await Promise.all([
      import("@/lib/rewards/redeem-effects"),
      import("@/lib/rewards/achievements"),
    ]);
    const [perks, proof, achievements] = await Promise.all([
      perksMod.getActivePerks(doctor.id),
      perksMod.getPublicRewardsProof(doctor.id),
      achievementsMod.getPublicAchievements(doctor.id),
    ]);
    hasTopNutriBadge = perks.hasTopNutriBadge;
    if (proof?.badgeText) rewardsProof = { badgeText: proof.badgeText, rgb: proof.rgb };
    publicAchievements = achievements;
  } catch {
    /* ignored */
  }

  const blogTotalCount = blogPosts.length === 3
    ? (await publicReadClient
        .from("doctor_blog_posts")
        .select("id", { count: "exact", head: true })
        .eq("doctor_id", doctor.id)
        .eq("status", "published")).count ?? 3
    : blogPosts.length;

  const { data: { user } } = await supabase.auth.getUser();
  let patientAppointments: PatientAppointment[] = [];
  if (user) {
    const { data: profile } = await admin
      .from("profiles").select("id, role").eq("user_id", user.id).maybeSingle();
    if (profile?.role === "patient") {
      const { data: patient } = await admin
        .from("patients").select("id").eq("profile_id", profile.id).maybeSingle();
      if (patient) {
        const { data: appts } = await admin
          .from("appointments")
          .select(`id, status, slot:available_slots(date, time)`)
          .eq("patient_id", patient.id)
          .eq("doctor_id", doctor.id)
          .order("created_at", { ascending: false })
          .limit(5);
        type ApptRow = {
          id: string; status: string;
          slot: { date: string; time: string } | { date: string; time: string }[] | null;
        };
        const rows = (appts ?? []) as unknown as ApptRow[];
        patientAppointments = rows
          .map((r) => {
            const slot = Array.isArray(r.slot) ? r.slot[0] : r.slot;
            if (!slot) return null;
            return {
              id: r.id,
              status: r.status as PatientAppointment["status"],
              date: slot.date,
              time: slot.time.slice(0, 5),
            };
          })
          .filter((x): x is PatientAppointment => x !== null);
      }
    }
  }

  const name = doctor.profile_name ?? "Profissional";
  const specialty = doctor.specialty ?? "";
  const specialtyLabel = SPECIALTY_LABEL[specialty] ?? "Profissional";

  const schemaNodes = [
    webPageSchema({
      title: `${name} — ${specialtyLabel}`,
      description: doctor.settings_tagline ?? doctor.settings_bio?.slice(0, 160) ?? `Agende consulta com ${name} pela Apexy.`,
      url: `/nutricionistas/${slug}`,
      primaryImage: doctor.settings_cover_image_url ?? doctor.settings_photo_url ?? doctor.profile_avatar_url ?? undefined,
    }),
    personSchema({
      slug,
      name,
      specialty,
      specialtyLabel,
      bio: doctor.settings_bio,
      photoUrl: doctor.settings_photo_url ?? doctor.profile_avatar_url ?? null,
      city: doctor.public_city,
      crn: doctor.crn,
      rating: reviewSummary && reviewSummary.total > 0
        ? { average: reviewSummary.average, total: reviewSummary.total }
        : null,
      pricePrimeira: doctor.settings_price_primeira_consulta != null
        ? Number(doctor.settings_price_primeira_consulta)
        : null,
    }),
    breadcrumbsSchema([
      { name: "Início", url: "/" },
      { name: "Profissionais", url: "/nutricionistas" },
      ...(specialty ? [{ name: specialtyLabel, url: `/nutricionistas?especialidade=${specialty}` }] : []),
      { name, url: `/nutricionistas/${slug}` },
    ]),
  ];

  if (faqs.length > 0) {
    schemaNodes.push(
      faqSchema(faqs.map((f) => ({ question: f.question, answer: f.answer }))),
    );
  }

  return (
    <main className="min-h-screen bg-app-bg text-text-primary pb-20">
      <JsonLd data={schemaGraph(schemaNodes)} />
      {!ownerPreview && <ProfileViewTracker doctorId={doctor.id} />}
      {!ownerPreview && <TrackPostView contentKind="profile" contentId={doctor.id} doctorId={doctor.id} />}

      {ownerPreview && (
        <OwnerPreviewBanner
          isListed={ownerPreview.visibility.isListedInMarketplace}
          verificationStatus={ownerPreview.visibility.verificationStatus}
        />
      )}

      <ProfileHero
        slug={slug}
        name={name}
        specialtyLabel={specialtyLabel}
        crn={doctor.crn ?? null}
        tagline={doctor.settings_tagline ?? null}
        city={doctor.public_city ?? null}
        consultationMode={doctor.public_consultation_mode}
        photoUrl={doctor.settings_photo_url ?? doctor.profile_avatar_url ?? null}
        coverImageUrl={doctor.settings_cover_image_url ?? null}
        yearsExperience={doctor.settings_years_experience ?? null}
        totalPatients={stats.total_patients_attended}
        instagramHandle={doctor.settings_instagram_handle ?? null}
        tags={doctor.tags}
        reviewSummary={reviewSummary && { average: reviewSummary.average, total: reviewSummary.total }}
        trustTier={trustTier}
        topNutriBadge={hasTopNutriBadge}
        rewardsProof={rewardsProof}
        publicAchievements={publicAchievements}
      />

      <div className="max-w-3xl mx-auto px-4 mt-8 space-y-6">
        {doctor.settings_bio && (
          <section id="sobre">
            <h2 className="text-sm font-semibold mb-2">Sobre</h2>
            <div className="text-text-muted text-sm leading-relaxed">
              <ReactMarkdown allowedElements={MARKDOWN_ALLOWED} unwrapDisallowed>
                {doctor.settings_bio}
              </ReactMarkdown>
            </div>
          </section>
        )}

        {doctor.settings_formation && (
          <section id="formacao">
            <h2 className="text-sm font-semibold mb-2">Formação</h2>
            <div className="text-text-muted text-sm leading-relaxed">
              <ReactMarkdown allowedElements={MARKDOWN_ALLOWED} unwrapDisallowed>
                {doctor.settings_formation}
              </ReactMarkdown>
            </div>
          </section>
        )}

        <section id="precos">
          <h2 className="text-sm font-semibold mb-2">Investimento</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { label: "Primeira consulta", value: doctor.settings_price_primeira_consulta },
              { label: "Retorno", value: doctor.settings_price_retorno },
              { label: "Reagendamento", value: doctor.settings_price_reagendamento },
            ].map((p) => p.value != null && (
              <div key={p.label} className="apex-card p-4">
                <p className="label-caps text-text-muted">{p.label}</p>
                <p className="font-syne text-xl font-extrabold mt-1">
                  R$ {Number(p.value).toFixed(2).replace(".", ",")}
                </p>
              </div>
            ))}
          </div>
        </section>

        <ApproachSection approach={approach} />

        <MacroLeadWidget doctorId={doctor.id} doctorName={name} mode="capture" />

        <PlansSection plans={plans} bookingHref="#agendar" />

        {portfolio.length > 0 && (
          <section id="portfolio" className="space-y-3">
            <h2 className="text-sm font-semibold">Cases & transformações</h2>
            <PortfolioGallery items={portfolio} />
          </section>
        )}

        {blogPosts.length > 0 && (
          <section id="blog" className="space-y-3">
            <h2 className="text-sm font-semibold">Posts recentes</h2>
            <BlogPreview posts={blogPosts} doctorSlug={slug} totalCount={blogTotalCount} />
          </section>
        )}

        {reviewSummary && reviewSummary.total > 0 && (
          <section id="avaliacoes" className="space-y-4">
            <h2 className="text-sm font-semibold mb-2">Avaliações</h2>
            <p className="text-[10px] text-text-muted -mt-3 mb-3">
              Avaliações verificadas — todos os pacientes tiveram consulta realizada na Apexy.
            </p>
            <TrustSummary metrics={trustMetrics} />
            <RatingSparkline points={sparklinePoints} />
            <ReviewList reviews={recentReviews} />
            {reviewSummary.total > 5 && (
              <div className="text-center">
                <Link href={`/nutricionistas/${slug}/avaliacoes`} className="text-sm text-brand-primary underline">
                  Ver todas ({reviewSummary.total})
                </Link>
              </div>
            )}
          </section>
        )}

        <section id="agendar">
          <h2 className="text-sm font-semibold mb-3">Horários disponíveis</h2>
          {slots.length === 0 ? (
            <p className="text-xs text-text-muted">Sem horários abertos esta semana.</p>
          ) : (
            <SlotPicker slug={slug} slots={slots} />
          )}
        </section>

        <FaqSection faqs={faqs} />

        {patientAppointments.length > 0 && (
          <PatientConnection doctorName={name} appointments={patientAppointments} />
        )}

        <p className="text-[10px] text-text-muted text-center pt-8">
          Apexy é plataforma — atendimento prestado pelo profissional acima.{" "}
          <Link href="/suporte?topic=report" className="underline">Reportar perfil</Link>
        </p>
      </div>

      <StickyCta href="#agendar" doctorName={name} />
    </main>
  );
}

function OwnerPreviewBanner({
  isListed,
  verificationStatus,
}: {
  isListed: boolean;
  verificationStatus: string | null;
}) {
  const statusLabel =
    verificationStatus === "verified" ? "credencial verificada"
    : verificationStatus === "rejected" ? "credencial em revisão"
    : verificationStatus === "expired" ? "credencial expirada"
    : "verificação pendente";

  return (
    <div className="sticky top-0 z-40 border-b border-brand-primary/25 bg-black/86 px-4 py-3 text-text-primary backdrop-blur-xl">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full border border-brand-primary/35 bg-brand-primary/10 text-brand-primary">
            <Eye size={15} aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">Prévia privada do seu perfil público</p>
            <p className="mt-0.5 text-xs text-text-muted">
              Você está logado. Esta visualização serve para revisar o perfil antes da vitrine pública.{" "}
              <span className="inline-flex items-center gap-1 text-brand-primary">
                <ShieldCheck size={12} aria-hidden />
                {isListed ? "listado" : "fora da listagem"} · {statusLabel}
              </span>
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--material-control)] px-3 py-2 text-xs font-semibold text-text-primary transition-colors hover:border-brand-primary/50"
          >
            <ArrowLeft size={13} aria-hidden />
            Voltar ao painel
          </Link>
          <Link
            href="/preferencias/perfil/identidade"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-3 py-2 text-xs font-semibold text-black transition-transform hover:-translate-y-0.5"
          >
            <Settings size={13} aria-hidden />
            Editar perfil
          </Link>
        </div>
      </div>
    </div>
  );
}
