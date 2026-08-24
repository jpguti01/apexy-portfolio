import {
  Award,
  BadgeCheck,
  Flame,
  Gem,
  Handshake,
  Instagram,
  Medal,
  Star,
  Target,
  Trophy,
  ExternalLink,
  type LucideIcon,
} from "lucide-react";
import { gradientFromSlug } from "@/lib/marketplace/cover-gradient";
import { TrustTierBadge } from "@/components/trust/trust-tier-badge";
import { ApexyIconBadge, apexyIconToneFromRgb } from "@/components/brand/apexy-icon-badge";
import type { Tier } from "@/lib/trust/types";
import { buildInstagramProfileHref, normalizeInstagramProfileHandle } from "@/lib/social/instagram-profile";

interface Props {
  slug: string;
  name: string;
  specialtyLabel: string;
  crn: string | null;
  tagline: string | null;
  city: string | null;
  consultationMode: "online" | "presencial" | "both";
  photoUrl: string | null;
  coverImageUrl: string | null;
  yearsExperience: number | null;
  totalPatients: number | null;
  instagramHandle: string | null;
  tags: Array<{ slug: string; label: string; emoji: string | null }>;
  reviewSummary: { average: number; total: number } | null;
  trustTier?: Tier;
  /** Apex Rewards — doctor resgatou badge_top_nutri (3.000 pts). Permanente. */
  topNutriBadge?: boolean;
  /** Apex Rewards — proof de engajamento (Top X%). Renderizado abaixo da especialidade. */
  rewardsProof?: { badgeText: string | null; rgb: string } | null;
  /** Apex Rewards — achievements públicos (consultations, milestones). Limitado a 3. */
  publicAchievements?: { kind: string; title: string; rgb: string }[];
}

const MODE_LABEL: Record<Props["consultationMode"], string> = {
  online: "Online",
  presencial: "Presencial",
  both: "Online e presencial",
};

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

export function ProfileHero({
  slug, name, specialtyLabel, crn, tagline, city, consultationMode,
  photoUrl, coverImageUrl, yearsExperience, totalPatients, instagramHandle, tags,
  reviewSummary, trustTier, topNutriBadge, rewardsProof, publicAchievements,
}: Props) {
  const coverStyle = coverImageUrl
    ? { backgroundImage: `url(${coverImageUrl})` }
    : { backgroundImage: gradientFromSlug(slug) };
  const publicInstagramHandle = normalizeInstagramProfileHandle(instagramHandle);
  const publicInstagramHref = buildInstagramProfileHref(publicInstagramHandle);

  return (
    <header data-design="2.0" className="relative">
      {/* Cover block — full-bleed gradient or uploaded image. */}
      <div
        className="h-[180px] md:h-[260px] w-full bg-cover bg-center"
        style={coverStyle}
        aria-hidden="true"
      />

      <div className="px-4 max-w-3xl mx-auto -mt-16 md:-mt-20 relative z-10">
        {/* Avatar floating over the cover edge. */}
        <div className="size-28 md:size-32 rounded-full bg-[var(--color-bg2)] border-[3px] border-white/90 overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.4)]">
          {photoUrl ? (

            <img src={photoUrl} alt={name} className="size-full object-cover" />
          ) : (
            <div className="size-full grid place-items-center text-3xl font-syne font-extrabold text-text-muted">
              {name.charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        {/* Name + identifiers — bigger, more prominent. */}
        <div className="mt-5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-syne text-3xl md:text-[42px] font-extrabold leading-[1.05] text-text-primary">
              {name}
            </h1>
            {trustTier && trustTier !== "unranked" && (
              <TrustTierBadge tier={trustTier} size="md" />
            )}
            {topNutriBadge && (
              <span
                className="inline-flex items-center gap-1 text-[10px] uppercase tracking-widest font-bold rounded-full px-2.5 py-1 border"
                style={{
                  background: "linear-gradient(135deg, rgb(234 179 8 / 0.2), rgb(234 179 8 / 0.08))",
                  borderColor: "rgb(234 179 8 / 0.45)",
                  color: "rgb(234 179 8)",
                }}
                title="Profissional Top Nutricionista — selo conquistado por engajamento na plataforma."
              >
                <Award size={11} strokeWidth={2.5} />
                Top Nutri
              </span>
            )}
          </div>
          <p className="text-text-muted text-sm mt-1.5">
            {specialtyLabel}
            {city && ` · ${city}`}
            {crn && ` · ${crn}`}
          </p>
          {rewardsProof?.badgeText && !topNutriBadge && (
            <p
              className="inline-flex items-center gap-1 text-[11px] font-semibold mt-2"
              style={{ color: `rgb(${rewardsProof.rgb})` }}
            >
              <Award size={11} strokeWidth={2.5} />
              {rewardsProof.badgeText}
            </p>
          )}

          {publicAchievements && publicAchievements.length > 0 && (
            <div className="flex items-center gap-1.5 mt-2 flex-wrap">
              {publicAchievements.map((a) => {
                const Icon = ACHIEVEMENT_ICON_BY_KIND[a.kind] ?? Award;
                return (
                  <span
                    key={a.kind}
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium rounded-full px-2 py-0.5 border"
                    style={{
                      background: `rgb(${a.rgb} / 0.1)`,
                      borderColor: `rgb(${a.rgb} / 0.3)`,
                      color: `rgb(${a.rgb})`,
                    }}
                    title={`Conquista Apex: ${a.title}`}
                  >
                    <ApexyIconBadge
                      icon={Icon}
                      rgb={a.rgb}
                      tone={apexyIconToneFromRgb(a.rgb)}
                      size="xs"
                      active
                    />
                    {a.title}
                  </span>
                );
              })}
            </div>
          )}
          {tagline && (
            <p className="text-text-primary/85 text-base mt-3 font-medium leading-snug max-w-xl">
              &ldquo;{tagline}&rdquo;
            </p>
          )}
        </div>

        {/* Stats row — big product-font numbers like the prototype. */}
        {(yearsExperience != null || totalPatients != null || (reviewSummary && reviewSummary.total >= 3)) && (
          <div className="grid grid-cols-3 gap-4 mt-6 pb-6 border-b border-[var(--color-border)]">
            {totalPatients != null && (
              <div>
                <p className="label-uppercase font-syne text-[10px] font-bold text-text-muted">Pacientes</p>
                <p className="font-syne text-2xl md:text-3xl font-extrabold text-text-primary mt-1">
                  {totalPatients}+
                </p>
              </div>
            )}
            {reviewSummary && reviewSummary.total >= 3 && (
              <div>
                <p className="label-uppercase font-syne text-[10px] font-bold text-text-muted">NPS</p>
                <p className="font-syne text-2xl md:text-3xl font-extrabold text-text-primary mt-1">
                  {reviewSummary.average.toFixed(1).replace(".", ",")}
                  <span className="text-base text-text-muted font-bold"> /5</span>
                </p>
              </div>
            )}
            {yearsExperience != null && (
              <div>
                <p className="label-uppercase font-syne text-[10px] font-bold text-text-muted">Anos</p>
                <p className="font-syne text-2xl md:text-3xl font-extrabold text-text-primary mt-1">
                  {yearsExperience}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Mode + tags */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center text-[11px] font-medium uppercase tracking-[0.06em] rounded-full bg-brand-primary-soft-10 text-brand-primary px-2.5 py-1">
            {MODE_LABEL[consultationMode]}
          </span>
          {tags.map((t) => (
            <span
              key={t.slug}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--material-control)] border border-[var(--color-border)] px-2.5 py-1 text-[11px] text-text-muted uppercase tracking-[0.04em]"
            >
              <span className="size-1.5 rounded-full bg-brand-primary/60 shadow-[0_0_8px_var(--color-primary)]" aria-hidden />
              <span>{t.label}</span>
            </span>
          ))}
        </div>

        {publicInstagramHandle && publicInstagramHref && (
          <a
            href={publicInstagramHref}
            target="_blank"
            rel="noreferrer"
            title={`Abrir Instagram: @${publicInstagramHandle}`}
            aria-label={`Abrir perfil no Instagram de ${name}`}
            className="group mt-3 inline-flex items-center gap-2 rounded-full border border-[#e1306c]/40 bg-[#e1306c]/10 px-3 py-1.5 text-xs font-semibold text-text-primary shadow-[0_0_18px_rgba(225,48,108,0.12)] transition-[transform,border-color,background-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:border-[#e1306c]/70 hover:bg-[#e1306c]/15 hover:shadow-[0_0_22px_rgba(225,48,108,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e1306c]/55"
          >
            <Instagram size={14} strokeWidth={2.4} className="text-[#e1306c]" aria-hidden />
            <span>Instagram</span>
            <span className="text-text-muted">@{publicInstagramHandle}</span>
            <ExternalLink size={11} className="text-text-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
          </a>
        )}
      </div>
    </header>
  );
}
