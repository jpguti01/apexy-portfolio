import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isKnownWearableSource, normalizeProviderSlug } from "@/lib/wearables/providers";
import { appDayFromOffset } from "@/lib/date/app-day";
import { WearablesPanel } from "./_components/wearables-panel";

export const dynamic = "force-dynamic";

interface ConnectedDevice {
  source: string;
  last_sync: string;
  total_workouts: number;
  total_checkins: number;
}

export default async function WearablesPage({
  searchParams,
}: {
  searchParams: Promise<{ cloud_demo?: string; connected?: string }>
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile) redirect("/login");

  if (profile.role !== "patient" && profile.role !== "admin") {
    redirect("/login");
  }

  const { data: patient } = await supabase
    .from("patients")
    .select("id, junction_user_id")
    .eq("profile_id", profile.id)
    .maybeSingle();

  const cutoff = appDayFromOffset(-60);
  const { data: recentCheckins } = patient
    ? await supabase
        .from("daily_checkins")
        .select("source, data_origin, date, trained")
        .eq("patient_id", patient.id)
        .gte("date", cutoff)
        .order("date", { ascending: false })
    : { data: [] };

  const devicesMap = new Map<string, { last_sync: string; checkins: number; workouts: number }>();

  for (const checkin of recentCheckins ?? []) {
    if (!isKnownWearableSource(checkin.source)) continue;
    const deviceKey = normalizeProviderSlug(checkin.data_origin ?? checkin.source);
    const existing = devicesMap.get(deviceKey);
    if (existing) {
      existing.checkins += 1;
      if (checkin.trained) existing.workouts += 1;
      if (checkin.date > existing.last_sync) existing.last_sync = checkin.date;
    } else {
      devicesMap.set(deviceKey, {
        last_sync: checkin.date,
        checkins: 1,
        workouts: checkin.trained ? 1 : 0,
      });
    }
  }

  const devices: ConnectedDevice[] = Array.from(devicesMap.entries()).map(
    ([source, stats]) => ({
      source,
      last_sync: stats.last_sync,
      total_workouts: stats.workouts,
      total_checkins: stats.checkins,
    }),
  );

  const junctionConfigured = !!process.env.JUNCTION_API_KEY;
  const hasCloudDemo = sp.cloud_demo === "1" || sp.connected === "1";

  return (
    <div className="mx-auto max-w-4xl px-6 pb-24 pt-10 md:pt-16">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="mb-2 font-syne text-3xl font-extrabold text-text-primary md:text-4xl">
            Wearables conectados
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-text-muted">
            Conecte Apple Health, Health Connect, Samsung Health, Garmin, Oura, Whoop,
            Fitbit, Polar, Withings, Strava e outros provedores para sincronizar treinos,
            passos, sono e metricas corporais automaticamente.
          </p>
        </div>
        <Link
          href="/conta/conexoes"
          className="inline-flex h-10 items-center justify-center rounded-input border px-4 text-xs font-semibold text-text-primary"
          style={{ borderColor: "var(--color-border)" }}
        >
          Gerenciar apps
        </Link>
      </div>

      <WearablesPanel
        devices={devices}
        junctionConfigured={junctionConfigured}
        hasJunctionUser={!!patient?.junction_user_id || hasCloudDemo}
      />
    </div>
  );
}
