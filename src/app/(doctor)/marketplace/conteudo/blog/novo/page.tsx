import { requirePortal } from "@/lib/auth/require";
import { PostEditor } from "@/components/doctor/blog/post-editor";
import { getTranslations } from "next-intl/server";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ topic?: string; angle?: string; source?: string }>;
}

export default async function NewBlogPostPage({ searchParams }: PageProps) {
  await requirePortal("doctor");
  const t = await getTranslations("doctor.marketplace.new_content");
  const params = await searchParams;
  const topic = cleanParam(params.topic);
  const angle = cleanParam(params.angle);
  const source = cleanParam(params.source);
  const initial = topic || angle
    ? {
        title: topic || t("blog.default_title"),
        excerpt: angle || null,
        body_md: [
          topic ? `# ${topic}` : null,
          angle,
          source ? t("source_line", { source }) : null,
        ].filter(Boolean).join("\n\n"),
        cover_url: null,
        tags: source ? [source] : [],
        status: "draft" as const,
      }
    : undefined;

  return (
    <div className="max-w-6xl mx-auto py-2">
      <PostEditor initial={initial} />
    </div>
  );
}

function cleanParam(value: string | undefined): string {
  return (value ?? "").trim().slice(0, 240);
}
