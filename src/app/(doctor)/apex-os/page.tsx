import type { Metadata } from "next";
import { requirePortal } from "@/lib/auth/require";
import { createClient } from "@/lib/supabase/server";
import { ApexOsLabClient, type ApexOsPatient, type ApexOsModuleKey } from "./_components/apex-os-lab-client";

export const metadata: Metadata = {
  title: "Apex OS Labs · Apexy",
  description: "Central funcional dos modulos avancados da Apexy: Vision, Squad, Whisper e Genome.",
};

export const dynamic = "force-dynamic";

type SearchParams = {
  module?: string | string[];
};

interface PatientRow {
  id: string;
  goal: string | null;
  subscription_tier: string | null;
  profiles:
    | { name: string | null; avatar_url: string | null; phone: string | null }
    | { name: string | null; avatar_url: string | null; phone: string | null }[]
    | null;
}

const MODULES = new Set<ApexOsModuleKey>(["vision", "squad", "whisper", "genome"]);

function normalizeModule(value: string | string[] | undefined): ApexOsModuleKey {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && MODULES.has(raw as ApexOsModuleKey) ? (raw as ApexOsModuleKey) : "vision";
}

function profileOf(row: PatientRow): { name: string; avatarUrl: string | null; phone: string | null } {
  const p = row.profiles;
  if (!p) return { name: "Paciente", avatarUrl: null, phone: null };
  const profile = Array.isArray(p) ? p[0] : p;
  return {
    name: profile?.name?.trim() || "Paciente",
    avatarUrl: profile?.avatar_url ?? null,
    phone: profile?.phone ?? null,
  };
}

export default async function ApexOsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { profile } = await requirePortal("doctor");
  const params = await searchParams;
  const activeModule = normalizeModule(params.module);
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id, specialty")
    .eq("profile_id", profile.id)
    .maybeSingle();

  let patients: ApexOsPatient[] = [];
  if (doctor?.id) {
    const { data } = await supabase
      .from("patients")
      .select("id, goal, subscription_tier, profiles!patients_profile_id_fkey(name, avatar_url, phone)")
      .eq("assigned_doctor_id", doctor.id)
      .order("created_at", { ascending: false })
      .limit(12);

    patients = (data ?? []).map((row) => {
      const prof = profileOf(row as PatientRow);
      return {
        id: row.id,
        name: prof.name,
        avatarUrl: prof.avatarUrl,
        phone: prof.phone,
        goal: row.goal ?? null,
        tier: row.subscription_tier ?? null,
      };
    });
  }

  return (
    <ApexOsLabClient
      doctorName={profile.name}
      specialty={doctor?.specialty ?? null}
      initialModule={activeModule}
      patients={patients}
    />
  );
}
