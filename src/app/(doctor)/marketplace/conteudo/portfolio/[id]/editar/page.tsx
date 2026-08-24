import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import { getOwnPortfolioById } from "@/lib/doctor/portfolio";
import { PortfolioEditor } from "@/components/doctor/portfolio/portfolio-editor";

export const dynamic = "force-dynamic";

export default async function EditPortfolioPage({
  params,
}: { params: Promise<{ id: string }> }) {
  const { profile } = await requirePortal("doctor");
  const { id } = await params;

  const supabase = await createClient();
  const { data: doctor } = await supabase
    .from("doctors").select("id").eq("profile_id", profile.id).maybeSingle();
  if (!doctor) notFound();

  const item = await getOwnPortfolioById(supabase, doctor.id, id);
  if (!item) notFound();

  return (
    <div className="py-2">
      <PortfolioEditor
        itemId={item.id}
        initial={{
          title: item.title,
          description: item.description,
          before_url: item.before_url,
          after_url: item.after_url,
          duration_label: item.duration_label,
          consent_obtained: item.consent_obtained,
          status: item.status,
        }}
      />
    </div>
  );
}
