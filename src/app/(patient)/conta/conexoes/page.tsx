import Link from "next/link";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { requirePortal } from "@/lib/auth/require";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { asConnectClient } from "@/lib/connect/database-extensions";
import { ConnectedAppsClient } from "./_connected-apps-client";

export const dynamic = "force-dynamic";

export default async function ConnectedAppsPage() {
  const { profile } = await requirePortal("patient");
  const supabase = await createClient();
  const { data: patient } = await supabase
    .from("patients")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();

  const admin = asConnectClient(createAdminClient());
  const { data: consents } = patient
    ? await admin
        .from("connect_consents")
        .select(
          "id, status, scopes, consented_at, last_used_at, revoked_at, connect_apps(name, website_url, support_email, client_id)",
        )
        .eq("patient_id", patient.id)
        .order("consented_at", { ascending: false })
    : { data: [] };

  return (
    <main data-design="2.0" className="mx-auto max-w-3xl px-6 pb-28 pt-10 md:pt-16">
      <Link href="/conta" className="mb-8 inline-flex items-center gap-2 text-xs font-semibold text-text-muted hover:text-text-primary">
        <ArrowLeft size={14} /> Conta
      </Link>

      <div className="mb-8 flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-primary/10 text-brand-primary">
          <LockKeyhole size={19} />
        </div>
        <div>
          <h1 className="font-syne text-3xl font-extrabold text-text-primary md:text-4xl">Apps conectados</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
            Controle quais aplicativos, wearables, academias, sistemas financeiros ou parceiros podem enviar dados para a Apexy em seu nome.
          </p>
        </div>
      </div>

      <ConnectedAppsClient initialConsents={(consents ?? []) as never} />
    </main>
  );
}
