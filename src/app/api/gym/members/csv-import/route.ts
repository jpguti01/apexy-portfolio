import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { resolveActiveGymForProfile } from "@/lib/gym/context";
import { createGymMember } from "@/lib/gym/member-creator";
import { seedStarterPlans } from "@/lib/gym/starter-plan";
import { dispatchWhatsAppInvite } from "@/lib/gym/whatsapp-invite";
import type { ParsedMemberRow } from "@/lib/gym/csv-parser";

export const runtime = "nodejs";
export const maxDuration = 300; // 5 min — pra batches de até ~300 membros serial

interface ImportBody {
  rows: ParsedMemberRow[];
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile) return NextResponse.json({ error: "no profile" }, { status: 403 });

  const context = await resolveActiveGymForProfile(supabase, profile.id);
  if (!context || !context.isOwner) {
    return NextResponse.json({ error: "only gym owner can import" }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as ImportBody | null;
  if (!body?.rows || !Array.isArray(body.rows)) {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://apexy.app";
  const results = { imported: 0, failed: 0, errors: [] as string[] };

  for (const row of body.rows) {
    try {
      const created = await createGymMember(supabase, row, context.gym.id);
      await seedStarterPlans(supabase, created.patientId, profile.id);
      if (row.phone) {
        await dispatchWhatsAppInvite({
          supabase,
          gymMemberId: created.gymMemberId,
          memberName: row.name,
          memberPhone: row.phone,
          gymName: context.gym.name,
          baseUrl,
        });
      }
      results.imported += 1;
    } catch (err) {
      results.failed += 1;
      results.errors.push(
        `${row.name}: ${err instanceof Error ? err.message : "unknown"}`,
      );
    }
  }

  return NextResponse.json(results);
}
