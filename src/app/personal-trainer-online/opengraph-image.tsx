import { renderOgTemplate, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/seo/og-template";

export const runtime = "nodejs";
export const revalidate = 60; // OG regenera a cada 1min — evita stale cache no Vercel
export const alt = "Apexy — Personal trainer online";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image() {
  return renderOgTemplate({
    tag: "Landing",
    title: "Personal trainer online, treino sério no seu ritmo",
    meta: [
      { text: "Personal trainers verificados (CREF ativo)", emphasis: true },
      { text: "Treino guiado em 3D", bulletColor: "teal" },
      { text: "PR detection automático", bulletColor: "lime" },
    ],
  });
}
