import { notFound } from "next/navigation";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import { getSession, listSessionMessages } from "@/lib/marketplace/tbyb";
import { SessionStatus } from "@/components/tbyb/session-status";
import { ReviewForm } from "./_components/review-form";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function LeadDetailPage({ params }: PageProps) {
  const t = await getTranslations("doctor.marketplace.lead_detail");
  const { id } = await params;
  const { profile } = await requirePortal("doctor");
  const supabase = await createClient();
  const { data: doctor } = await supabase
    .from("doctors")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (!doctor) notFound();

  const admin = createAdminClient();
  const session = await getSession(admin, id);
  if (!session || session.doctor_id !== doctor.id) notFound();

  const messages = await listSessionMessages(admin, id);

  const roleLabel = (role: string) => {
    if (role === "patient") return t("roles.patient");
    if (role === "apex") return t("roles.apex");
    return t("roles.system");
  };

  return (
    <div className="space-y-4">
      <Link href="/marketplace/leads" className="text-xs text-text-muted hover:text-text-primary">
        {t("back")}
      </Link>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Lead #{session.id.slice(0, 8)}</h2>
        <SessionStatus status={session.status} />
      </div>

      {session.summary && (
        <section className="apex-card p-4 border-l-2 border-brand-primary">
          <p className="text-[10px] uppercase tracking-wider text-brand-primary font-medium mb-2">
            {t("summary")}
          </p>
          <p className="text-sm whitespace-pre-line">{session.summary}</p>
        </section>
      )}

      <section>
        <h3 className="text-xs uppercase tracking-wider text-text-muted mb-2">
          {t("transcript", { count: messages.length })}
        </h3>
        <div className="space-y-2 max-h-96 overflow-y-auto apex-card p-4">
          {messages.map((m) => (
            <div key={m.id} className="text-xs">
              <span className="text-[10px] uppercase tracking-wider text-text-muted">
                {roleLabel(m.role)}:
              </span>
              <p className="mt-0.5 whitespace-pre-line text-text-primary">{m.content}</p>
            </div>
          ))}
        </div>
      </section>

      {session.status === "review" && <ReviewForm sessionId={session.id} />}
    </div>
  );
}
