"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { notifySpecialistOfNewPatient } from "@/lib/matching/run-pro-matching";
import { recordEarning } from "@/lib/earnings/record-earning";

const MASTER_DUO_INCLUDED_SPECIALISTS = 2;
const SPLIT_MASTER_SPECIALIST_CENTS = 110_00;
const SPLIT_MASTER_APEX_CENTS = 39_50;
const PRICE_MASTER_ASSIGNMENT_CENTS = SPLIT_MASTER_SPECIALIST_CENTS + SPLIT_MASTER_APEX_CENTS;

export interface AssignResult {
  ok: boolean;
  error?: string;
}

/**
 * Master Duo cria duas fatias de acompanhamento no mesmo pagamento:
 * cada especialista recebe seu proprio assignment e earning auditavel.
 */
export async function assignMasterSpecialists(doctorIds: string[]): Promise<AssignResult> {
  const requestedDoctorIds = Array.from(new Set(doctorIds.filter(Boolean))).slice(
    0,
    MASTER_DUO_INCLUDED_SPECIALISTS,
  );

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!profile) return { ok: false, error: "no_profile" };

  const { data: patient } = await supabase
    .from("patients")
    .select("id, subscription_tier, needs_master_selection")
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (!patient) return { ok: false, error: "no_patient" };

  if (patient.subscription_tier !== "master") {
    return { ok: false, error: "not_master_tier" };
  }

  const admin = createAdminClient();

  const { data: existingAssignments } = await admin
    .from("specialist_assignments")
    .select("id, doctor_id")
    .eq("patient_id", patient.id)
    .eq("tier", "master")
    .is("ended_at", null)
    .limit(MASTER_DUO_INCLUDED_SPECIALISTS);

  if ((existingAssignments?.length ?? 0) >= MASTER_DUO_INCLUDED_SPECIALISTS) {
    return { ok: false, error: "already_assigned" };
  }

  const slotsToFill = MASTER_DUO_INCLUDED_SPECIALISTS - (existingAssignments?.length ?? 0);
  const existingDoctorIds = new Set((existingAssignments ?? []).map((assignment) => assignment.doctor_id));
  const newDoctorIds = requestedDoctorIds
    .filter((id) => !existingDoctorIds.has(id))
    .slice(0, slotsToFill);

  if (newDoctorIds.length < slotsToFill) {
    return { ok: false, error: "choose_two_specialists" };
  }

  const { data: doctors } = await admin
    .from("doctors")
    .select("id, accepting_master_patients, max_master_patients")
    .in("id", newDoctorIds);
  if ((doctors?.length ?? 0) !== newDoctorIds.length) return { ok: false, error: "doctor_not_found" };
  if ((doctors ?? []).some((doctor) => !doctor.accepting_master_patients)) {
    return { ok: false, error: "doctor_not_accepting" };
  }

  const { data: doctorAssignments } = await admin
    .from("specialist_assignments")
    .select("doctor_id, id")
    .in("doctor_id", newDoctorIds)
    .eq("tier", "master")
    .is("ended_at", null);

  const activeCountByDoctor = new Map<string, number>();
  for (const assignment of doctorAssignments ?? []) {
    activeCountByDoctor.set(
      assignment.doctor_id,
      (activeCountByDoctor.get(assignment.doctor_id) ?? 0) + 1,
    );
  }

  for (const doctor of doctors ?? []) {
    const activeCount = activeCountByDoctor.get(doctor.id) ?? 0;
    if (activeCount >= (doctor.max_master_patients ?? 10)) {
      return { ok: false, error: "doctor_at_capacity" };
    }
  }

  const { data: insertedAssignments, error: insertErr } = await admin
    .from("specialist_assignments")
    .insert(
      newDoctorIds.map((doctorId) => ({
        patient_id: patient.id,
        doctor_id: doctorId,
        tier: "master",
        monthly_specialist_amount_cents: SPLIT_MASTER_SPECIALIST_CENTS,
        monthly_apex_amount_cents: SPLIT_MASTER_APEX_CENTS,
      })),
    )
    .select("id, doctor_id");
  if (insertErr) return { ok: false, error: insertErr.message };

  const primaryDoctorId = existingAssignments?.[0]?.doctor_id ?? newDoctorIds[0];

  await admin
    .from("patients")
    .update({ assigned_doctor_id: primaryDoctorId, needs_master_selection: false })
    .eq("id", patient.id);

  await admin
    .from("specialist_assignments")
    .update({ ended_at: new Date().toISOString() })
    .eq("patient_id", patient.id)
    .eq("tier", "pro")
    .is("ended_at", null)
    .then(({ error }) => {
      if (error) console.warn("[assign-master] pro assignment cleanup failed", error);
    });

  const { data: lastPayment } = await admin
    .from("payments")
    .select("id")
    .like("external_id", `sub_master_${patient.id}_%`)
    .eq("status", "paid")
    .order("paid_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (lastPayment) {
    await Promise.all(
      (insertedAssignments ?? []).map((assignment) =>
        recordEarning(admin, {
          doctorId: assignment.doctor_id,
          patientId: patient.id,
          sourceType: "subscription_master",
          sourcePaymentId: lastPayment.id,
          sourceAssignmentId: assignment.id,
          grossAmountCents: PRICE_MASTER_ASSIGNMENT_CENTS,
          specialistAmountCents: SPLIT_MASTER_SPECIALIST_CENTS,
          apexAmountCents: SPLIT_MASTER_APEX_CENTS,
        }).catch((err) => {
          console.warn("[assign-master] recordEarning failed", err);
        }),
      ),
    );
  }

  await Promise.all(
    newDoctorIds.map((doctorId) =>
      notifySpecialistOfNewPatient(admin, {
        doctorId,
        patientId: patient.id,
        type: "new_master_patient",
      }).catch((err) => {
        console.warn("[assign-master] notification failed", err);
      }),
    ),
  );

  revalidatePath("/conta");
  revalidatePath("/conta/escolher-especialista");
  return { ok: true };
}

export async function assignMasterSpecialist(doctorId: string): Promise<AssignResult> {
  return assignMasterSpecialists([doctorId]);
}
