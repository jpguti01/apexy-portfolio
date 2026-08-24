import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRoleApi } from "@/lib/auth/require";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { untyped } from "@/lib/supabase/untyped";

const DocumentKind = z.enum([
  "lab_report",
  "prescription",
  "image",
  "signed_summary",
  "external_record",
  "other",
]);

const BodySchema = z.object({
  patientId: z.string().uuid(),
  encounterId: z.string().uuid().nullable().optional(),
  kind: DocumentKind.default("other"),
  title: z.string().trim().min(2).max(180),
  fileUrl: z.string().trim().url().nullable().optional(),
  storagePath: z.string().trim().min(3).max(500).nullable().optional(),
  mimeType: z.string().trim().max(120).nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).optional().default({}),
});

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
  if (!body.fileUrl && !body.storagePath) {
    return NextResponse.json({ error: "document_location_required" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: doctor } = await supabase
    .from("doctors")
    .select("id, specialty")
    .eq("profile_id", auth.ctx.profile.id)
    .maybeSingle();

  const doctorId = doctor?.id ?? null;
  const isAdmin = auth.ctx.profile.role === "admin";
  if (!isAdmin && (!doctorId || doctor?.specialty !== "medico")) {
    return NextResponse.json({ error: "medical_specialty_required" }, { status: 403 });
  }

  const { data: patient } = await supabase
    .from("patients")
    .select("id, assigned_doctor_id")
    .eq("id", body.patientId)
    .maybeSingle();

  if (!patient || (!isAdmin && patient.assigned_doctor_id !== doctorId)) {
    return NextResponse.json({ error: "patient_not_found" }, { status: 404 });
  }

  const admin = createAdminClient();
  const db = untyped(admin);

  const { data: document, error } = await db
    .from("medical_documents")
    .insert({
      patient_id: body.patientId,
      doctor_id: doctorId,
      encounter_id: body.encounterId ?? null,
      uploaded_by_profile_id: auth.ctx.profile.id,
      kind: body.kind,
      title: body.title,
      file_url: body.fileUrl ?? null,
      storage_path: body.storagePath ?? null,
      mime_type: body.mimeType ?? null,
      source: "professional",
      metadata: {
        ...body.metadata,
        uploaded_from: "medical_record_section",
      },
    })
    .select("id, title, kind, source, file_url, storage_path, mime_type, created_at, encounter_id")
    .single();

  if (error || !document) {
    console.error("[medical/documents] insert failed", error);
    return NextResponse.json({ error: "document_create_failed" }, { status: 500 });
  }

  await db.from("medical_encounter_audit").insert({
    encounter_id: body.encounterId ?? null,
    patient_id: body.patientId,
    doctor_id: doctorId,
    actor_profile_id: auth.ctx.profile.id,
    event_type: "prepared",
    payload: {
      subtype: "document_uploaded",
      document_id: document.id,
      kind: document.kind,
      title: document.title,
      source: document.source,
    },
  });

  return NextResponse.json({ ok: true, document });
}
