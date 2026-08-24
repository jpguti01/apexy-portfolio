import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

async function handle(request: Request) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/login", request.url), { status: 303 });
}

export async function POST(request: Request) {
  return handle(request);
}

// GET permite logout via navegação direta na URL (apexy.vercel.app/api/auth/signout).
// Útil pra escapar de loops de onboarding ou redirects sem precisar de DevTools.
export async function GET(request: Request) {
  return handle(request);
}
