"use server";

import { createClient } from "@/lib/supabase/server";
import { dispatchOwnerInvite } from "@/lib/gym/owner-invite";
import { normalizePhone } from "@/lib/gym/csv-parser";

interface ActionResult {
  error?: string;
  gymName?: string;
}

export async function createGymWithOwnerInvite(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile || profile.role !== "admin") {
    return { error: "Apenas admin pode criar academias" };
  }

  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();
  const city = String(formData.get("city") ?? "").trim();
  const state = String(formData.get("state") ?? "").trim().toUpperCase();
  const ownerName = String(formData.get("ownerName") ?? "").trim();
  const ownerPhoneRaw = String(formData.get("ownerPhone") ?? "");
  const ownerPhone = normalizePhone(ownerPhoneRaw);

  if (!name || !slug || !city || !state || !ownerName || !ownerPhone) {
    return { error: "Todos os campos são obrigatórios" };
  }
  if (state.length !== 2) {
    return { error: "UF deve ter 2 letras" };
  }
  if (!/^[a-z0-9-]+$/.test(slug)) {
    return { error: "Slug só pode ter letras minúsculas, números e hífen" };
  }

  const { data: existing } = await supabase
    .from("gyms")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (existing) return { error: `Slug "${slug}" já existe` };

  const { data: gym, error: gymErr } = await supabase
    .from("gyms")
    .insert({
      slug,
      name,
      city,
      state,
      owner_profile_id: profile.id, // admin temporarily owns until owner claims
      status: "active",
      plan_tier: "pilot",
    })
    .select("id, name")
    .single();
  if (gymErr || !gym) return { error: `gym insert: ${gymErr?.message ?? "no row"}` };

  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://apexy.app";
    await dispatchOwnerInvite({
      supabase,
      gymId: gym.id,
      gymName: gym.name,
      ownerName,
      ownerPhone,
      adminProfileId: profile.id,
      baseUrl,
    });
  } catch (err) {
    // Rollback: delete the gym row to avoid orphans
    await supabase.from("gyms").delete().eq("id", gym.id);
    return {
      error: `Falha ao enviar WhatsApp: ${err instanceof Error ? err.message : "unknown"}`,
    };
  }

  return { gymName: gym.name };
}
