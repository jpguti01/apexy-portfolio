import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ApexySymbol } from "@/components/brand/apexy-logo";
import { createClient } from "@/lib/supabase/server";
import { OAuthCompleteForm } from "./oauth-complete-form";

type CompletionKind = "user" | "doctor";
type SearchParams = Promise<{ kind?: string }>;

export const metadata: Metadata = {
  title: "Completar cadastro | Apexy",
  description: "Finalize os dados da sua conta Apexy.",
};

function providerAvatar(userMetadata: Record<string, unknown>) {
  for (const key of ["avatar_url", "picture", "picture_url"]) {
    const value = userMetadata[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

export default async function OAuthCompletePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const requestedKind: CompletionKind = params.kind === "doctor" ? "doctor" : "user";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, role, cpf, phone, avatar_url")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profile) redirect("/login");
  if (profile.role === "admin") redirect("/saude");

  const { data: doctor } = profile.role === "doctor" || requestedKind === "doctor"
    ? await supabase
        .from("doctors")
        .select("specialty, crn")
        .eq("profile_id", profile.id)
        .maybeSingle()
    : { data: null };

  const kind: CompletionKind = profile.role === "doctor" || requestedKind === "doctor"
    ? "doctor"
    : "user";

  if (kind === "user" && profile.cpf) redirect("/");
  if (kind === "doctor" && profile.phone && doctor?.specialty) redirect("/signup-pro");

  return (
    <main className="min-h-screen px-6 py-12" style={{ background: "var(--color-bg)" }}>
      <div className="mx-auto flex w-full max-w-[520px] flex-col items-center">
        <div className="mb-10 flex flex-col items-center">
          <ApexySymbol size={74} />
          <p
            className="mt-4 font-syne text-[9px] font-medium uppercase text-text-muted"
            style={{ letterSpacing: "0.3em" }}
          >
            Performance & Health
          </p>
        </div>

        <OAuthCompleteForm
          kind={kind}
          initialName={profile.name}
          initialEmail={user.email ?? ""}
          initialAvatarUrl={profile.avatar_url ?? providerAvatar(user.user_metadata)}
          initialCpf={profile.cpf ?? ""}
          initialPhone={profile.phone ?? ""}
          initialSpecialty={doctor?.specialty ?? ""}
          initialRegistrationNumber={doctor?.crn ?? ""}
        />
      </div>
    </main>
  );
}
