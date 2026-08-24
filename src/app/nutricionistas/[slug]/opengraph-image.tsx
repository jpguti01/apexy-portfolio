import { createClient } from "@/lib/supabase/server";
import { getListedDoctorBySlug } from "@/lib/marketplace/queries";
import { getDoctorReviewSummary } from "@/lib/marketplace/reviews";
import { renderOgTemplate, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/seo/og-template";
import type { OgMetaItem } from "@/lib/seo/og-template";

/**
 * Open Graph image dinamica por perfil de profissional.
 *
 * URL gerada automaticamente: /nutricionistas/<slug>/opengraph-image
 *
 * Mostra:
 *  - Tag: especialidade (Nutricionista, Personal Trainer, etc.)
 *  - Title: nome do profissional
 *  - Meta: especialidade + cidade + CRN/CREF/CRM + rating (se ha reviews)
 *
 * Quando paciente/parceiro compartilha o perfil no WhatsApp/LinkedIn/X,
 * preview mostra info real do profissional, nao OG generica.
 *
 * Fallback elegante: se doctor nao encontrado, mostra OG generica da
 * marca (titulo "Profissional Apexy").
 */

export const runtime = "nodejs";
export const revalidate = 60;
export const alt = "Apexy — Perfil de Profissional";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

const SPECIALTY_LABEL: Record<string, string> = {
  nutricionista: "Nutricionista",
  personal_trainer: "Personal Trainer",
  medico: "Médico",
  psicologo: "Psicólogo",
  fisioterapeuta: "Fisioterapeuta",
};

interface Props {
  params: { slug: string };
}

export default async function Image({ params }: Props) {
  const { slug } = params;
  const supabase = await createClient();
  const doctor = await getListedDoctorBySlug(supabase, slug);

  // Fallback: doctor nao existe ou nao listado
  if (!doctor) {
    return renderOgTemplate({
      tag: "Profissional",
      title: "Profissional não encontrado",
      meta: [
        { text: "Marketplace de saúde verificado", emphasis: true },
        { text: "Encontre outro profissional", bulletColor: "teal" },
      ],
    });
  }

  // Especialidade + label PT-BR
  const specialty = doctor.specialty ?? "";
  const specialtyLabel = SPECIALTY_LABEL[specialty] ?? "Profissional";

  // Nome do profissional (titulo principal)
  const name = doctor.profile_name ?? "Profissional Apexy";

  // Cidade
  const city = doctor.public_city ?? null;

  // CRN/CREF/CRM
  const crn = doctor.crn ?? null;
  const crnLabel = crn
    ? specialty === "personal_trainer"
      ? `CREF ${crn}`
      : specialty === "medico"
        ? `CRM ${crn}`
        : `CRN ${crn}`
    : null;

  // Rating (best-effort — nao quebra OG se review summary falhar)
  let ratingText: string | null = null;
  try {
    const summary = await getDoctorReviewSummary(supabase, doctor.id);
    if (summary && summary.total > 0) {
      ratingText = `★ ${summary.average.toFixed(1)} (${summary.total})`;
    }
  } catch {
    // ignored — OG nao depende de rating
  }

  // Monta meta items
  const meta: OgMetaItem[] = [];

  // 1) Specialty (sempre presente, emphasis)
  meta.push({ text: specialtyLabel, emphasis: true });

  // 2) Cidade
  if (city) {
    meta.push({ text: city, bulletColor: "teal" });
  }

  // 3) Credencial (CRN/CREF/CRM)
  if (crnLabel) {
    meta.push({ text: crnLabel, bulletColor: "lime" });
  }

  // 4) Rating (se ha reviews)
  if (ratingText) {
    meta.push({ text: ratingText, bulletColor: "teal" });
  }

  return renderOgTemplate({
    tag: specialtyLabel,
    title: name,
    meta,
  });
}
