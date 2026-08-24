import { createClient } from "@/lib/supabase/server";
import { untyped } from "@/lib/supabase/untyped";
import { ClinicSettingsForm } from "@/components/admin/clinic-settings-form";
import { PlatformUserInviteForm } from "@/components/admin/platform-user-invite-form";
import { ThemePicker } from "@/components/theme/theme-picker";

export default async function ConfiguracoesPage() {
  const supabase = await createClient();

  const { data: clinicSettingsData } = await untyped(supabase)
    .from("clinic_settings")
    .select("name, specialty, address, phone, email")
    .eq("id", "primary")
    .maybeSingle();
  const clinicSettings = (clinicSettingsData as {
    name: string;
    specialty: string | null;
    address: string | null;
    phone: string | null;
    email: string | null;
  } | null) ?? {
    name: "Apexy",
    specialty: null,
    address: null,
    phone: null,
    email: null,
  };

  // Doctors list for team management view
  const { data: doctors } = await supabase
    .from("doctors")
    .select(
      `
      id, crn, specialty,
      profiles!doctors_profile_id_fkey (name, phone, avatar_url)
    `
    )
    .order("created_at", { ascending: true });

  // Recent patients count for overview
  const { count: patientCount } = await supabase
    .from("patients")
    .select("*", { count: "exact", head: true });

  const { count: apptCount } = await supabase
    .from("appointments")
    .select("*", { count: "exact", head: true })
    .eq("status", "confirmed");

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-text-primary">Configurações</h1>
        <p className="text-sm text-text-muted mt-1">Dados da clínica e equipe médica</p>
      </div>

      <div className="mb-6">
        <ThemePicker />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Overview */}
        <div className="lg:col-span-2 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Pacientes", value: patientCount ?? 0 },
            { label: "Consultas confirmadas", value: apptCount ?? 0 },
            { label: "Médicos", value: doctors?.length ?? 0 },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-surface rounded-card border border-[var(--color-border)] p-4"
            >
              <p className="text-xs text-text-muted mb-1">{stat.label}</p>
              <p className="text-2xl font-bold text-text-primary">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Clinic info form */}
        <div>
          <h2 className="text-sm font-semibold text-text-primary mb-4">Dados da Clínica</h2>
          <ClinicSettingsForm initial={clinicSettings} />
        </div>

        {/* Team */}
        <div>
          <h2 className="text-sm font-semibold text-text-primary mb-4">Equipe Médica</h2>
          {!doctors || doctors.length === 0 ? (
            <div className="bg-surface rounded-card border border-[var(--color-border)] p-8 text-center">
              <p className="text-sm text-text-muted">Nenhum médico cadastrado.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {doctors.map((doctor) => {
                const profile = Array.isArray(doctor.profiles) ? doctor.profiles[0] : doctor.profiles;
                const name = profile?.name ?? "—";
                const initials = name
                  .split(" ")
                  .slice(0, 2)
                  .map((n: string) => n[0])
                  .join("")
                  .toUpperCase();

                return (
                  <div
                    key={doctor.id}
                    className="bg-surface rounded-card border border-[var(--color-border)] p-4 flex items-center gap-4"
                  >
                    <div className="w-10 h-10 rounded-full bg-brand-primary flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-bold text-white">{initials}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-text-primary">{name}</p>
                      <div className="flex items-center gap-3 mt-0.5">
                        {doctor.specialty && (
                          <span className="text-xs text-text-muted">{doctor.specialty}</span>
                        )}
                        {doctor.crn && (
                          <span className="text-xs text-text-muted">CRN {doctor.crn}</span>
                        )}
                      </div>
                    </div>
                    {profile?.phone && (
                      <p className="text-xs text-text-muted flex-shrink-0">{profile.phone}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Invite new user */}
        <div className="lg:col-span-2">
          <h2 className="text-sm font-semibold text-text-primary mb-4">Convidar usuário</h2>
          <PlatformUserInviteForm />
        </div>
      </div>
    </div>
  );
}
