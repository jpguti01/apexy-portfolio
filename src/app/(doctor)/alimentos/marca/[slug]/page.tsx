import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Globe, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import { getCurrentDoctorTier, hasAtLeastTier } from "@/lib/tiers";
import { getAllowedPrescriptionTabs } from "@/lib/doctor/prescription-access";
import { brandSlug, brandFaviconUrl, brandLocalLogoUrl, brandDomain } from "@/lib/food-library/brand-domains";
import { BrandPageProductCard } from "@/components/doctor/brand-page-product-card";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function BrandPage({ params }: Props) {
  const { slug } = await params;
  const { profile } = await requirePortal("doctor");
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id, specialty")
    .eq("profile_id", profile.id)
    .maybeSingle();

  if (!getAllowedPrescriptionTabs(doctor?.specialty ?? null).includes("nutrition")) {
    notFound();
  }

  const tier = await getCurrentDoctorTier(supabase);
  const hasPro = hasAtLeastTier(tier, "pro");

  // Fetch all visible (not in quarantine) items, then filter by slug client-side.
  // Brand names variam em casing/acentos no DB; brandSlug() normaliza ambos.
  let query = supabase
    .from("food_library")
    .select("*")
    .not("brand", "is", null)
    .eq("needs_review", false)
    .order("name", { ascending: true })
    .range(0, 9999);
  if (!hasPro) {
    query = query.eq("required_tier", "free");
  }
  const { data: foods } = await query;

  const matching = (foods ?? []).filter((f) => f.brand && brandSlug(f.brand) === slug);
  if (matching.length === 0) notFound();

  // Use o brand exato mais comum (caso tenha variantes "Nestlé"/"NESTLE")
  const brandCounts: Record<string, number> = {};
  for (const f of matching) brandCounts[f.brand!] = (brandCounts[f.brand!] ?? 0) + 1;
  const canonicalBrand = Object.entries(brandCounts)
    .sort((a, b) => b[1] - a[1])[0][0];

  // Stats agregados
  const totalSkus = matching.length;
  const withImage = matching.filter((f) => f.image_url).length;
  const avgKcal = Math.round(
    matching.reduce((s, f) => s + Number(f.calories), 0) / matching.length
  );
  const avgProtein = +(
    matching.reduce((s, f) => s + Number(f.protein_g), 0) / matching.length
  ).toFixed(1);

  // Categoria predominante
  const catCounts: Record<string, number> = {};
  for (const f of matching) {
    if (f.category) catCounts[f.category] = (catCounts[f.category] ?? 0) + 1;
  }
  const topCategories = Object.entries(catCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  const localLogo = brandLocalLogoUrl(canonicalBrand);
  const favicon = brandFaviconUrl(canonicalBrand, 128);
  const heroLogo = localLogo || favicon;
  const domain = brandDomain(canonicalBrand);

  return (
    <div data-design="2.0" className="max-w-6xl mx-auto space-y-6">
      <Link
        href="/alimentos"
        className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-text-primary transition-colors"
      >
        <ArrowLeft size={13} />
        Voltar para Alimentos
      </Link>

      {/* Hero */}
      <section
        className="rounded-card border border-[var(--color-border)] p-6 md:p-8 relative overflow-hidden"
        style={{ background: "var(--color-bg2)" }}
      >
        <div className="flex items-start gap-5 flex-wrap">
          {heroLogo ? (
            <div
              className="w-20 h-20 md:w-24 md:h-24 rounded-card flex items-center justify-center flex-shrink-0 overflow-hidden bg-background border border-[var(--color-border)]"
            >
              { }
              <img
                src={heroLogo}
                alt={`Logo ${canonicalBrand}`}
                width={96}
                height={96}
                className="max-w-full max-h-full object-contain p-2"
              />
            </div>
          ) : (
            <div
              className="w-20 h-20 md:w-24 md:h-24 rounded-card flex items-center justify-center flex-shrink-0 bg-background border border-[var(--color-border)] text-3xl font-syne font-bold text-text-primary"
              aria-hidden
            >
              {canonicalBrand[0]?.toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1
              className="text-3xl md:text-4xl font-syne font-bold text-text-primary leading-tight"
              style={{ letterSpacing: "-0.02em" }}
            >
              {canonicalBrand}
            </h1>
            {domain && (
              <a
                href={`https://${domain}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-text-muted hover:text-text-primary transition-colors mt-1"
              >
                <Globe size={11} />
                {domain}
              </a>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
              <Stat label="Produtos" value={totalSkus} />
              <Stat label="Com foto" value={`${Math.round((withImage / totalSkus) * 100)}%`} />
              <Stat label="kcal médio" value={avgKcal} hint="por 100g" />
              <Stat label="Proteína média" value={`${avgProtein}g`} hint="por 100g" />
            </div>
          </div>
        </div>

        {topCategories.length > 0 && (
          <div className="mt-6 pt-5 border-t border-[var(--color-border)]">
            <p className="text-[10px] uppercase tracking-widest text-text-muted/70 mb-2">
              Categorias dominantes
            </p>
            <div className="flex flex-wrap gap-2">
              {topCategories.map(([cat, n]) => (
                <span
                  key={cat}
                  className="inline-flex items-center gap-1.5 text-[11px] text-text-muted bg-background border border-[var(--color-border)] rounded-full px-2.5 py-1"
                >
                  {cat}
                  <span className="text-[10px] text-text-muted/60">{n}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Lista de produtos */}
      <section>
        <header className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-text-primary">
            Catálogo {canonicalBrand}
          </h2>
          <span className="text-[11px] text-text-muted">
            {totalSkus} {totalSkus === 1 ? "produto" : "produtos"}
          </span>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {matching.map((f) => (
            <BrandPageProductCard
              key={f.id}
              food={f}
              hasPro={hasPro}
            />
          ))}
        </div>

        {!hasPro && matching.some((f) => f.required_tier !== "free") && (
          <div className="mt-6 rounded-card border border-[#EAB308]/20 bg-[#EAB308]/5 px-4 py-3 flex items-center gap-3 text-xs text-text-muted">
            <Lock size={14} className="text-[#EAB308] flex-shrink-0" />
            <span>
              Alguns produtos desta marca exigem plano Pro.{" "}
              <Link href="/preferencias/plano" className="text-[#EAB308] hover:underline">
                Ver planos →
              </Link>
            </span>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div>
      <p
        className="text-xl md:text-2xl font-syne font-bold text-text-primary tabular-nums"
        style={{ letterSpacing: "-0.01em" }}
      >
        {value}
      </p>
      <p className="text-[10px] uppercase tracking-widest text-text-muted/70 mt-0.5">{label}</p>
      {hint && <p className="text-[10px] text-text-muted/50 mt-0.5">{hint}</p>}
    </div>
  );
}
