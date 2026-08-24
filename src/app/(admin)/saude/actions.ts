"use server";

import { createClient } from "@/lib/supabase/server";
import { resendOwnerInvite } from "@/app/(admin)/admin/gyms/actions";

interface ActionResult {
  error?: string;
}

export async function runAlertAction(
  action: string,
  payload: Record<string, unknown>,
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile || profile.role !== "admin") return { error: "Apenas admin" };

  switch (action) {
    case "resend_gym_invite": {
      const gymId = String(payload.gymId ?? "");
      if (!gymId) return { error: "gymId ausente" };
      return await resendOwnerInvite(gymId);
    }
    default:
      return { error: `Ação não suportada: ${action}` };
  }
}
