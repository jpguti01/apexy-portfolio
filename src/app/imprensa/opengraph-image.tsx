import { renderOgTemplate, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/seo/og-template";
import { getPlatformStats, formatStat } from "@/lib/seo/platform-stats";

export const runtime = "nodejs";
export const revalidate = 60; // OG regenera a cada 1min — evita stale cache no Vercel
export const alt = "Apexy Performance — Press Kit";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image() {
  const stats = await getPlatformStats();
  const foodCount = formatStat(stats.foodLibraryCount, "approximate");
  const exerciseCount = formatStat(stats.exerciseCount, "approximate");

  return renderOgTemplate({
    tag: "Press",
    title: "Press kit oficial Apexy Performance",
    meta: [
      { text: "Logos + screenshots + bio", emphasis: true },
      { text: `${foodCount} alimentos`, bulletColor: "teal" },
      { text: `${exerciseCount} exercícios 3D`, bulletColor: "lime" },
    ],
  });
}
