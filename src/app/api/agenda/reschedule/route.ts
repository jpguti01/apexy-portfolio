import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRoleApi } from "@/lib/auth/require";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const Body = z.object({
  appointment_id: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
});

function normalizeTime(time: string) {
  return time.length === 5 ? `${time}:00` : time;
}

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
    return NextResponse.json({ error: "invalid_body", issues: parse.error.issues }, { status: 400 });
  }

  const { appointment_id, date } = parse.data;
  const time = normalizeTime(parse.data.time);
  const supabase = await createClient();
  const admin = createAdminClient();

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id")
    .eq("profile_id", auth.ctx.profile.id)
    .maybeSingle();

  if (!doctor) {
    return NextResponse.json({ error: "doctor_not_found" }, { status: 403 });
  }

  const { data: appointment, error: appointmentError } = await admin
    .from("appointments")
    .select("id, doctor_id, slot_id, status")
    .eq("id", appointment_id)
    .maybeSingle();

  if (appointmentError || !appointment) {
    return NextResponse.json({ error: "appointment_not_found" }, { status: 404 });
  }

  if (appointment.doctor_id !== doctor.id) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  if (appointment.status === "cancelled") {
    return NextResponse.json({ error: "appointment_cancelled" }, { status: 409 });
  }

  if (!appointment.slot_id) {
    return NextResponse.json({ error: "appointment_without_slot" }, { status: 409 });
  }

  const { data: currentSlot } = await admin
    .from("available_slots")
    .select("id, doctor_id, date, time, duration_min, is_available")
    .eq("id", appointment.slot_id)
    .maybeSingle();

  if (!currentSlot || currentSlot.doctor_id !== doctor.id) {
    return NextResponse.json({ error: "slot_not_found" }, { status: 404 });
  }

  const { data: targetSlot } = await admin
    .from("available_slots")
    .select("id, doctor_id, date, time, duration_min, is_available")
    .eq("doctor_id", doctor.id)
    .eq("date", date)
    .eq("time", time)
    .maybeSingle();

  if (targetSlot && targetSlot.id !== currentSlot.id) {
    if (!targetSlot.is_available) {
      return NextResponse.json({ error: "target_slot_unavailable" }, { status: 409 });
    }

    const { error: targetError } = await admin
      .from("available_slots")
      .update({ is_available: false })
      .eq("id", targetSlot.id)
      .eq("is_available", true);

    if (targetError) {
      return NextResponse.json({ error: "target_slot_claim_failed" }, { status: 500 });
    }

    const { error: appointmentUpdateError } = await admin
      .from("appointments")
      .update({ slot_id: targetSlot.id })
      .eq("id", appointment.id);

    if (appointmentUpdateError) {
      await admin.from("available_slots").update({ is_available: true }).eq("id", targetSlot.id);
      return NextResponse.json({ error: "appointment_update_failed" }, { status: 500 });
    }

    await admin.from("available_slots").update({ is_available: true }).eq("id", currentSlot.id);
    return NextResponse.json({ ok: true, mode: "moved_to_existing_slot", slot_id: targetSlot.id });
  }

  const { error: slotUpdateError } = await admin
    .from("available_slots")
    .update({ date, time, is_available: false })
    .eq("id", currentSlot.id);

  if (slotUpdateError) {
    return NextResponse.json({ error: "slot_update_failed", detail: slotUpdateError.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, mode: "moved_slot", slot_id: currentSlot.id });
}
