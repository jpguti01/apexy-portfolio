import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { getBlogPost, listBlogSlugs } from "@/lib/blog";
import { JsonLd } from "@/components/seo/json-ld";
import { schemaGraph, articleSchema, breadcrumbsSchema } from "@/lib/seo/json-ld";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { NewsletterSignup } from "@/components/newsletter/NewsletterSignup";

type Params = Promise<{ slug: string }>;

export async function generateStaticParams() {
  return listBlogSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return { title: "Post não encontrado | Apexy" };

  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      title: post.title,
      description: post.description,
      url: `/blog/${slug}`,
      type: "article",
      publishedTime: post.date,
      authors: post.author ? [post.author] : undefined,
      ...(post.coverImage && { images: [{ url: post.coverImage }] }),
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.description },
  };
}

export default async function BlogPostPage({ params }: { params: Params }) {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) notFound();

  return (
    <div data-design="2.0" className="min-h-screen bg-app-bg text-text-primary font-body antialiased">
      <JsonLd
        data={schemaGraph([
          articleSchema({
            title: post.title,
            description: post.description,
            url: `/blog/${slug}`,
            image: post.coverImage,
            datePublished: post.date,
            authorName: post.author,
          }),
          breadcrumbsSchema([
            { name: "Início", url: "/" },
            { name: "Blog", url: "/blog" },
            { name: post.title, url: `/blog/${slug}` },
          ]),
        ])}
      />

      <SiteHeader active="blog" />

      <main className="px-6 md:px-12 pt-32 pb-24">
        <article className="max-w-3xl mx-auto">
          <header className="mb-12">
            <div className="text-sm text-[var(--color-muted)] mb-4 flex items-center gap-2">
              <Link href="/blog" className="hover:text-[var(--color-text)] transition-colors">
                ← Blog
              </Link>
            </div>
            <div className="flex items-center gap-2 mb-4 text-xs text-[var(--color-muted)]">
              <time dateTime={post.date}>
                {new Date(post.date).toLocaleDateString("pt-BR", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </time>
              <span>·</span>
              <span>{post.readingTime} min de leitura</span>
              {post.author && (
                <>
                  <span>·</span>
                  <span>{post.author}</span>
                </>
              )}
            </div>
            <h1 className="font-syne text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.05] mb-6">
              {post.title}
            </h1>
            <p className="text-lg md:text-xl text-[var(--color-muted)] leading-relaxed">
              {post.description}
            </p>
            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-6">
                {post.tags.map((t) => (
                  <span
                    key={t}
                    className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-primary-soft-10 text-brand-primary"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}
          </header>

          <div className="blog-body">
            <ReactMarkdown>{post.body}</ReactMarkdown>
          </div>

          <footer className="mt-16 pt-8 border-t border-[var(--color-border)] space-y-10">
            <div>
              <Link
                href="/nutricionistas"
                className="inline-flex items-center px-6 py-3 rounded-full bg-brand-primary text-[var(--color-on-primary)] font-semibold text-sm hover:opacity-90 transition"
              >
                Conhecer profissionais Apexy →
              </Link>
            </div>

            <NewsletterSignup
              variant="card"
              source={`blog-post:${post.slug}`}
              title="Gostou? Recebe mais."
              description="1 email por semana com conteúdo prático sobre saúde, treino e nutrição. Sem spam, sem venda. Cancele com 1 clique."
            />
          </footer>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
