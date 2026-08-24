import { renderOgTemplate, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/seo/og-template";

export const runtime = "nodejs";
export const revalidate = 60; // OG regenera a cada 1min — evita stale cache no Vercel
export const alt = "Apexy Performance — Sobre";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image() {
  return renderOgTemplate({
    tag: "Sobre",
    title: "Construímos o que faltava pra saúde digital no Brasil",
    meta: [
      { text: "Plataforma de saúde, treino e nutrição", emphasis: true },
      { text: "Profissionais verificados", bulletColor: "teal" },
      { text: "Construída com transparência", bulletColor: "lime" },
    ],
  });
}
