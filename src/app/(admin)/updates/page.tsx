import { createClient } from "@/lib/supabase/server";
import { UpdatesManager } from "@/components/admin/updates-manager";

export default async function UpdatesAdminPage() {
  const supabase = await createClient();

  const { data: updates, error } = await supabase
    .from("app_updates")
    .select(
      "id, title, body, badge, cta_label, cta_href, audience, active, published_at, created_at, updated_at"
    )
    .order("published_at", { ascending: false })
    .limit(200);

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-text-primary">Novidades</h1>
        <p className="text-sm text-text-muted mt-1">
          Avisos que aparecem como pop-up para os usuários ao abrir o app.
        </p>
      </div>

      {error ? (
        <div className="p-4 rounded-card bg-danger/10 border border-danger/30 text-sm text-danger">
          Erro ao carregar: {error.message}
        </div>
      ) : (
        <UpdatesManager initial={updates ?? []} />
      )}
    </div>
  );
}
