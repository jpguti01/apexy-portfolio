import { renderOgTemplate, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/seo/og-template";

export const runtime = "nodejs";
export const revalidate = 60; // OG regenera a cada 1min — evita stale cache no Vercel
export const alt = "Apexy — Nutricionista online";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image() {
  return renderOgTemplate({
    tag: "Landing",
    title: "Consulta com nutricionista online, sem complicação",
    meta: [
      { text: "Profissionais verificados (CRN ativo)", emphasis: true },
      { text: "Online via vídeo", bulletColor: "teal" },
      { text: "Pagamento via PIX", bulletColor: "lime" },
    ],
  });
}
