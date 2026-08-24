import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { validateReviewComment } from "@/lib/marketplace/review-filters";
import { formatDisplayName } from "@/lib/marketplace/display-name";

export const dynamic = "force-dynamic";

const tokenSchema = z.string().uuid();

const bodySchema = z.object({
  stars: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional().nullable(),
  photo_url: z.string().url().optional().nullable(),
});

interface AppointmentByToken {
  id: string;
  doctor_id: string;
  patient_id: string;
  status: string;
  review_request_expires_at: string | null;
  doctor_name: string;
  patient_name: string;
}

async function loadAppointmentByToken(token: string): Promise<{ appt: AppointmentByToken | null; error?: string }> {
  const admin = createAdminClient();
  const { data: row } = await admin
    .from("appointments")
    .select(`
      id, doctor_id, patient_id, status, review_request_expires_at,
      doctors!inner ( profiles!inner ( name ) ),
      patients!inner ( profiles!inner ( name ) )
    `)
    .eq("review_request_token", token)
    .maybeSingle();

  if (!row) return { appt: null, error: "Token inválido" };
  if (row.status !== "completed" && row.status !== "confirmed") {
    return { appt: null, error: "Consulta não está disponível para avaliação" };
  }
  const expires = row.review_request_expires_at ? new Date(row.review_request_expires_at) : null;
  if (expires && expires.getTime() < Date.now()) {
    return { appt: null, error: "Link expirado" };
  }

  const doctor = Array.isArray(row.doctors) ? row.doctors[0] : row.doctors;
  const dprofile = doctor ? (Array.isArray(doctor.profiles) ? doctor.profiles[0] : doctor.profiles) : null;
  const patient = Array.isArray(row.patients) ? row.patients[0] : row.patients;
  const pprofile = patient ? (Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles) : null;

  return {
    appt: {
      id: row.id,
      doctor_id: row.doctor_id,
      patient_id: row.patient_id,
      status: row.status,
      review_request_expires_at: row.review_request_expires_at,
      doctor_name: dprofile?.name ?? "Profissional",
      patient_name: pprofile?.name ?? "Paciente",
    },
  };
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token: tokenRaw } = await params;
  const tokenParsed = tokenSchema.safeParse(tokenRaw);
  if (!tokenParsed.success) return NextResponse.json({ error: "Token inválido" }, { status: 400 });

  const { appt, error } = await loadAppointmentByToken(tokenParsed.data);
  if (!appt) return NextResponse.json({ error }, { status: 404 });

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("doctor_reviews")
    .select("id")
    .eq("appointment_id", appt.id)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({
      doctor_name: appt.doctor_name,
      patient_name: appt.patient_name,
      already_reviewed: true,
    });
  }

  return NextResponse.json({
    doctor_name: appt.doctor_name,
    patient_name: appt.patient_name,
    already_reviewed: false,
  });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token: tokenRaw } = await params;
  const tokenParsed = tokenSchema.safeParse(tokenRaw);
  if (!tokenParsed.success) return NextResponse.json({ error: "Token inválido" }, { status: 400 });

  const { appt, error } = await loadAppointmentByToken(tokenParsed.data);
  if (!appt) return NextResponse.json({ error }, { status: 404 });

  let parsed;
  try {
    parsed = bodySchema.safeParse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const { stars, comment, photo_url } = parsed.data;
  const filter = validateReviewComment(comment ?? null);
  if (!filter.ok) {
    return NextResponse.json(
      { error: `Comentário contém conteúdo não permitido (motivo: ${filter.reason})` },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  const display_name = formatDisplayName(appt.patient_name);

  const { data: inserted, error: insErr } = await admin
    .from("doctor_reviews")
    .insert({
      appointment_id: appt.id,
      doctor_id: appt.doctor_id,
      patient_id: appt.patient_id,
      stars,
      comment: comment ?? null,
      photo_url: photo_url ?? null,
      display_name,
      status: "published",
    })
    .select("id")
    .single();

  if (insErr) {
    if (insErr.code === "23505") {
      return NextResponse.json({ error: "Esta consulta já foi avaliada" }, { status: 409 });
    }
    console.error("[reviews.by-token.create]", insErr);
    return NextResponse.json({ error: "Falha ao salvar review" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id: inserted.id });
}
