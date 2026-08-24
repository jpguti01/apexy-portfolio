import { Code2, FileText } from "lucide-react";
import Link from "next/link";
import { requirePortal } from "@/lib/auth/require";
import { createAdminClient } from "@/lib/supabase/server";
import { getDoctorIdFromProfile } from "@/lib/rewards";
import { asConnectClient } from "@/lib/connect/database-extensions";
import { SectionFrame } from "../../_components/section-frame";
import { ConnectConsole } from "./_connect-console";

export const dynamic = "force-dynamic";

export default async function ConnectPlatformPage() {
  const { profile } = await requirePortal("doctor");
  const rawAdmin = createAdminClient();
  const admin = asConnectClient(rawAdmin);
  const ownerDoctorId = profile.role === "admin" ? null : await getDoctorIdFromProfile(rawAdmin, profile.id);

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

  return (
    <SectionFrame
      title="Apexy Connect"
      subtitle="Sua propria camada de API para receber dados de saude, atividade, financeiro e gestao de parceiros, apps e dispositivos."
      actions={
        <div className="flex flex-wrap gap-2">
          <Link
            href="/preferencias/plataforma/integracoes"
            className="inline-flex h-9 items-center gap-2 rounded-input border px-3 text-xs font-semibold text-text-primary"
            style={{ borderColor: "var(--color-border)" }}
          >
            <Code2 size={14} /> Integracoes internas
          </Link>
          <Link
            href="/docs/apexy-connect-v1"
            className="inline-flex h-9 items-center gap-2 rounded-input border px-3 text-xs font-semibold text-text-primary"
            style={{ borderColor: "var(--color-border)" }}
          >
            <FileText size={14} /> Documentacao
          </Link>
        </div>
      }
    >
      {!ownerDoctorId && profile.role !== "admin" ? (
        <div className="rounded-card border p-5 text-sm text-text-muted" style={{ borderColor: "var(--color-border)", background: "var(--color-bg2)" }}>
          Complete seu perfil profissional antes de publicar apps externos.
        </div>
      ) : (
        <ConnectConsole initialApps={(apps ?? []) as never} siteUrl={siteUrl} stats={stats} />
      )}
    </SectionFrame>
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
