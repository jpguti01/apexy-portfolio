import type { createAdminClient } from "@/lib/supabase/server";
import type { Locale } from "@/i18n/config";

export type SupabaseAdminClient = ReturnType<typeof createAdminClient>;

export interface ApexUserContext {
  userId: string;          // auth.users.id
  profileId: string;       // profiles.id
  role: "doctor" | "admin";
  doctorId: string | null; // doctors.id se role==='doctor'; null pra admin "puro"
  locale: Locale;
}
