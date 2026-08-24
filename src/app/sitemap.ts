import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/seo/site";
import { ENGLISH_LONG_TAIL_PATHS, absoluteLanguageAlternatesFor, type SeoRouteKind } from "@/lib/seo/markets";
import { listBlogPosts } from "@/lib/blog";

const SPECIALTIES = [
  "nutricionista",
  "personal_trainer",
  "medico",
  "psicologo",
  "fisioterapeuta",
] as const;

/**
 * SEO landing pages (uma URL = uma intent de busca otimizada).
 * Adicione novas aqui quando criar uma nova /<keyword> page.
 */
const SEO_LANDING_PATHS = [
  "/nutricionista-online",
  "/personal-trainer-online",
  "/app-de-dieta",
  "/app-de-treino",
  "/nutricionista-emagrecimento",
] as const;

const STATIC_PATHS: Array<{ path: string; priority: number; freq: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never" }> = [
  { path: "/", priority: 1.0, freq: "weekly" },
  { path: "/sobre", priority: 0.9, freq: "monthly" },
  { path: "/contato", priority: 0.7, freq: "monthly" },
  { path: "/imprensa", priority: 0.6, freq: "monthly" },
  { path: "/para-profissionais", priority: 0.9, freq: "weekly" },
  { path: "/agentes", priority: 0.85, freq: "weekly" },
  { path: "/precos", priority: 0.85, freq: "monthly" },
  { path: "/academias", priority: 0.7, freq: "monthly" },
  { path: "/blog", priority: 0.8, freq: "weekly" },
];

const INTERNATIONAL_STATIC_PATHS: Array<{
  path: string;
  priority: number;
  freq: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  alternates: SeoRouteKind;
}> = [
  { path: "/en", priority: 0.95, freq: "weekly", alternates: "home" },
  { path: "/en/pricing", priority: 0.85, freq: "monthly", alternates: "pricing" },
  { path: "/en/online-nutritionist", priority: 0.85, freq: "weekly", alternates: "onlineNutritionist" },
  { path: "/en/meal-planner-app", priority: 0.85, freq: "weekly", alternates: "mealPlannerApp" },
  { path: "/en/workout-app", priority: 0.85, freq: "weekly", alternates: "workoutApp" },
  { path: "/en/personal-trainer-online", priority: 0.85, freq: "weekly", alternates: "personalTrainerOnline" },
];

const ENGLISH_LONG_TAIL_SITEMAP_PATHS: Array<{
  path: (typeof ENGLISH_LONG_TAIL_PATHS)[number];
  priority: number;
  freq: "weekly" | "monthly";
}> = ENGLISH_LONG_TAIL_PATHS.map((path) => ({
  path,
  priority: 0.78,
  freq: "weekly",
}));

const ALTERNATE_KIND_BY_PATH: Record<string, SeoRouteKind> = {
  "/": "home",
  "/precos": "pricing",
  "/nutricionista-online": "onlineNutritionist",
  "/app-de-dieta": "mealPlannerApp",
  "/app-de-treino": "workoutApp",
  "/personal-trainer-online": "personalTrainerOnline",
};

function alternatesForPath(path: string): { languages: Record<string, string> } | undefined {
  const kind = ALTERNATE_KIND_BY_PATH[path];
  return kind ? { languages: absoluteLanguageAlternatesFor(kind) } : undefined;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE_URL;
  const now = new Date();
  const supabase = await createClient();

  const { data: doctors } = await supabase
    .from("doctors_marketplace")
    .select("public_slug")
    .limit(5000);

  const doctorEntries: MetadataRoute.Sitemap = (doctors ?? [])
    .filter((d): d is { public_slug: string } => !!d.public_slug)
    .map((d) => ({
      url: `${base}/nutricionistas/${d.public_slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));

  const specialtyEntries: MetadataRoute.Sitemap = SPECIALTIES.map((s) => ({
    url: `${base}/nutricionistas?especialidade=${s}`,
    lastModified: now,
    changeFrequency: "daily" as const,
    priority: 0.7,
  }));

  const seoLandingEntries: MetadataRoute.Sitemap = SEO_LANDING_PATHS.map((p) => {
    const alternates = alternatesForPath(p);
    return {
      url: `${base}${p}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.85,
      ...(alternates ? { alternates } : {}),
    };
  });

  const staticEntries: MetadataRoute.Sitemap = STATIC_PATHS.map((s) => {
    const alternates = alternatesForPath(s.path);
    return {
      url: `${base}${s.path}`,
      lastModified: now,
      changeFrequency: s.freq,
      priority: s.priority,
      ...(alternates ? { alternates } : {}),
    };
  });

  const internationalStaticEntries: MetadataRoute.Sitemap = INTERNATIONAL_STATIC_PATHS.map((s) => ({
    url: `${base}${s.path}`,
    lastModified: now,
    changeFrequency: s.freq,
    priority: s.priority,
    alternates: { languages: absoluteLanguageAlternatesFor(s.alternates) },
  }));

  const englishLongTailEntries: MetadataRoute.Sitemap = ENGLISH_LONG_TAIL_SITEMAP_PATHS.map((s) => ({
    url: `${base}${s.path}`,
    lastModified: now,
    changeFrequency: s.freq,
    priority: s.priority,
  }));

  const blogEntries: MetadataRoute.Sitemap = listBlogPosts().map((post) => ({
    url: `${base}/blog/${post.slug}`,
    lastModified: new Date(post.date),
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [
    ...staticEntries,
    ...internationalStaticEntries,
    ...englishLongTailEntries,
    {
      url: `${base}/nutricionistas`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.95,
    },
    ...specialtyEntries,
    ...seoLandingEntries,
    ...blogEntries,
    ...doctorEntries,
  ];
}
