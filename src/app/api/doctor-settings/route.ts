import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireRoleApi } from "@/lib/auth/require";
import { uniqueDoctorSlug } from "@/lib/marketplace/slug";
import { getSpecialtyDefinition, isKnownSpecialty } from "@/lib/doctor/specialist-apps";
import type { TablesUpdate } from "@/types/database";

const ALLOWED_FIELDS = [
  "bio","formation","photo_url","cover_image_url","cover_position_y",
  "tagline","years_experience","instagram_handle","accent_color",
  "price_primeira_consulta","price_retorno","price_reagendamento",
  "notify_new_appointment","notify_payment_confirmed","notify_cancellation",
  "notify_channel_email","notify_channel_whatsapp","notify_channel_app",
  "quiet_hours_start","quiet_hours_end",
] as const;
type AllowedField = (typeof ALLOWED_FIELDS)[number];

const NULLABLE_TEXT_FIELDS = new Set<AllowedField>([
  "bio",
  "formation",
  "photo_url",
  "cover_image_url",
  "tagline",
  "instagram_handle",
  "accent_color",
]);

function normalizeSettingValue(key: AllowedField, value: unknown) {
  if (NULLABLE_TEXT_FIELDS.has(key) && typeof value === "string") {
    const trimmed = key === "instagram_handle" ? value.trim().replace(/^@/, "") : value.trim();
    return trimmed || null;
  }
  return value;
}

function validateSettingsUpdate(update: Record<string, unknown>) {
  if ("accent_color" in update) {
    const color = update.accent_color;
    if (color !== null && (typeof color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(color))) {
      return "Cor de destaque invalida.";
    }
  }
  if ("instagram_handle" in update) {
    const handle = update.instagram_handle;
    if (handle !== null && (typeof handle !== "string" || !/^[a-zA-Z0-9._]{1,30}$/.test(handle))) {
      return "Instagram invalido.";
    }
  }
  if ("years_experience" in update) {
    const years = update.years_experience;
    if (years !== null && (typeof years !== "number" || !Number.isInteger(years) || years < 0 || years > 60)) {
      return "Anos de experiencia invalido.";
    }
  }
  return null;
}

function revalidateDoctorPreferences(publicSlug?: string | null) {
  revalidatePath("/preferencias");
  revalidatePath("/preferencias/perfil/identidade");
  revalidatePath("/preferencias/perfil/marketplace");
  revalidatePath("/ganhos");
  revalidatePath("/especialistas");
  revalidatePath("/nutricionistas");
  if (publicSlug) {
    revalidatePath(`/especialistas/${publicSlug}`);
    revalidatePath(`/nutricionistas/${publicSlug}`);
  }
}

function normalizeCredentialValue(value: string | null | undefined) {
  const trimmed = value?.trim() ?? "";
  return trimmed || null;
}

function credentialTypeForSpecialty(country: string, specialty: string | null | undefined) {
  const regLabel = getSpecialtyDefinition(specialty)?.regLabel;
  return regLabel ? `${country}_${regLabel.toUpperCase()}` : null;
}

const LOCKED_CREDENTIAL_MESSAGE =
  "Credencial profissional bloqueada para auditoria. Para corrigir registro ou especialidade, solicite revisao pelo suporte/admin.";

export async function PUT(request: NextRequest) {
  const auth = await requireRoleApi(["doctor", "admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.status === 401 ? "Não autorizado" : "Acesso negado" }, { status: auth.status });

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "JSON inválido" }, { status: 400 }); }

  const supabase = await createClient();
  const { data: doctor } = await supabase.from("doctors").select("id").eq("profile_id", auth.ctx.profile.id).maybeSingle();
  if (!doctor) return NextResponse.json({ error: "Perfil de especialista não encontrado." }, { status: 412 });

  const update: Record<string, unknown> = {};
  for (const key of ALLOWED_FIELDS) if (key in body) update[key] = normalizeSettingValue(key, body[key as AllowedField]);
  if (Object.keys(update).length === 0) return NextResponse.json({ error: "Nenhum campo válido." }, { status: 400 });
  const validationError = validateSettingsUpdate(update);
  if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });
  update.updated_at = new Date().toISOString();

  const { error } = await supabase.from("doctor_settings").upsert({ doctor_id: doctor.id, ...update }, { onConflict: "doctor_id" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  revalidateDoctorPreferences();
  return NextResponse.json({ ok: true });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireRoleApi(["doctor", "admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.status === 401 ? "Não autorizado" : "Acesso negado" }, { status: auth.status });

  let body: { name?: string; phone?: string; crn?: string; specialty?: string; marketplace?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "JSON inválido" }, { status: 400 }); }

  const supabase = await createClient();
  const [{ data: profileMeta }, { data: currentDoctor, error: doctorFetchError }] = await Promise.all([
    supabase.from("profiles").select("country").eq("id", auth.ctx.profile.id).maybeSingle(),
    supabase.from("doctors").select("id, crn, specialty, public_slug").eq("profile_id", auth.ctx.profile.id).maybeSingle(),
  ]);
  if (doctorFetchError) return NextResponse.json({ error: `doctor: ${doctorFetchError.message}` }, { status: 500 });

  let currentCredential: {
    id: string;
    credential_type: string;
    credential_number: string;
    verification_status: string;
  } | null = null;
  if (currentDoctor?.id) {
    const { data: credential, error: credentialFetchError } = await supabase
      .from("professional_credentials")
      .select("id, credential_type, credential_number, verification_status")
      .eq("doctor_id", currentDoctor.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (credentialFetchError) return NextResponse.json({ error: `credential: ${credentialFetchError.message}` }, { status: 500 });
    currentCredential = credential ?? null;
  }
  const credentialLocked = Boolean(currentCredential || normalizeCredentialValue(currentDoctor?.crn));

  const profileUpdate: TablesUpdate<"profiles"> = {};
  if (typeof body.name === "string" && body.name.trim().length > 0) profileUpdate.name = body.name.trim();
  if (typeof body.phone === "string") profileUpdate.phone = body.phone.trim() || null;

  if (Object.keys(profileUpdate).length > 0) {
    profileUpdate.updated_at = new Date().toISOString();
    const { error } = await supabase.from("profiles").update(profileUpdate).eq("id", auth.ctx.profile.id);
    if (error) return NextResponse.json({ error: `profile: ${error.message}` }, { status: 500 });
  }

  const doctorUpdate: TablesUpdate<"doctors"> = {};
  let submittedCredential: string | null | undefined;
  if ((typeof body.crn === "string" || typeof body.specialty === "string" || "marketplace" in body) && !currentDoctor) {
    return NextResponse.json({ error: "Perfil de especialista nÃ£o encontrado." }, { status: 412 });
  }

  if (typeof body.crn === "string") {
    submittedCredential = normalizeCredentialValue(body.crn);
    if (credentialLocked && submittedCredential !== normalizeCredentialValue(currentDoctor?.crn)) {
      return NextResponse.json({ error: LOCKED_CREDENTIAL_MESSAGE }, { status: 423 });
    }
    if (!credentialLocked) doctorUpdate.crn = submittedCredential;
  }
  if (typeof body.specialty === "string") {
    const trimmedSpecialty = body.specialty.trim();
    const nextSpecialty = trimmedSpecialty || null;
    if (!trimmedSpecialty) {
      if (credentialLocked && nextSpecialty !== (currentDoctor?.specialty ?? null)) {
        return NextResponse.json({ error: LOCKED_CREDENTIAL_MESSAGE }, { status: 423 });
      }
      doctorUpdate.specialty = null;
    } else if (!isKnownSpecialty(trimmedSpecialty)) {
      return NextResponse.json({ error: "Especialidade inválida." }, { status: 400 });
    } else {
      if (credentialLocked && trimmedSpecialty !== (currentDoctor?.specialty ?? null)) {
        return NextResponse.json({ error: LOCKED_CREDENTIAL_MESSAGE }, { status: 423 });
      }
      doctorUpdate.specialty = trimmedSpecialty;
    }
  }

  const nextSpecialtyForCredential = (
    "specialty" in doctorUpdate ? doctorUpdate.specialty : currentDoctor?.specialty
  ) as string | null | undefined;
  const shouldCreateCredential = Boolean(!credentialLocked && submittedCredential);
  const country = (profileMeta?.country ?? "BR").toUpperCase();
  const credentialType = shouldCreateCredential ? credentialTypeForSpecialty(country, nextSpecialtyForCredential) : null;
  if (shouldCreateCredential && !credentialType) {
    return NextResponse.json({ error: "Selecione a especialidade antes de cadastrar a credencial profissional." }, { status: 400 });
  }

  if (Object.keys(doctorUpdate).length > 0) {
    // Capture current specialty before update (for audit)
    let prevSpecialty: string | null = null;
    if ("specialty" in doctorUpdate) {
      const { data: prevDoctor } = await supabase
        .from("doctors")
        .select("specialty")
        .eq("profile_id", auth.ctx.profile.id)
        .maybeSingle();
      prevSpecialty = prevDoctor?.specialty ?? null;
    }

    const { error } = await supabase.from("doctors").update(doctorUpdate).eq("profile_id", auth.ctx.profile.id);
    if (error) return NextResponse.json({ error: `doctor: ${error.message}` }, { status: 500 });

    if ("specialty" in doctorUpdate && doctorUpdate.specialty !== prevSpecialty) {
      const afterSpecialty = (doctorUpdate.specialty as string | null) ?? null;
      await supabase.from("apex_audit").insert({
        profile_id: auth.ctx.profile.id,
        scope: "general",
        tool_name: "specialty_changed",
        tool_input: { before: prevSpecialty, after: afterSpecialty },
        success: true,
      });
    }
  }

  if (shouldCreateCredential && submittedCredential && credentialType && currentDoctor?.id) {
    const { error: credentialInsertError } = await supabase.from("professional_credentials").insert({
      doctor_id: currentDoctor.id,
      country,
      credential_type: credentialType,
      credential_number: submittedCredential,
      issuing_body: credentialType.replace(`${country}_`, ""),
      verification_status: "pending",
      verified_at: null,
    });
    if (credentialInsertError) {
      return NextResponse.json({ error: `credential: ${credentialInsertError.message}` }, { status: 500 });
    }

    await supabase.from("apex_audit").insert({
      profile_id: auth.ctx.profile.id,
      scope: "general",
      tool_name: "professional_credential_submitted",
      tool_input: { credential_type: credentialType, credential_number: submittedCredential },
      success: true,
    });
  }

  const marketplaceSchema = z.object({
    public_slug: z.string().trim().regex(/^[a-z0-9-]+$/).min(2).max(60).nullable().optional(),
    is_listed_in_marketplace: z.boolean(),
    public_city: z.string().trim().min(1).max(80).nullable(),
    public_consultation_mode: z.enum(["online", "presencial", "both"]),
  });

  let resultingSlug: string | null = null;

  if ("marketplace" in body && body.marketplace !== undefined) {
    const parsed = marketplaceSchema.safeParse(body.marketplace);
    if (!parsed.success) {
      return NextResponse.json({ error: "Marketplace payload invalido" }, { status: 400 });
    }
    const m = parsed.data;

    const { data: doctor } = await supabase
      .from("doctors")
      .select("id, public_slug")
      .eq("profile_id", auth.ctx.profile.id)
      .maybeSingle();
    if (!doctor) return NextResponse.json({ error: "Doctor not found" }, { status: 404 });

    if (m.is_listed_in_marketplace) {
      const { data: settings } = await supabase
        .from("doctor_settings")
        .select("bio, photo_url, price_primeira_consulta")
        .eq("doctor_id", doctor.id).maybeSingle();
      if (!settings?.bio || !settings?.photo_url || !settings?.price_primeira_consulta) {
        return NextResponse.json({ error: "Preencha bio, foto e preco da primeira consulta antes de listar." }, { status: 400 });
      }
    }

    let nextSlug = m.public_slug ?? doctor.public_slug ?? null;
    if (m.is_listed_in_marketplace && !nextSlug) {
      nextSlug = await uniqueDoctorSlug(auth.ctx.profile.name, async (s) => {
        const res = await supabase.from("doctors").select("id").eq("public_slug", s).maybeSingle();
        return !!res.data;
      });
    }
    if (nextSlug && nextSlug !== doctor.public_slug) {
      const clashRes = await supabase.from("doctors").select("id").eq("public_slug", nextSlug).neq("id", doctor.id).maybeSingle();
      if (clashRes.data) return NextResponse.json({ error: "Slug ja em uso" }, { status: 409 });
    }

    const prevSlug = doctor.public_slug ?? null;
    const { data: prevListing } = await supabase
      .from("doctors")
      .select("is_listed_in_marketplace")
      .eq("id", doctor.id)
      .maybeSingle();
    const prevIsListed = prevListing?.is_listed_in_marketplace ?? false;

    const { error: updErr } = await supabase
      .from("doctors")
      .update({
        public_slug: nextSlug,
        is_listed_in_marketplace: m.is_listed_in_marketplace,
        public_city: m.public_city,
        public_consultation_mode: m.public_consultation_mode,
      })
      .eq("id", doctor.id);
    if (updErr) {
      // Postgres unique_violation: outro doctor pegou o slug entre o pre-check e o update.
      if ((updErr as { code?: string }).code === "23505") {
        return NextResponse.json({ error: "Slug ja em uso" }, { status: 409 });
      }
      return NextResponse.json({ error: `marketplace: ${updErr.message}` }, { status: 500 });
    }

    if (nextSlug && nextSlug !== prevSlug) {
      await supabase.from("apex_audit").insert({
        profile_id: auth.ctx.profile.id,
        scope: "general",
        tool_name: "slug_changed",
        tool_input: { before: prevSlug, after: nextSlug },
        success: true,
      });
    }

    if (m.is_listed_in_marketplace !== prevIsListed) {
      await supabase.from("apex_audit").insert({
        profile_id: auth.ctx.profile.id,
        scope: "general",
        tool_name: "marketplace_listing_toggled",
        tool_input: { before: prevIsListed, after: m.is_listed_in_marketplace },
        success: true,
      });
    }

    resultingSlug = nextSlug;
    revalidateDoctorPreferences(nextSlug);
  }

  if (Object.keys(profileUpdate).length > 0 || Object.keys(doctorUpdate).length > 0) {
    revalidateDoctorPreferences();
  }

  return NextResponse.json({ ok: true, public_slug: resultingSlug });
}
