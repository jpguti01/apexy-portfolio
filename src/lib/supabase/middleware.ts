import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";

function requiredEnv(value: string | undefined, name: string) {
  if (!value) throw new Error(`Missing required env: ${name}`);
  return value;
}

export async function updateSession(request: NextRequest) {
  // Lista de cookies que o Supabase quer setar (token refresh, etc.)
  const cookiesToSet: { name: string; value: string; options: CookieOptions }[] = [];

  const supabase = createServerClient<Database>(
    requiredEnv(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim(), "NEXT_PUBLIC_SUPABASE_URL"),
    requiredEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(), "NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookies) {
          // Acumula os cookies para aplicar depois na resposta final
          cookies.forEach((c) => cookiesToSet.push(c));
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Helper: aplica os cookies do Supabase em qualquer NextResponse
  function applyCookies(response: NextResponse): NextResponse {
    cookiesToSet.forEach(({ name, value, options }) =>
      response.cookies.set(name, value, options)
    );
    return response;
  }

  return { user, supabase, applyCookies };
}
