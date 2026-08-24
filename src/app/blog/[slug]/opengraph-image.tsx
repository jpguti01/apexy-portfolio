import { getBlogPost } from "@/lib/blog";
import { renderOgTemplate, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/seo/og-template";
import type { OgMetaItem } from "@/lib/seo/og-template";

/**
 * Open Graph image dinamica por blog post.
 * Renderiza via helper compartilhado renderOgTemplate.
 *
 * URL gerada automaticamente por Next.js:
 *   https://apexy.app/blog/<slug>/opengraph-image
 *
 * Preview no compartilhamento (WhatsApp, LinkedIn, X) mostra titulo do
 * post + autor + data + reading time em vez de OG generica.
 */

export const runtime = "nodejs";
export const alt = "Apexy Performance — Blog";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: { slug: string } }) {
  const post = getBlogPost(params.slug);

  const title = post?.title ?? "Apexy Performance — Blog";
  const date = post?.date
    ? new Date(post.date).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "";
  const author = post?.author ?? "Equipe Apexy";
  const readingTime = post?.readingTime ?? null;

  const meta: OgMetaItem[] = [
    { text: author, emphasis: true },
  ];
  if (date) meta.push({ text: date, bulletColor: "teal" });
  if (readingTime != null) {
    meta.push({ text: `${readingTime} min de leitura`, bulletColor: "teal" });
  }

  return renderOgTemplate({
    tag: "Blog",
    title,
    meta,
  });
}
