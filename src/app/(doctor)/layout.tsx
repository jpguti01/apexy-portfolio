import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import { DoctorShell } from "@/components/doctor/doctor-shell";
import { AdminSidebar } from "@/components/admin/sidebar";
import { fetchSidebarCounts } from "@/lib/admin/sidebar-counts";
import { TourMount } from "@/components/tutorial/tour-mount";
import { getCurrentDoctorTier } from "@/lib/tiers";
import { AccentColorBridge } from "@/components/theme/accent-color-bridge";

export default async function DoctorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Passam: doctor, admin.
  const { profile } = await requirePortal("doctor");

  // Admin acessando rotas (doctor): renderiza shell admin unificado.
  // Mantém AdminSidebar visível com seções "Administração" + "Especialista"
  // pra admin ter acesso a TODA visão sem perder contexto admin.
  if (profile.role === "admin") {
    const counts = await fetchSidebarCounts();
    return (
      <div className="flex min-h-screen bg-background">
        <AdminSidebar
          profile={{ name: profile.name, role: profile.role, avatar_url: profile.avatar_url }}
          counts={counts}
        />
        <main className="ml-64 min-h-screen flex-1 p-8">{children}</main>
      </div>
    );
  }

  const needsTour = !profile.tutorial_completed_at;

  // Specialty mora em doctors.specialty (não em profiles). Admins não têm linha em doctors.
  const supabase = await createClient();
  const { data: doctor } = await supabase
    .from("doctors")
    .select("id, specialty, trust_tier, public_slug, is_listed_in_marketplace")
    .eq("profile_id", profile.id)
    .maybeSingle();
  const specialty = doctor?.specialty ?? null;
  const trustTier = (doctor?.trust_tier ?? "unranked") as "unranked" | "bronze" | "silver" | "gold";
  const tier = await getCurrentDoctorTier(supabase);
  const { data: settings } = doctor?.id
    ? await supabase
        .from("doctor_settings")
        .select("accent_color")
        .eq("doctor_id", doctor.id)
        .maybeSingle()
    : { data: null };

  return (
    <DoctorShell
      profile={{
        name: profile.name,
        role: profile.role,
        avatar_url: profile.avatar_url,
        specialty,
        trustTier,
        tier,
      }}
      doctorId={doctor?.id ?? null}
      publicProfileHref={doctor?.public_slug ? `/nutricionistas/${doctor.public_slug}` : null}
    >
      <AccentColorBridge color={settings?.accent_color ?? null} />
      {children}
      <Suspense fallback={null}>
        <TourMount needsTour={needsTour} audience="doctor" />
      </Suspense>
    </DoctorShell>
  );
}
