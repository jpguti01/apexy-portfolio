import { NextResponse } from "next/server";
import { requireRoleApi } from "@/lib/auth/require";
import { getAllowedPrescriptionTabs } from "@/lib/doctor/prescription-access";
import { notifyPatientPlanChange, type PlanChangeKind, type PlanChangeType } from "@/lib/prescriptions/plan-change-notifications";
import { createAdminClient } from "@/lib/supabase/server";

type Body = {
  kind?: unknown;
  plan_id?: unknown;
  change_type?: unknown;
  source_plan_id?: unknown;
};

function parseKind(value: unknown): PlanChangeKind | null {
  return value === "nutrition" || value === "workout" ? value : null;
}

function parseChangeType(value: unknown): PlanChangeType {
  return value === "updated" ? "updated" : "created";
}

export async function POST(request: Request) {
  const auth = await requireRoleApi(["doctor", "admin"]);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? "Nao autorizado" : "Acesso negado" },
      { status: auth.status },
    );
  }

  let body: Body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON invalido" }, { status: 400 });
  }

  const kind = parseKind(body.kind);
  const planId = typeof body.plan_id === "string" ? body.plan_id : null;
  const changeType = parseChangeType(body.change_type);
  const sourcePlanId = typeof body.source_plan_id === "string" ? body.source_plan_id : null;

  if (!kind || !planId) {
    return NextResponse.json({ error: "kind e plan_id sao obrigatorios" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: doctor } = await admin
    .from("doctors")
    .select("id, specialty")
    .eq("profile_id", auth.ctx.profile.id)
    .maybeSingle();

  const allowed = getAllowedPrescriptionTabs(doctor?.specialty ?? null);
  if (auth.ctx.profile.role === "doctor" && !allowed.includes(kind)) {
    return NextResponse.json({ error: "Sua especialidade nao permite essa prescricao." }, { status: 403 });
  }

  if (kind === "nutrition") {
    const { data: plan } = await admin
      .from("nutrition_plans")
      .select("id, patient_id, doctor_id, title")
      .eq("id", planId)
      .maybeSingle();

    if (!plan) return NextResponse.json({ error: "Plano nao encontrado" }, { status: 404 });
    if (auth.ctx.profile.role === "doctor" && (!doctor?.id || plan.doctor_id !== doctor.id)) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    const result = await notifyPatientPlanChange(admin, {
      patientId: plan.patient_id,
      planId: plan.id,
      kind,
      changeType,
      planTitle: plan.title,
      sourcePlanId,
      actorProfileId: auth.ctx.profile.id,
    });

    return NextResponse.json({ ok: true, ...result });
  }

  const { data: plan } = await admin
    .from("workout_plans")
    .select("id, patient_id, created_by, title")
    .eq("id", planId)
    .maybeSingle();

  if (!plan) return NextResponse.json({ error: "Plano nao encontrado" }, { status: 404 });
  if (auth.ctx.profile.role === "doctor" && plan.created_by !== auth.ctx.profile.id) {
    return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  }

  const result = await notifyPatientPlanChange(admin, {
    patientId: plan.patient_id,
    planId: plan.id,
    kind,
    changeType,
    planTitle: plan.title,
    sourcePlanId,
    actorProfileId: auth.ctx.profile.id,
  });

  return NextResponse.json({ ok: true, ...result });
}
