"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/toast";

interface Props {
  doctorId: string;
}

interface InvitationRow {
  id: string;
  patient_id: string;
  consumed_at: string | null;
}

export function ClaimNotificationListener({ doctorId }: Props) {
  const router = useRouter();
  const toast = useToast();

  useEffect(() => {
    if (!doctorId) return;
    const supabase = createClient();

    const channel = supabase
      .channel(`doctor-invitations:${doctorId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "patient_invitations",
          filter: `doctor_id=eq.${doctorId}`,
        },
        async (payload) => {
          const newRow = payload.new as InvitationRow;
          const oldRow = payload.old as Partial<InvitationRow>;
          // Só dispara quando consumed_at virou de null pra algo (claim novo).
          if (!newRow.consumed_at || oldRow.consumed_at) return;

          const { data: patient } = await supabase
            .from("patients")
            .select("profiles!patients_profile_id_fkey (name)")
            .eq("id", newRow.patient_id)
            .maybeSingle();

          const prof = patient?.profiles
            ? Array.isArray(patient.profiles)
              ? patient.profiles[0]
              : patient.profiles
            : null;
          const name = (prof as { name: string } | null)?.name ?? "Seu paciente";

          toast.success(`${name} aceitou seu convite`, {
            description: "Já aparece na sua lista de pacientes.",
            action: {
              label: "Ver paciente",
              onClick: () => router.push(`/pacientes/${newRow.patient_id}`),
            },
          });

          router.refresh();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [doctorId, router, toast]);

  return null;
}
