import { renderOgTemplate, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/seo/og-template";

export const runtime = "nodejs";
export const revalidate = 60;
export const alt = "Apexy — Preços";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image() {
  return renderOgTemplate({
    tag: "Preços",
    title: "Sem letra miúda. Sem fidelidade.",
    meta: [
      { text: "Grátis pra paciente", emphasis: true },
      { text: "Pro R$ 79", bulletColor: "teal" },
      { text: "Master R$ 199", bulletColor: "lime" },
    ],
  });
}
