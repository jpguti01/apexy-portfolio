import { createClient } from "@/lib/supabase/server";
import { FeedbacksList } from "@/components/admin/feedbacks-list";
import { getDemoIds, pgInList } from "@/lib/admin/demo-filter";

type SearchParams = Promise<{ status?: string; category?: string }>;

export default async function FeedbacksAdminPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const statusFilter = (params.status ?? "new") as
    | "new"
    | "reviewed"
    | "archived"
    | "all";
  const categoryFilter = params.category ?? "all";

  const supabase = await createClient();
  const demo = await getDemoIds(supabase);
  const demoProfileList = pgInList(demo.profileIds);

  let query = supabase
    .from("feedbacks")
    .select(
      `
      id, rating, category, message, improvement, context, status,
      created_at, reviewed_at, user_id,
      profiles!feedbacks_profile_id_fkey (id, name, avatar_url, role)
    `
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (statusFilter !== "all") query = query.eq("status", statusFilter);
  if (categoryFilter !== "all") query = query.eq("category", categoryFilter);
  if (demoProfileList) query = query.not("profile_id", "in", demoProfileList);

  const { data: feedbacks, error } = await query;

  let countsQuery = supabase
    .from("feedbacks")
    .select("status", { count: "exact", head: false });
  if (demoProfileList) countsQuery = countsQuery.not("profile_id", "in", demoProfileList);
  const counts = await countsQuery;

  const statusCounts = {
    new: 0,
    reviewed: 0,
    archived: 0,
    total: counts.data?.length ?? 0,
  };
  counts.data?.forEach((row) => {
    if (row.status === "new") statusCounts.new++;
    else if (row.status === "reviewed") statusCounts.reviewed++;
    else if (row.status === "archived") statusCounts.archived++;
  });

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-text-primary">Feedbacks</h1>
        <p className="text-sm text-text-muted mt-1">
          {statusCounts.total} no total — {statusCounts.new} novos,{" "}
          {statusCounts.reviewed} revisados, {statusCounts.archived} arquivados
        </p>
      </div>

      {error ? (
        <div className="p-4 rounded-card bg-danger/10 border border-danger/30 text-sm text-danger">
          Erro ao carregar: {error.message}
        </div>
      ) : (
        <FeedbacksList
          feedbacks={feedbacks ?? []}
          currentStatus={statusFilter}
          currentCategory={categoryFilter}
        />
      )}
    </div>
  );
}
