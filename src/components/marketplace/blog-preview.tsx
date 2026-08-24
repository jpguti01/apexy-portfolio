import Link from "next/link";
import type { BlogPostRow } from "@/lib/doctor/blog";

interface Props {
  posts: BlogPostRow[];
  doctorSlug: string;
  totalCount: number;
}

export function BlogPreview({ posts, doctorSlug, totalCount }: Props) {
  if (posts.length === 0) return null;
  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {posts.map((p) => (
          <li key={p.id}>
            <Link
              href={`/nutricionistas/${doctorSlug}/blog/${p.slug}`}
              className="apex-card p-3 flex gap-3 hover:border-[rgb(var(--color-primary-rgb)/0.4)] transition-colors group"
            >
              {p.cover_url && (

                <img src={p.cover_url} alt={p.title} className="w-16 h-16 object-cover rounded-input flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium group-hover:text-brand-primary transition-colors truncate">
                  {p.title}
                </p>
                {p.excerpt && (
                  <p className="text-xs text-text-muted mt-0.5 line-clamp-2">{p.excerpt}</p>
                )}
                {p.published_at && (
                  <p className="text-[10px] text-text-muted/70 mt-1">
                    {new Date(p.published_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}
                  </p>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {totalCount > posts.length && (
        <div className="text-center">
          <Link href={`/nutricionistas/${doctorSlug}/blog`} className="text-sm text-brand-primary underline">
            Ver todos os posts ({totalCount})
          </Link>
        </div>
      )}
    </div>
  );
}
