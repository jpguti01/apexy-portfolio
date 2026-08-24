import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRoleApi } from "@/lib/auth/require";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { untyped } from "@/lib/supabase/untyped";

const SoapSchema = z.object({
  subjective: z.array(z.string().trim().min(1).max(2000)).max(80),
  objective: z.array(z.string().trim().min(1).max(2000)).max(80),
  assessment: z.array(z.string().trim().min(1).max(2000)).max(80),
  plan: z.array(z.string().trim().min(1).max(2000)).max(80),
});

const BodySchema = z.object({
  patientId: z.string().uuid(),
  currentPassword: z.string().min(1).max(256),
  freeNote: z.string().max(4000).optional().default(""),
  consent: z.object({
    consent: z.literal(true),
    minimum: z.literal(true),
  }),
  reviewedSections: z
    .array(z.enum(["subjective", "objective", "assessment", "plan"]))
    .refine((items) => new Set(items).size === 4, "all_sections_required"),
  soap: SoapSchema,
  alerts: z.array(z.record(z.string(), z.unknown())).max(80).default([]),
  carePlan: z.unknown(),
});

function sha256(value: string) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function stablePacketHash(packet: unknown) {
  return sha256(JSON.stringify(packet));
}

function patientName(raw: unknown) {
  const relation = Array.isArray(raw) ? raw[0] : raw;
  if (!relation || typeof relation !== "object") return "Paciente";
  const name = (relation as { name?: unknown }).name;
  return typeof name === "string" && name.trim() ? name.trim() : "Paciente";
}

export async function POST(request: Request) {
  const auth = await requireRoleApi(["doctor", "admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.status === 401 ? "unauthorized" : "forbidden" }, { status: auth.status });
  }

  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body", details: parsed.error.issues }, { status: 400 });
  }

  const body = parsed.data;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return NextResponse.json({ error: "invalid_session" }, { status: 401 });

  const { error: reauthError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: body.currentPassword,
  });
  if (reauthError) return NextResponse.json({ error: "invalid_password" }, { status: 401 });

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id, specialty, crn")
    .eq("profile_id", auth.ctx.profile.id)
    .maybeSingle();

  if (!doctor || doctor.specialty !== "medico") {
    return NextResponse.json({ error: "medical_specialty_required" }, { status: 403 });
  }

  const { data: patient } = await supabase
    .from("patients")
    .select("id, assigned_doctor_id, profiles!patients_profile_id_fkey(name)")
    .eq("id", body.patientId)
    .maybeSingle();

  if (!patient || patient.assigned_doctor_id !== doctor.id) {
    return NextResponse.json({ error: "patient_not_found" }, { status: 404 });
  }

  const signedAt = new Date().toISOString();
  const packet = {
    signatureVersion: "medical-signature-v1",
    signedAt,
    patient: {
      id: patient.id,
      name: patientName(patient.profiles),
    },
    professional: {
      doctorId: doctor.id,
      profileId: auth.ctx.profile.id,
      name: auth.ctx.profile.name,
      registry: doctor.crn ?? null,
      specialty: doctor.specialty,
    },
    review: {
      consent: body.consent,
      reviewedSections: body.reviewedSections,
      freeNote: body.freeNote.trim() || null,
    },
    soap: body.soap,
    alerts: body.alerts,
    carePlan: body.carePlan,
  };
  const signatureHash = stablePacketHash(packet);
  const admin = createAdminClient();
  const db = untyped(admin);

  const { data: encounter, error: insertError } = await db
    .from("medical_encounters")
    .insert({
      patient_id: patient.id,
      doctor_id: doctor.id,
      signed_by_profile_id: auth.ctx.profile.id,
      status: "signed",
      encounter_type: "medical_workspace",
      signed_at: signedAt,
      signature_hash: signatureHash,
      signature_version: "medical-signature-v1",
      soap: body.soap,
      alerts: body.alerts,
      care_plan: body.carePlan,
      consent_snapshot: {
        consent: body.consent,
        signed_at: signedAt,
        reauth: "password",
        minimum_necessary: true,
      },
      reviewed_sections: body.reviewedSections,
      free_note: body.freeNote.trim() || null,
      metadata: {
        patient_name: patientName(patient.profiles),
        professional_name: auth.ctx.profile.name,
        professional_registry: doctor.crn ?? null,
        source: "medical_workspace",
      },
    })
    .select("id, signed_at, signature_hash")
    .single();

  if (insertError || !encounter) {
    console.error("[medical/sign] insert failed", insertError);
    return NextResponse.json({ error: "sign_failed" }, { status: 500 });
  }

  await db.from("medical_encounter_audit").insert({
    encounter_id: encounter.id,
    patient_id: patient.id,
    doctor_id: doctor.id,
    actor_profile_id: auth.ctx.profile.id,
    event_type: "signed",
    payload: {
      signature_hash: signatureHash,
      reviewed_sections: body.reviewedSections,
      alert_count: body.alerts.length,
      care_plan_resource: typeof body.carePlan === "object" && body.carePlan ? "CarePlan" : "unknown",
    },
  });

  await admin.from("apex_audit").insert({
    profile_id: auth.ctx.profile.id,
    doctor_id: doctor.id,
    patient_id: patient.id,
    role: auth.ctx.profile.role,
    scope: "clinical",
    tool_name: "medical_encounter_signed",
    tool_input: {
      encounter_id: encounter.id,
      signature_hash: signatureHash,
      reviewed_sections: body.reviewedSections,
      alert_count: body.alerts.length,
    },
    result_text: `Medical encounter signed for ${patientName(patient.profiles)}.`,
    success: true,
    entity_type: "patient",
    entity_id: patient.id,
  });

  return NextResponse.json({
    ok: true,
    encounter: {
      id: encounter.id,
      signedAt: encounter.signed_at,
      signatureHash: encounter.signature_hash,
    },
  });
}
