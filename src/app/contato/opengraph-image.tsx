import { renderOgTemplate, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/seo/og-template";

export const runtime = "nodejs";
export const revalidate = 60; // OG regenera a cada 1min — evita stale cache no Vercel
export const alt = "Apexy Performance — Contato";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image() {
  return renderOgTemplate({
    tag: "Contato",
    title: "Vamos conversar",
    meta: [
      { text: "WhatsApp + email dedicados", emphasis: true },
      { text: "Parcerias", bulletColor: "teal" },
      { text: "Imprensa", bulletColor: "lime" },
      { text: "Segurança", bulletColor: "teal" },
    ],
  });
}
