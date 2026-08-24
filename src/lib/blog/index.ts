/**
 * Blog institucional file-system based.
 *
 * Artigos vivem em `src/content/blog/*.md` (gitchecked). Cada arquivo tem
 * frontmatter com slug derivado do filename. Carregamento eh server-only
 * (fs em Node runtime) — chamado dentro de Server Components de
 * `/blog/page.tsx` e `/blog/[slug]/page.tsx`.
 *
 * Pra adicionar artigo: cria `src/content/blog/<slug>.md` com frontmatter:
 *
 *   ---
 *   title: "Titulo do post"
 *   description: "Meta description (140-160 chars)"
 *   date: 2026-05-25
 *   author: "Nome do autor"
 *   coverImage: "/blog/<slug>-cover.jpg" (opcional)
 *   tags: [nutricao, treino, saude]
 *   ---
 *
 *   Conteudo em markdown padrao.
 */

import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const BLOG_DIR = path.join(process.cwd(), "src", "content", "blog");

export type BlogFrontmatter = {
  title: string;
  description: string;
  date: string;
  author?: string;
  coverImage?: string;
  tags?: string[];
};

export type BlogPost = BlogFrontmatter & {
  slug: string;
  body: string;
  /** Tempo de leitura estimado em minutos. */
  readingTime: number;
};

function readPostFile(filename: string): BlogPost | null {
  const filepath = path.join(BLOG_DIR, filename);
  if (!fs.existsSync(filepath)) return null;
  const raw = fs.readFileSync(filepath, "utf8");
  const { data, content } = matter(raw);
  if (!data.title || !data.date) return null;

  const slug = filename.replace(/\.md$/, "");
  const words = content.trim().split(/\s+/).length;
  const readingTime = Math.max(1, Math.round(words / 220));

  return {
    slug,
    title: String(data.title),
    description: String(data.description ?? ""),
    date: String(data.date),
    author: data.author ? String(data.author) : undefined,
    coverImage: data.coverImage ? String(data.coverImage) : undefined,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : undefined,
    body: content,
    readingTime,
  };
}

export function listBlogPosts(): BlogPost[] {
  if (!fs.existsSync(BLOG_DIR)) return [];
  return fs
    .readdirSync(BLOG_DIR)
    .filter((f) => f.endsWith(".md"))
    .map(readPostFile)
    .filter((p): p is BlogPost => p !== null)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getBlogPost(slug: string): BlogPost | null {
  return readPostFile(`${slug}.md`);
}

export function listBlogSlugs(): string[] {
  if (!fs.existsSync(BLOG_DIR)) return [];
  return fs
    .readdirSync(BLOG_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.replace(/\.md$/, ""));
}
