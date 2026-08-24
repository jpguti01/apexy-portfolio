import { renderOgTemplate, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/seo/og-template";

export const runtime = "nodejs";
export const revalidate = 60; // OG regenera a cada 1min — evita stale cache no Vercel
export const alt = "Apexy — Nutricionista para emagrecimento";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image() {
  return renderOgTemplate({
    tag: "Landing",
    title: "Emagrecer de verdade, sem dieta da moda",
    meta: [
      { text: "Plano individual com nutricionista CRN", emphasis: true },
      { text: "Acompanhamento contínuo no app", bulletColor: "teal" },
      { text: "Sem promessa de 30 dias", bulletColor: "lime" },
    ],
  });
}
