"use server";

import { createClient } from "@/lib/supabase/server";
import { dispatchOwnerInvite } from "@/lib/gym/owner-invite";

interface ActionResult {
  error?: string;
}

export async function resendOwnerInvite(gymId: string): Promise<ActionResult> {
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
  if (!profile || profile.role !== "admin") return { error: "Apenas admin" };

  const { data: gym } = await supabase
    .from("gyms")
    .select("id, name")
    .eq("id", gymId)
    .maybeSingle();
  if (!gym) return { error: "Academia não encontrada" };

  const { data: prev } = await supabase
    .from("gym_owner_invites")
    .select("owner_name, owner_phone")
    .eq("gym_id", gymId)
    .is("claimed_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!prev) return { error: "Nenhum convite pendente pra reenviar" };

  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://apexy.app";
    await dispatchOwnerInvite({
      supabase,
      gymId: gym.id,
      gymName: gym.name,
      ownerName: prev.owner_name,
      ownerPhone: prev.owner_phone,
      adminProfileId: profile.id,
      baseUrl,
    });
  } catch (err) {
    return { error: `Reenvio falhou: ${err instanceof Error ? err.message : "unknown"}` };
  }
  return {};
}
