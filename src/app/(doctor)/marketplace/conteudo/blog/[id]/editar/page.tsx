import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import { getOwnPostById } from "@/lib/doctor/blog";
import { PostEditor } from "@/components/doctor/blog/post-editor";

export const dynamic = "force-dynamic";

export default async function EditBlogPostPage({
  params,
}: { params: Promise<{ id: string }> }) {
  const { profile } = await requirePortal("doctor");
  const { id } = await params;

  const supabase = await createClient();
  const { data: doctor } = await supabase
    .from("doctors").select("id").eq("profile_id", profile.id).maybeSingle();
  if (!doctor) notFound();

  const post = await getOwnPostById(supabase, doctor.id, id);
  if (!post) notFound();

  return (
    <div className="max-w-6xl mx-auto py-2">
      <PostEditor
        postId={post.id}
        initial={{
          title: post.title,
          excerpt: post.excerpt,
          body_md: post.body_md,
          cover_url: post.cover_url,
          tags: post.tags,
          status: post.status,
        }}
      />
    </div>
  );
}
