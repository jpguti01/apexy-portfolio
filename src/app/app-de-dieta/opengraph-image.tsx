import { renderOgTemplate, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/seo/og-template";
import { getPlatformStats, formatStat } from "@/lib/seo/platform-stats";

export const runtime = "nodejs";
export const revalidate = 60; // OG regenera a cada 1min — evita stale cache no Vercel
export const alt = "Apexy — App de dieta brasileiro";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image() {
  const stats = await getPlatformStats();
  const foodCount = formatStat(stats.foodLibraryCount, "full");

  return renderOgTemplate({
    tag: "Landing",
    title: "O app de dieta que fala português, entende você",
    meta: [
      { text: `${foodCount} alimentos brasileiros catalogados`, emphasis: true },
      { text: "Registro por voz em PT-BR", bulletColor: "teal" },
      { text: "Nutri CRN integrado", bulletColor: "lime" },
    ],
  });
}
