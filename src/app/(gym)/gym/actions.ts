"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/require";
import { resolveActiveGymForProfile } from "@/lib/gym/context";
import { normalizePhone } from "@/lib/gym/csv-parser";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

type ActionState = { ok?: true; error?: string };
type StaffRole = "manager" | "trainer";

function readText(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function emptyToNull(value: string): string | null {
  return value.length > 0 ? value : null;
}

function normalizeColor(value: string): string | null {
  if (!value) return null;
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : null;
}

async function requireGymContext() {
  const { profile } = await requireUser();
  const supabase = await createClient();
  const context = await resolveActiveGymForProfile(supabase, profile.id);
  if (!context) throw new Error("Academia nao encontrada para este usuario.");
  return { profile, context };
}

export async function updateGymSettings(formData: FormData): Promise<ActionState> {
  try {
    const { context } = await requireGymContext();
    if (!context.isOwner) return { error: "Apenas o dono da academia pode editar configuracoes." };

    const name = readText(formData, "name");
    if (name.length < 2) return { error: "Informe um nome de academia valido." };

    const state = readText(formData, "state").slice(0, 2).toUpperCase();
    const payload: Database["public"]["Tables"]["gyms"]["Update"] = {
      name,
      city: emptyToNull(readText(formData, "city")),
      state: state || null,
      primary_color: normalizeColor(readText(formData, "primary_color")),
    };

    const admin = createAdminClient();
    const { error } = await admin.from("gyms").update(payload).eq("id", context.gym.id);
    if (error) return { error: error.message };

    revalidatePath("/gym/configuracoes");
    revalidatePath("/gym/membros");
    return { ok: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erro ao salvar configuracoes." };
  }
}

export async function addGymStaff(formData: FormData): Promise<ActionState> {
  try {
    const { context } = await requireGymContext();
    if (!context.isOwner) return { error: "Apenas o dono da academia pode adicionar equipe." };

    const name = readText(formData, "name");
    const phone = normalizePhone(readText(formData, "phone"));
    const staffRole: StaffRole = readText(formData, "staff_role") === "manager" ? "manager" : "trainer";
    if (name.length < 2) return { error: "Informe o nome do profissional." };
    if (!phone) return { error: "Informe um telefone valido com DDD." };

    const admin = createAdminClient();
    let profileId: string | null = null;

    const { data: existing } = await admin
      .from("profiles")
      .select("id, role")
      .eq("phone", phone)
      .maybeSingle();

    if (existing) {
      if (!["doctor", "admin"].includes(existing.role)) {
        return { error: "Este telefone ja pertence a um paciente. Use um telefone profissional." };
      }
      profileId = existing.id;
    }

    if (!profileId) {
      const { data: profile, error: profileError } = await admin
        .from("profiles")
        .insert({
          user_id: null,
          role: "doctor",
          claim_status: "unclaimed",
          name,
          phone,
        })
        .select("id")
        .single();
      if (profileError || !profile) return { error: profileError?.message ?? "Nao foi possivel criar o perfil." };

      const doctorPayload: Database["public"]["Tables"]["doctors"]["Insert"] = {
        profile_id: profile.id,
        specialty: "personal_trainer",
      };
      const { error: doctorError } = await admin.from("doctors").insert(doctorPayload);
      if (doctorError) return { error: doctorError.message };

      profileId = profile.id;
    }

    const { error } = await admin.from("gym_staff").upsert(
      {
        gym_id: context.gym.id,
        profile_id: profileId,
        staff_role: staffRole,
        can_view_all_members: staffRole === "manager" || formData.get("can_view_all_members") === "on",
      },
      { onConflict: "gym_id,profile_id" },
    );
    if (error) return { error: error.message };

    revalidatePath("/gym/personals");
    return { ok: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erro ao adicionar profissional." };
  }
}

export async function removeGymStaff(formData: FormData): Promise<ActionState> {
  try {
    const { context } = await requireGymContext();
    if (!context.isOwner) return { error: "Apenas o dono da academia pode remover equipe." };

    const staffId = readText(formData, "staff_id");
    if (!staffId) return { error: "Vinculo de equipe invalido." };

    const admin = createAdminClient();
    const { data: staff } = await admin
      .from("gym_staff")
      .select("id, profile_id, staff_role")
      .eq("id", staffId)
      .eq("gym_id", context.gym.id)
      .maybeSingle();

    if (!staff) return { error: "Profissional nao encontrado." };
    if (staff.profile_id === context.gym.owner_profile_id || staff.staff_role === "owner") {
      return { error: "O dono da academia nao pode ser removido por aqui." };
    }

    const { error } = await admin.from("gym_staff").delete().eq("id", staffId);
    if (error) return { error: error.message };

    revalidatePath("/gym/personals");
    return { ok: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erro ao remover profissional." };
  }
}
