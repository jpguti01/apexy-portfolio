"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { untyped } from "@/lib/supabase/untyped";

export type AdminFormState = {
  status: "idle" | "success" | "error";
  message: string;
};

const clinicSchema = z.object({
  name: z.string().trim().min(2).max(120),
  specialty: z.string().trim().max(160),
  address: z.string().trim().max(240),
  phone: z.string().trim().max(40),
  email: z.string().trim().email().or(z.literal("")),
});

const inviteSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().max(40),
  role: z.enum(["patient", "doctor", "admin"]),
});

async function requireAdmin() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("user_id", auth.user.id)
    .maybeSingle();

  return profile?.role === "admin" ? profile : null;
}

export async function saveClinicSettings(
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const profile = await requireAdmin();
  if (!profile) return { status: "error", message: "Acesso não autorizado." };

  const parsed = clinicSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", message: "Revise os dados informados." };
  }

  const supabase = await createClient();
  const { error } = await untyped(supabase).from("clinic_settings").upsert(
    {
      id: "primary",
      ...parsed.data,
      updated_by: profile.id,
    },
    { onConflict: "id" },
  );

  if (error) {
    console.error("[admin/settings] clinic save failed", error);
    return { status: "error", message: "Não foi possível salvar agora." };
  }

  revalidatePath("/configuracoes");
  return { status: "success", message: "Dados da clínica salvos." };
}

export async function invitePlatformUser(
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const profile = await requireAdmin();
  if (!profile) return { status: "error", message: "Acesso não autorizado." };

  const parsed = inviteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", message: "Preencha nome, e-mail e perfil corretamente." };
  }

  const admin = createAdminClient();
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "https://apexy.app").replace(/\/$/, "");
  const { data, error } = await admin.auth.admin.inviteUserByEmail(parsed.data.email, {
    redirectTo: `${appUrl}/auth/callback`,
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone || null,
      role: parsed.data.role,
    },
  });

  if (error || !data.user) {
    const duplicate = error?.message.toLowerCase().includes("already");
    return {
      status: "error",
      message: duplicate ? "Este e-mail já possui uma conta." : "Não foi possível enviar o convite.",
    };
  }

  const { error: profileError } = await admin.from("profiles").upsert(
    {
      user_id: data.user.id,
      name: parsed.data.name,
      phone: parsed.data.phone || null,
      role: parsed.data.role,
    },
    { onConflict: "user_id" },
  );

  if (profileError) {
    console.error("[admin/settings] invited profile sync failed", profileError);
    return {
      status: "error",
      message: "O convite foi enviado, mas o perfil precisa ser revisado pelo suporte.",
    };
  }

  revalidatePath("/configuracoes");
  return { status: "success", message: `Convite enviado para ${parsed.data.email}.` };
}
