import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";

function requiredEnv(value: string | undefined, name: string) {
  if (!value) throw new Error(`Missing required env: ${name}`);
  return value;
}

/** Client com service_role — bypassa RLS. Usar apenas em API routes server-to-server. */
export function createAdminClient() {
  return createSupabaseClient<Database>(
    requiredEnv(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim(), "NEXT_PUBLIC_SUPABASE_URL"),
    requiredEnv(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(), "SUPABASE_SERVICE_ROLE_KEY")
  );
}

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    requiredEnv(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim(), "NEXT_PUBLIC_SUPABASE_URL"),
    requiredEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(), "NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component — cookies serão definidos pelo middleware
          }
        },
      },
    }
  );
}
