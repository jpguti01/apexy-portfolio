import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getListedDoctorBySlug } from "@/lib/marketplace/queries";
import { listPublishedByDoctor } from "@/lib/doctor/blog";

export const dynamic = "force-dynamic";

export default async function DoctorBlogIndexPage({
  params,
}: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const doctor = await getListedDoctorBySlug(supabase, slug);
  if (!doctor) notFound();

  const posts = await listPublishedByDoctor(supabase, doctor.id, 50);

  return (
    <main className="min-h-screen bg-app-bg text-text-primary">
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <Link href={`/nutricionistas/${slug}`} className="inline-flex items-center gap-2 text-xs text-text-muted hover:text-text-primary">
          <ArrowLeft size={14} /> Voltar ao perfil
        </Link>
        <header>
          <h1 className="font-syne text-2xl font-extrabold">Posts de {doctor.profile_name}</h1>
          <p className="text-xs text-text-muted mt-1">{posts.length} post{posts.length === 1 ? "" : "s"}</p>
        </header>

        {posts.length === 0 ? (
          <div className="apex-card p-6 text-center text-sm text-text-muted">
            Sem posts publicados ainda.
          </div>
        ) : (
          <div className="grid gap-4">
            {posts.map((p) => (
              <Link
                key={p.id}
                href={`/nutricionistas/${slug}/blog/${p.slug}`}
                className="apex-card overflow-hidden hover:border-[rgb(var(--color-primary-rgb)/0.4)] transition-colors group"
              >
                {p.cover_url && (

                  <img src={p.cover_url} alt={p.title} className="w-full h-48 object-cover" />
                )}
                <div className="p-4 space-y-2">
                  <h2 className="font-syne text-lg font-extrabold group-hover:text-brand-primary transition-colors">{p.title}</h2>
                  {p.excerpt && (
                    <p className="text-sm text-text-muted line-clamp-2">{p.excerpt}</p>
                  )}
                  <div className="flex items-center gap-2 text-[10px] text-text-muted">
                    {p.published_at && (
                      <time dateTime={p.published_at}>
                        {new Date(p.published_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })}
                      </time>
                    )}
                    {p.tags.length > 0 && (
                      <>
                        <span>·</span>
                        <span>{p.tags.slice(0, 3).join(", ")}</span>
                      </>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
