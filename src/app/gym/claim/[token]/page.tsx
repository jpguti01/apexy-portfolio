import { createClient as createServiceClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { hashToken } from "@/lib/invitations/token";
import { ApexySymbol } from "@/components/brand/apexy-logo";
import { ClaimForm } from "./claim-form";

export default async function ClaimOwnerPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  // Service-role bypass RLS — segurança vem do HMAC token, não da RLS
  // (usuário visita /gym/claim ANTES de ter conta = auth.uid() null).
  const supabase = createServiceClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const hash = hashToken(token);

  const { data: invite } = await supabase
    .from("gym_owner_invites")
    .select("id, owner_name, owner_phone, expires_at, claimed_at, gym_id, gyms!inner(name)")
    .eq("token_hash", hash)
    .maybeSingle();

  if (!invite) {
    return (
      <ClaimErrorScreen
        title="Convite inválido"
        message="Esse link não existe ou foi alterado. Confere se você copiou ele inteiro."
      />
    );
  }
  if (invite.claimed_at) {
    return (
      <ClaimErrorScreen
        title="Convite já usado"
        message="Sua conta já foi criada antes. Acessa pelo login normal."
      />
    );
  }
  if (new Date(invite.expires_at) < new Date()) {
    return (
      <ClaimErrorScreen
        title="Convite expirou"
        message="Esse link tinha validade de 7 dias. Pede pro João reenviar."
      />
    );
  }

  type InviteRow = typeof invite & { gyms: { name: string } | { name: string }[] };
  const gymsRaw = (invite as InviteRow).gyms;
  const gymName = Array.isArray(gymsRaw) ? gymsRaw[0]?.name : gymsRaw?.name;

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--color-bg)] text-[var(--color-text)] relative overflow-hidden">
      {/* Ambient gradient — mesma linguagem da sidebar premium */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(80% 50% at 50% 0%, rgb(var(--color-primary-rgb) / 0.10), transparent 60%), radial-gradient(40% 30% at 50% 100%, rgb(var(--color-primary-rgb) / 0.05), transparent 70%)",
        }}
      />
      <div className="relative max-w-md w-full">
        {/* Apex symbol com aura */}
        <div className="flex flex-col items-center mb-8">
          <div className="relative mb-5">
            <div
              aria-hidden
              className="absolute inset-0 -m-3 rounded-full blur-2xl"
              style={{ background: "rgb(var(--color-primary-rgb) / 0.22)" }}
            />
            <ApexySymbol size={56} className="relative" />
          </div>
          <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-[var(--color-muted)] mb-2">
            Apex pra academias
          </div>
          <h1 className="text-3xl font-semibold text-center leading-tight">
            Bem-vindo, <span className="text-[var(--color-primary)]">{invite.owner_name.split(" ")[0]}</span>
          </h1>
          <p className="text-[var(--color-muted)] text-center mt-2 max-w-xs">
            Sua academia <strong className="text-[var(--color-text)]">{gymName}</strong> tá pronta. Define uma senha pra entrar.
          </p>
        </div>
        <ClaimForm
          token={token}
          ownerName={invite.owner_name}
          ownerPhone={invite.owner_phone}
        />
      </div>
    </div>
  );
}

function ClaimErrorScreen({ title, message }: { title: string; message: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--color-bg)] text-[var(--color-text)]">
      <div className="max-w-md text-center">
        <div className="relative inline-block mb-5">
          <div
            aria-hidden
            className="absolute inset-0 -m-3 rounded-full blur-2xl"
            style={{ background: "rgb(var(--color-primary-rgb) / 0.15)" }}
          />
          <ApexySymbol size={48} className="relative opacity-60" />
        </div>
        <h1 className="text-2xl font-semibold mb-2">{title}</h1>
        <p className="text-[var(--color-muted)]">{message}</p>
      </div>
    </div>
  );
}
