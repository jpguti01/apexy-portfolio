"use server";

import { createClient as createServerClient } from "@/lib/supabase/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { hashToken } from "@/lib/invitations/token";
import { checkPasswordPolicy } from "@/lib/security/password-policy";

interface ActionResult {
  error?: string;
}

export async function claimGymOwnerInvite(
  token: string,
  password: string,
): Promise<ActionResult> {
  const passwordPolicy = await checkPasswordPolicy(password);
  if (!passwordPolicy.ok) return { error: passwordPolicy.code };

  const supabase = await createServerClient();
  const adminSupabase = createServiceClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  const hash = hashToken(token);

  const { data: invite } = await adminSupabase
    .from("gym_owner_invites")
    .select("id, gym_id, owner_name, owner_phone, expires_at, claimed_at")
    .eq("token_hash", hash)
    .maybeSingle();

  if (!invite) return { error: "Convite inválido" };
  if (invite.claimed_at) return { error: "Convite já usado" };
  if (new Date(invite.expires_at) < new Date()) return { error: "Convite expirou" };

  const syntheticEmail = `gym-owner-${invite.gym_id}@apex.local`;

  const { data: created, error: authErr } = await adminSupabase.auth.admin.createUser({
    email: syntheticEmail,
    phone: invite.owner_phone,
    password,
    email_confirm: true,
    phone_confirm: true,
    user_metadata: {
      name: invite.owner_name,
      apex_source: "gym_owner_claim",
      gym_id: invite.gym_id,
    },
  });

  if (authErr || !created.user) {
    return { error: `Falha ao criar conta: ${authErr?.message ?? "unknown"}` };
  }

  // Supabase tem trigger que auto-cria profiles quando auth.users é inserido
  // (com defaults role/claim_status). Usamos upsert pra atualizar a row do
  // trigger sem colidir em profiles_user_id_key.
  const { data: profile, error: pErr } = await adminSupabase
    .from("profiles")
    .upsert(
      {
        user_id: created.user.id,
        role: "patient",
        name: invite.owner_name,
        phone: invite.owner_phone,
      } as Database["public"]["Tables"]["profiles"]["Insert"],
      { onConflict: "user_id" },
    )
    .select("id")
    .single();

  if (pErr || !profile) {
    await adminSupabase.auth.admin.deleteUser(created.user.id);
    return { error: `Falha ao criar profile: ${pErr?.message ?? "unknown"}` };
  }

  const { error: staffErr } = await adminSupabase.from("gym_staff").insert({
    gym_id: invite.gym_id,
    profile_id: profile.id,
    staff_role: "owner",
    can_view_all_members: true,
  });

  if (staffErr) {
    await adminSupabase.auth.admin.deleteUser(created.user.id);
    return { error: `Falha ao vincular dono: ${staffErr.message}` };
  }

  await adminSupabase
    .from("gyms")
    .update({ owner_profile_id: profile.id })
    .eq("id", invite.gym_id);

  await adminSupabase
    .from("gym_owner_invites")
    .update({
      claimed_at: new Date().toISOString(),
      claimed_by_user_id: created.user.id,
    })
    .eq("id", invite.id);

  const { error: signInErr } = await supabase.auth.signInWithPassword({
    email: syntheticEmail,
    password,
  });

  if (signInErr) {
    return {
      error: `Conta criada mas falha ao logar: ${signInErr.message}. Use /login.`,
    };
  }

  return {};
}
