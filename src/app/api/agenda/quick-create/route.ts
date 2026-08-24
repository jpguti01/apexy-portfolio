import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { requireRoleApi } from "@/lib/auth/require";
import { bookAppointmentForDoctor } from "@/lib/appointments/book";

const Body = z.object({
  slot_id: z.string().uuid().optional(),
  patient_id: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  duration_min: z.number().int().min(15).max(240),
  type: z.enum(["primeira_consulta", "retorno", "reagendamento"]),
  notes: z.string().max(2000).optional().nullable(),
  charge: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("pix"), amount: z.number().positive() }),
    z.object({ kind: z.literal("card"), amount: z.number().positive() }),
    z.object({ kind: z.literal("none") }),
  ]),
});

export async function POST(request: NextRequest) {
  const auth = await requireRoleApi(["doctor", "admin"]);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? "unauthorized" : "forbidden" },
      { status: auth.status },
    );
  }

  const parse = Body.safeParse(await request.json().catch(() => null));
  if (!parse.success) {
    return NextResponse.json(
      { error: "invalid_body", issues: parse.error.issues },
      { status: 400 },
    );
  }
  const body = parse.data;

  const supabase = await createClient();
  const admin = createAdminClient();

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id")
    .eq("profile_id", auth.ctx.profile.id)
    .single();

  if (!doctor) {
    return NextResponse.json({ error: "doctor_not_found" }, { status: 403 });
  }

  const time = body.time.length === 5 ? `${body.time}:00` : body.time;

  const createdSlot = !body.slot_id;
  const slot = body.slot_id
    ? await loadExistingSlot(body.slot_id, doctor.id, supabase)
    : await createSlot(
        {
          doctor_id: doctor.id,
          date: body.date,
          time,
          duration_min: body.duration_min,
        },
        supabase,
      );

  if (!slot.ok) {
    return NextResponse.json(
      { error: slot.error, detail: slot.detail },
      { status: slot.status },
    );
  }

  if (body.charge.kind === "pix" || body.charge.kind === "card") {
    const result = await bookAppointmentForDoctor(
      {
        patient_id: body.patient_id,
        doctor_id: doctor.id,
        slot_id: slot.data.id,
        type: body.type,
        amount: body.charge.amount,
        paymentMethod: body.charge.kind,
        notes: body.notes ?? undefined,
      },
      supabase,
      admin,
    );

    if (!result.ok) {
      if (createdSlot) await supabase.from("available_slots").delete().eq("id", slot.data.id);
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      ok: true,
      mode: result.payment_method,
      slot_id: slot.data.id,
      appointment_id: result.appointment_id,
      payment_link: result.payment_link,
      whatsapp_sent: result.whatsapp_sent,
    });
  }

  // charge.kind === "none" — registra direto como confirmado, sem PIX/WhatsApp.
  const { data: claimedSlot, error: claimErr } = await supabase
    .from("available_slots")
    .update({ is_available: false })
    .eq("id", slot.data.id)
    .eq("is_available", true)
    .select("id")
    .maybeSingle();
  if (claimErr) {
    if (createdSlot) await supabase.from("available_slots").delete().eq("id", slot.data.id);
    return NextResponse.json({ error: "slot_claim_failed" }, { status: 500 });
  }
  if (!claimedSlot) {
    if (createdSlot) await supabase.from("available_slots").delete().eq("id", slot.data.id);
    return NextResponse.json({ error: "slot_already_booked" }, { status: 409 });
  }

  const { data: appointment, error: apptErr } = await supabase
    .from("appointments")
    .insert({
      patient_id: body.patient_id,
      doctor_id: doctor.id,
      slot_id: slot.data.id,
      type: body.type,
      status: "confirmed",
      notes: body.notes ?? null,
    })
    .select("id")
    .single();

  if (apptErr || !appointment) {
    if (createdSlot) {
      await supabase.from("available_slots").delete().eq("id", slot.data.id);
    } else {
      await supabase.from("available_slots").update({ is_available: true }).eq("id", slot.data.id);
    }
    return NextResponse.json(
      { error: "appointment_create_failed", detail: apptErr?.message },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    mode: "none",
    slot_id: slot.data.id,
    appointment_id: appointment.id,
  });
}

type SlotResult =
  | { ok: true; data: { id: string } }
  | { ok: false; error: string; status: 404 | 409 | 500; detail?: string };

async function createSlot(
  input: { doctor_id: string; date: string; time: string; duration_min: number },
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<SlotResult> {
  const { data, error } = await supabase
    .from("available_slots")
    .insert({
      doctor_id: input.doctor_id,
      date: input.date,
      time: input.time,
      duration_min: input.duration_min,
      is_available: true,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: "slot_create_failed", status: 500, detail: error?.message };
  }

  return { ok: true, data };
}

async function loadExistingSlot(
  slotId: string,
  doctorId: string,
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<SlotResult> {
  const { data, error } = await supabase
    .from("available_slots")
    .select("id, is_available")
    .eq("id", slotId)
    .eq("doctor_id", doctorId)
    .maybeSingle();

  if (error) {
    return { ok: false, error: "slot_lookup_failed", status: 500, detail: error.message };
  }

  if (!data) {
    return { ok: false, error: "slot_not_found", status: 404 };
  }

  if (!data.is_available) {
    return { ok: false, error: "slot_already_booked", status: 409 };
  }

  return { ok: true, data: { id: data.id } };
}
