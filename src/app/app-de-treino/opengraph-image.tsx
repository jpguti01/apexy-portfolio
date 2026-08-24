import { renderOgTemplate, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/seo/og-template";
import { getPlatformStats, formatStat } from "@/lib/seo/platform-stats";

export const runtime = "nodejs";
export const revalidate = 60; // OG regenera a cada 1min — evita stale cache no Vercel
export const alt = "Apexy — App de treino com personal trainer";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image() {
  const stats = await getPlatformStats();
  const exerciseCount = formatStat(stats.exerciseCount, "full");

  return renderOgTemplate({
    tag: "Landing",
    title: "App de treino com personal de verdade",
    meta: [
      { text: `${exerciseCount} exercícios em 3D`, emphasis: true },
      { text: "Registro de cargas + PR auto", bulletColor: "teal" },
      { text: "Personal CREF integrado", bulletColor: "lime" },
    ],
  });
}
