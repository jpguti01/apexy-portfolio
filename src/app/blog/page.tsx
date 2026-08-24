import type { Metadata } from "next";
import Link from "next/link";
import { listBlogPosts } from "@/lib/blog";
import { JsonLd } from "@/components/seo/json-ld";
import { schemaGraph, collectionPageSchema, breadcrumbsSchema } from "@/lib/seo/json-ld";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { NewsletterSignup } from "@/components/newsletter/NewsletterSignup";

const TITLE = "Blog Apexy — Saúde, Nutrição e Treino Baseado em Evidência";
const DESCRIPTION =
  "Artigos sobre nutrição, treino e saúde escritos pela equipe Apexy. Conteúdo baseado em evidência, sem dieta da moda nem promessa milagrosa.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/blog" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/blog", type: "website" },
};

export default function BlogIndexPage() {
  const posts = listBlogPosts();

  return (
    <div data-design="2.0" className="min-h-screen bg-app-bg text-text-primary font-body antialiased">
      <JsonLd
        data={schemaGraph([
          collectionPageSchema({
            title: TITLE,
            description: DESCRIPTION,
            url: "/blog",
            itemCount: posts.length,
          }),
          breadcrumbsSchema([
            { name: "Início", url: "/" },
            { name: "Blog", url: "/blog" },
          ]),
        ])}
      />

      <SiteHeader active="blog" />

      <main className="px-6 md:px-12 pt-32 pb-24">
        <header className="max-w-3xl mb-16">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] font-bold rounded-full px-2.5 py-1 bg-brand-primary-soft-15 text-brand-primary border border-brand-primary-soft-30 mb-6">
            Blog Apexy
          </span>
          <h1 className="font-syne text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.05] mb-6">
            Saúde sem firula,<br />
            <span className="text-brand-primary">baseada em evidência.</span>
          </h1>
          <p className="text-lg text-[var(--color-muted)] max-w-2xl">
            Artigos honestos sobre nutrição, treino e comportamento. Sem dieta milagrosa, sem promessa de 30 dias, sem suplemento de marca própria. Só o que funciona.
          </p>
        </header>

        {posts.length === 0 ? (
          <p className="text-[var(--color-muted)]">Nenhum artigo publicado no momento.</p>
        ) : (
          <div className="max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6">
            {posts.map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="block p-6 rounded-2xl bg-[var(--color-bg2)] border border-[var(--color-border)] hover:border-brand-primary-soft-30 transition-colors group"
              >
                <div className="flex items-center gap-2 mb-3 text-xs text-[var(--color-muted)]">
                  <time dateTime={post.date}>
                    {new Date(post.date).toLocaleDateString("pt-BR", {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    })}
                  </time>
                  <span>·</span>
                  <span>{post.readingTime} min de leitura</span>
                </div>
                <h2 className="font-syne text-xl md:text-2xl font-bold mb-2 group-hover:text-brand-primary transition-colors">
                  {post.title}
                </h2>
                <p className="text-sm text-[var(--color-muted)] leading-relaxed line-clamp-3">
                  {post.description}
                </p>
                {post.tags && post.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-4">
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
              </Link>
            ))}
          </div>
        )}

        {/* Newsletter capture — fim do index */}
        <section className="px-6 md:px-12 py-16 md:py-24 border-t border-[var(--color-border)] mt-16">
          <div className="max-w-2xl mx-auto">
            <NewsletterSignup
              variant="card"
              source="blog-index"
              title="Receba os novos posts no seu email"
              description="1 email por semana com novos artigos sobre saúde, treino e nutrição. Sem spam. Cancele com 1 clique."
            />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
