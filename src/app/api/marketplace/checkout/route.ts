import { type NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { createBundleCheckout } from "@/lib/marketplace/checkout";

export async function POST(request: NextRequest) {
  const userClient = await createClient();
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null) as {
    doctor_ids?: string[];
    payment_method?: "pix" | "boleto";
  } | null;
  const doctorIds = body?.doctor_ids;
  if (!Array.isArray(doctorIds) || doctorIds.length === 0) {
    return NextResponse.json({ error: "no_doctors" }, { status: 400 });
  }
  const paymentMethod: "pix" | "boleto" =
    body?.payment_method === "boleto" ? "boleto" : "pix";

  const { data: profile } = await userClient
    .from("profiles")
    .select("id, name, cpf, phone")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile) return NextResponse.json({ error: "profile_not_found" }, { status: 404 });

  if (!profile.cpf || !profile.phone || !profile.name) {
    return NextResponse.json({ error: "incomplete_profile", reason: "CPF, telefone e nome são obrigatórios pra checkout." }, { status: 422 });
  }

  const { data: patient } = await userClient
    .from("patients")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (!patient) return NextResponse.json({ error: "patient_not_found" }, { status: 404 });

  // Switch to admin for the writes (RLS bypass — auth já validado acima)
  const adminClient = createAdminClient();

  try {
    const result = await createBundleCheckout(adminClient, {
      patientId: patient.id,
      doctorIds,
      paymentMethod,
    }, {
      name: profile.name,
      cpf: profile.cpf,
      email: user.email ?? "",
      phone: profile.phone,
    });
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "unknown";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
