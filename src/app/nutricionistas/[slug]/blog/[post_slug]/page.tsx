import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getListedDoctorBySlug } from "@/lib/marketplace/queries";
import { getPublishedBySlug, incrementViewCount } from "@/lib/doctor/blog";
import { setAttrCookie } from "@/lib/marketplace/attribution-server";
import { TrackPostView } from "@/components/marketplace/track-post-view";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string; post_slug: string }>;
  searchParams: Promise<{ utm_source?: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { slug, post_slug } = await params;
  const supabase = await createClient();
  const doctor = await getListedDoctorBySlug(supabase, slug);
  if (!doctor) return {};
  const post = await getPublishedBySlug(supabase, doctor.id, post_slug);
  if (!post) return {};
  return {
    title: `${post.title} — ${doctor.profile_name}`,
    description: post.excerpt ?? undefined,
    openGraph: {
      title: post.title,
      description: post.excerpt ?? undefined,
      images: post.cover_url ? [post.cover_url] : undefined,
      type: "article",
    },
  };
}

export default async function DoctorBlogPostPage({ params, searchParams }: PageProps) {
  const { slug, post_slug } = await params;
  const sp = await searchParams;
  const hasUtm = !!sp.utm_source;
  const supabase = await createClient();
  const doctor = await getListedDoctorBySlug(supabase, slug);
  if (!doctor) notFound();

  const post = await getPublishedBySlug(supabase, doctor.id, post_slug);
  if (!post) notFound();

  // best-effort view increment
  const admin = createAdminClient();
  void incrementViewCount(admin, post.id);

  // Atribuição last-touch: cookie 30d sobrescrito a cada view de post atribuível.
  await setAttrCookie({
    kind: "blog",
    id: post.id,
    doctor_id: doctor.id,
    source: hasUtm ? "utm" : "cookie",
  });

  return (
    <main className="min-h-screen bg-app-bg text-text-primary pb-12">
      <TrackPostView contentKind="blog" contentId={post.id} doctorId={doctor.id} />
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <Link
          href={`/nutricionistas/${slug}/blog`}
          className="inline-flex items-center gap-2 text-xs text-text-muted hover:text-text-primary"
        >
          <ArrowLeft size={14} /> Posts de {doctor.profile_name}
        </Link>

        <article className="space-y-6">
          {post.cover_url && (
            <div className="rounded-card overflow-hidden">
              { }
              <img src={post.cover_url} alt={post.title} className="w-full max-h-96 object-cover" />
            </div>
          )}

          <header className="space-y-3">
            <h1 className="font-syne text-3xl font-extrabold leading-tight">{post.title}</h1>
            <div className="flex items-center gap-2 text-[11px] text-text-muted">
              <Link href={`/nutricionistas/${slug}`} className="hover:text-text-primary">
                {doctor.profile_name}
              </Link>
              {post.published_at && (
                <>
                  <span>·</span>
                  <time dateTime={post.published_at}>
                    {new Date(post.published_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })}
                  </time>
                </>
              )}
            </div>
            {post.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {post.tags.map((t) => (
                  <span key={t} className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/5 text-text-muted border border-white/10">
                    {t}
                  </span>
                ))}
              </div>
            )}
          </header>

          <div className="prose prose-invert prose-sm md:prose-base max-w-none">
            <ReactMarkdown>{post.body_md}</ReactMarkdown>
          </div>
        </article>
      </div>
    </main>
  );
}
