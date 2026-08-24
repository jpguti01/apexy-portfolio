import { NextResponse } from "next/server";
import { listBlogPosts } from "@/lib/blog";
import { SITE_NAME, SITE_DESCRIPTION, absoluteUrl } from "@/lib/seo/site";

/**
 * RSS 2.0 feed do blog Apexy.
 *
 * URL: https://apexy.app/feed.xml
 *
 * Por que importa:
 *  - Readers de RSS (Feedly, Inoreader, NetNewsWire) descobrem novo
 *    conteudo automaticamente
 *  - Content aggregators (Medium, Substack, Apple News) indexam via feed
 *  - Algumas IAs/agentes usam RSS pra discover content
 *  - Google ainda valoriza sites com feed (signal de "site editorial ativo")
 *  - Email newsletters (Mailchimp RSS-to-email) automatizam digest
 *
 * Cacheado 1h via ISR (mesmo que sitemap + platform-stats).
 *
 * Formato: RSS 2.0 + Atom self-link (best practice de discoverability).
 */

export const runtime = "nodejs";
export const revalidate = 3600;

/**
 * Escapa caracteres XML perigosos (&, <, >, ", ').
 * RSS exige escape OU CDATA — escape e mais portavel.
 */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Formata data ISO pra RFC-822 (formato exigido pelo RSS 2.0).
 * Ex: "Wed, 27 May 2026 17:40:00 +0000"
 */
function toRfc822(dateStr: string): string {
  return new Date(dateStr + "T12:00:00Z").toUTCString();
}

export async function GET() {
  const posts = listBlogPosts(); // ja vem ordenado desc por data
  const feedUrl = absoluteUrl("/feed.xml");
  const blogUrl = absoluteUrl("/blog");

  const lastBuildDate = posts.length > 0
    ? toRfc822(posts[0].date)
    : new Date().toUTCString();

  const items = posts
    .map((post) => {
      const postUrl = absoluteUrl(`/blog/${post.slug}`);
      const pubDate = toRfc822(post.date);
      const author = escapeXml(post.author ?? "Equipe Apexy");
      const categories = (post.tags ?? [])
        .map((tag) => `      <category>${escapeXml(tag)}</category>`)
        .join("\n");

      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${postUrl}</link>
      <guid isPermaLink="true">${postUrl}</guid>
      <description>${escapeXml(post.description)}</description>
      <pubDate>${pubDate}</pubDate>
      <dc:creator>${author}</dc:creator>
${categories}
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
     xmlns:atom="http://www.w3.org/2005/Atom"
     xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeXml(SITE_NAME)} — Blog</title>
    <link>${blogUrl}</link>
    <atom:link href="${feedUrl}" rel="self" type="application/rss+xml" />
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>pt-BR</language>
    <copyright>© ${new Date().getFullYear()} ${escapeXml(SITE_NAME)}</copyright>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <generator>Apexy custom RSS generator</generator>
    <ttl>60</ttl>
${items}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
