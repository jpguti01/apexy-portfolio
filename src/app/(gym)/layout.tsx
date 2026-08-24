import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require";
import { createClient } from "@/lib/supabase/server";
import { resolveActiveGymForProfile } from "@/lib/gym/context";
import { GymShell } from "@/components/gym/gym-shell";

export default async function GymLayout({ children }: { children: React.ReactNode }) {
  // Requer sessão válida com role conhecido.
  const { profile } = await requireUser();

  const supabase = await createClient();
  const context = await resolveActiveGymForProfile(supabase, profile.id);

  if (!context) {
    // Admin sem vínculo a academia: redireciona para home admin.
    if (profile.role === "admin") {
      redirect("/crm");
    }
    // Qualquer outro usuário sem vínculo não tem acesso.
    redirect("/");
  }

  return <GymShell context={context}>{children}</GymShell>;
}
