import { requirePortal } from "@/lib/auth/require";
import { OverrideForm } from "./override-form";

export const dynamic = "force-dynamic";

export default async function TrustOverridesPage() {
  await requirePortal("admin");

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="font-syne text-2xl font-bold">Override de Trust Tier</h1>
      <p className="text-sm text-text-muted">
        Força o nível de um profissional. Útil para casos de litígio, fraude detectada ou requisição manual.
        Notificação é enviada apenas em upgrade.
      </p>
      <OverrideForm />
    </main>
  );
}
