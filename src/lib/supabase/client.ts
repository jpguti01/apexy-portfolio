import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database";

function requiredEnv(value: string | undefined, name: string) {
  if (!value) throw new Error(`Missing required env: ${name}`);
  return value;
}

export function createClient() {
  return createBrowserClient<Database>(
    requiredEnv(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim(), "NEXT_PUBLIC_SUPABASE_URL"),
    requiredEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(), "NEXT_PUBLIC_SUPABASE_ANON_KEY")
  );
}
