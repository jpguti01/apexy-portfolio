import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { hashToken } from "@/lib/invitations/token";
import { classifyInvitationState } from "@/lib/invitations/lifecycle";
import { checkPasswordPolicy } from "@/lib/security/password-policy";

const Body = z.object({
  token: z.string().min(10),
  email: z.string().email().optional(),
  password: z.string().max(256).optional(),
});

export async function POST(request: NextRequest) {
  const parse = Body.safeParse(await request.json());
  if (!parse.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const { token, email, password } = parse.data;

  const admin = createAdminClient();
  const tokenHash = hashToken(token);

  const { data: invitation } = await admin
    .from("patient_invitations")
    .select("id, expires_at, consumed_at, superseded_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();
  if (!invitation || classifyInvitationState(invitation) !== "active") {
    return NextResponse.json({ error: "invalid_invitation" }, { status: 410 });
  }

  // Caminho 1: já autenticado (link-only após login do email-collision)
  const supabase = await createClient();
  const {
    data: { user: existingUser },
  } = await supabase.auth.getUser();

  let userId: string;
  if (existingUser) {
    userId = existingUser.id;
  } else {
    if (!email || !password) {
      return NextResponse.json(
        { error: "missing_credentials" },
        { status: 400 },
      );
    }
    const passwordPolicy = await checkPasswordPolicy(password);
    if (!passwordPolicy.ok) {
      return NextResponse.json({ error: passwordPolicy.code }, { status: 422 });
    }
    const { data: signupData, error: signupErr } =
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
    if (signupErr || !signupData.user) {
      const msg = signupErr?.message?.toLowerCase() ?? "";
      if (
        msg.includes("already registered") ||
        msg.includes("already exists") ||
        msg.includes("user already")
      ) {
        return NextResponse.json({ error: "email_exists" }, { status: 409 });
      }
      return NextResponse.json(
        { error: "signup_failed", detail: signupErr?.message },
        { status: 500 },
      );
    }
    userId = signupData.user.id;
  }

  // RPC atomic: bind user_id + consume invitation
  const { data: rpcResult, error: rpcErr } = await admin.rpc(
    "claim_patient_invitation",
    { p_token_hash: tokenHash, p_user_id: userId },
  );
  if (rpcErr) {
    return NextResponse.json(
      { error: "claim_rpc_failed", detail: rpcErr.message },
      { status: 500 },
    );
  }
  const result = rpcResult as {
    ok: boolean;
    reason?: string;
    patient_id?: string;
  };
  if (!result.ok) {
    if (result.reason === "user_already_linked") {
      return NextResponse.json(
        { error: "user_already_linked" },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { error: "claim_failed", reason: result.reason },
      { status: 410 },
    );
  }

  // Cria sessão se foi signup novo (existingUser path já tem)
  if (!existingUser && email && password) {
    await supabase.auth.signInWithPassword({ email, password });
  }

  return NextResponse.json({ ok: true, patient_id: result.patient_id });
}
