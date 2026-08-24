import Link from "next/link";
import { ArrowLeft, Code2, FileText } from "lucide-react";
import { requireUser } from "@/lib/auth/require";
import { createAdminClient } from "@/lib/supabase/server";
import { asConnectClient } from "@/lib/connect/database-extensions";
import { ConnectConsole } from "@/app/(doctor)/preferencias/plataforma/connect/_connect-console";

export const dynamic = "force-dynamic";

export default async function ConnectAppsPage() {
  const { profile } = await requireUser();
  const admin = asConnectClient(createAdminClient());

  const { data: apps } = await admin
    .from("connect_apps")
    .select(
      "id, name, description, website_url, support_email, client_id, client_secret_prefix, allowed_scopes, status, production_enabled, created_at, revoked_at, connect_app_redirect_uris(id, redirect_uri)",
    )
    .eq("owner_profile_id", profile.id)
    .order("created_at", { ascending: false });

  const appIds = (apps ?? []).map((app: { id: string }) => app.id);
  const stats = await getConnectStats(admin, profile.id, appIds);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://apexy.app";
  const backHref = profile.role === "patient" ? "/hoje" : profile.role === "admin" ? "/crm" : "/dashboard";

  return (
    <main data-design="2.0" className="mx-auto max-w-6xl px-6 pb-28 pt-10 text-text-primary md:pt-16">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <Link href={backHref} className="mb-5 inline-flex items-center gap-2 text-xs font-semibold text-text-muted hover:text-text-primary">
            <ArrowLeft size={14} /> Voltar
          </Link>
          <div className="flex items-start gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-primary/10 text-brand-primary">
              <Code2 size={19} />
            </div>
            <div>
              <p className="label-eyebrow text-brand-primary">Developer console</p>
              <h1 className="mt-1 font-syne text-3xl font-extrabold md:text-4xl">Apexy Connect</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
                Crie apps sandbox para conectar wearables, academias, ERPs, CRMs, automacoes e produtos parceiros com OAuth e consentimento do usuario.
              </p>
            </div>
          </div>
        </div>
        <Link
          href="/docs/apexy-connect-v1"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-input border px-4 text-xs font-semibold text-text-primary"
          style={{ borderColor: "var(--color-border)" }}
        >
          <FileText size={14} /> Documentacao
        </Link>
      </div>

      <ConnectConsole initialApps={(apps ?? []) as never} siteUrl={siteUrl} stats={stats} />
    </main>
  );
}

async function getConnectStats(
  admin: ReturnType<typeof asConnectClient>,
  ownerProfileId: string,
  appIds: string[],
) {
  if (appIds.length === 0) {
    return {
      apps: 0,
      activeConsents: 0,
      activities: 0,
      biometrics: 0,
      sleep: 0,
      finance: 0,
      management: 0,
    };
  }

  const [
    appsRes,
    consentsRes,
    activitiesRes,
    biometricsRes,
    sleepRes,
    financeRes,
    managementRes,
  ] = await Promise.all([
    admin.from("connect_apps").select("id", { count: "exact", head: true }).eq("owner_profile_id", ownerProfileId).is("revoked_at", null),
    admin.from("connect_consents").select("id", { count: "exact", head: true }).in("app_id", appIds).eq("status", "active"),
    admin.from("connect_activity_records").select("id", { count: "exact", head: true }).in("app_id", appIds),
    admin.from("connect_biometric_records").select("id", { count: "exact", head: true }).in("app_id", appIds),
    admin.from("connect_sleep_records").select("id", { count: "exact", head: true }).in("app_id", appIds),
    admin.from("connect_finance_records").select("id", { count: "exact", head: true }).in("app_id", appIds),
    admin.from("connect_management_events").select("id", { count: "exact", head: true }).in("app_id", appIds),
  ]);

  return {
    apps: appsRes.count ?? 0,
    activeConsents: consentsRes.count ?? 0,
    activities: activitiesRes.count ?? 0,
    biometrics: biometricsRes.count ?? 0,
    sleep: sleepRes.count ?? 0,
    finance: financeRes.count ?? 0,
    management: managementRes.count ?? 0,
  };
}
